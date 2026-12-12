from decimal import Decimal
from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from .models import Order, SandboxPayment
from .esewa import sign, FIELDS, verified_complete
from .views import WATCHES

class EsewaTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username='esewa-test')
        self.client.force_login(self.user)
        watch = next(w for w in WATCHES.values() if w['stock'] > 0)
        self.data = {'customer_name':'Test','email':'test@example.com','address':'Test address',
                     'payment_method':'esewa_sandbox','items':[{'watch':watch['id'],'quantity':1}]}
        self.amount = Decimal(watch['price'])

    def test_checkout(self):
        response = self.client.post('/api/order/', self.data, content_type='application/json')
        self.assertEqual(response.status_code, 201)
        payment = SandboxPayment.objects.get()
        self.assertEqual(payment.amount, self.amount)
        self.assertEqual(payment.order.status, 'sandbox_pending')
        fields = response.json()['payment']['fields']
        self.assertEqual(fields['signature'], sign(fields, FIELDS))

    def test_verification_and_replay(self):
        self.client.post('/api/order/', self.data, content_type='application/json')
        payment = SandboxPayment.objects.get()
        url = reverse('esewa-result', args=[payment.pk])
        data = {'status':'COMPLETE','product_code':'EPAYTEST','transaction_uuid':str(payment.pk),
                'total_amount':str(payment.amount),'ref_id':'TESTREF'}
        self.assertFalse(verified_complete(payment, {**data,'total_amount':'0'}))
        with patch('store.esewa.provider_status', return_value=data) as verify:
            self.assertEqual(self.client.get(url).status_code, 200)
            self.assertEqual(self.client.get(url).status_code, 200)
            self.assertEqual(verify.call_count, 1)
        self.assertEqual(Order.objects.get().status, 'sandbox_paid')
        self.client.force_login(get_user_model().objects.create_user(username='other-esewa'))
        self.assertEqual(self.client.get(url).status_code, 404)

    def test_regular_checkout_is_rejected(self):
        response = self.client.post('/api/order/', {**self.data, 'payment_method':'regular'}, content_type='application/json')
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())
