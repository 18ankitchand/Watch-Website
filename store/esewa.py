import base64
import hashlib
import hmac
import json
from decimal import Decimal, InvalidOperation
from urllib.parse import urlencode
from urllib.request import urlopen
from django.db import transaction
from django.shortcuts import get_object_or_404, render
from django.urls import reverse
from django.views.decorators.http import require_GET
from django.views.decorators.cache import never_cache
from .models import SandboxPayment

PRODUCT = 'EPAYTEST'
# Public UAT signing key from eSewa's developer documentation; never use in production.
KEY = b'8gBm/:&EnhH.1/q'
FORM_URL = 'https://rc-epay.esewa.com.np/api/epay/main/v2/form'
STATUS_URL = 'https://rc.esewa.com.np/api/epay/transaction/status/'
FIELDS = 'total_amount,transaction_uuid,product_code'
RESPONSE_FIELDS = 'transaction_code,status,total_amount,transaction_uuid,product_code,signed_field_names'

def sign(data, fields):
    message = ','.join(f'{name}={data[name]}' for name in fields.split(','))
    return base64.b64encode(hmac.new(KEY, message.encode(), hashlib.sha256).digest()).decode()

def payment_form(request, payment):
    amount = format(payment.amount, '.2f')
    data = {'amount': amount, 'tax_amount': '0', 'total_amount': amount,
            'transaction_uuid': str(payment.pk), 'product_code': PRODUCT,
            'product_service_charge': '0', 'product_delivery_charge': '0',
            'success_url': request.build_absolute_uri(reverse('esewa-result', args=[payment.pk])),
            'failure_url': request.build_absolute_uri(reverse('esewa-result', args=[payment.pk])) + '?gateway=failed',
            'signed_field_names': FIELDS}
    data['signature'] = sign(data, FIELDS)
    return {'url': FORM_URL, 'fields': data}

def callback_valid(payment, encoded):
    if not encoded or len(encoded)>8192:
        return False
    try:
        data = json.loads(base64.b64decode(encoded, validate=True))
        return (data['signed_field_names'] == RESPONSE_FIELDS
                and hmac.compare_digest(sign(data, RESPONSE_FIELDS), data['signature'])
                and data['status'] == 'COMPLETE'
                and data['product_code'] == PRODUCT
                and str(data['transaction_uuid']) == str(payment.pk)
                and Decimal(str(data['total_amount']).replace(',', '')) == payment.amount)
    except (KeyError, ValueError, TypeError, InvalidOperation):
        return False

def provider_status(payment):
    query = urlencode({'product_code': PRODUCT, 'total_amount': format(payment.amount, '.2f'),
                       'transaction_uuid': str(payment.pk)})
    with urlopen(STATUS_URL + '?' + query, timeout=8) as response:
        return json.loads(response.read(65536))

def verified_complete(payment, data):
    try:
        return (data['status'] == 'COMPLETE' and data['product_code'] == PRODUCT
                and str(data['transaction_uuid']) == str(payment.pk)
                and Decimal(str(data['total_amount']).replace(',', '')) == payment.amount
                and isinstance(data['ref_id'], str) and 0 < len(data['ref_id']) <= 100)
    except (KeyError, ValueError, TypeError, InvalidOperation):
        return False

@never_cache
@require_GET
def result(request, payment_id):
    if not request.user.is_authenticated:
        return render(request, 'store/payment_result.html', {'message': 'Sign in to your Tempus account, then reopen this payment result.'}, status=401)
    payment = get_object_or_404(SandboxPayment, pk=payment_id, order__user=request.user)
    if request.GET.get('data') and not callback_valid(payment, request.GET['data']):
        return render(request, 'store/payment_result.html', {'message':'Payment response could not be validated. Open your order history and check payment status.'}, status=400)
    # The redirect is not trusted. Only the independently queried provider status is authoritative.
    if payment.status != 'complete':
        try:
            data = provider_status(payment)
            if verified_complete(payment, data):
                with transaction.atomic():
                    SandboxPayment.objects.filter(pk=payment.pk, status='pending').update(status='complete', reference=data['ref_id'])
                    payment.refresh_from_db()
                    if payment.status == 'complete':
                        payment.order.__class__.objects.filter(pk=payment.order_id, status='sandbox_pending').update(status='sandbox_paid')
        except (OSError, ValueError, TypeError):
            pass
    if payment.status == 'complete':
        payment.order.__class__.objects.filter(pk=payment.order_id, status='sandbox_pending').update(status='sandbox_paid')
    return render(request, 'store/payment_result.html', {'payment': payment})

@never_cache
@require_GET
def start(request, payment_id):
    if not request.user.is_authenticated:
        return render(request, 'store/payment_result.html', {'message':'Please sign in to continue.'}, status=401)
    payment = get_object_or_404(SandboxPayment, pk=payment_id, order__user=request.user)
    if payment.status == 'complete':
        return result(request, payment_id)
    return render(request, 'store/esewa_checkout.html', {'payment':payment, 'gateway':payment_form(request,payment)})
