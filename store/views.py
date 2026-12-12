import json
from pathlib import Path
from decimal import Decimal
from django.contrib.auth import authenticate, login, logout, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.validators import validate_email
from django.core.exceptions import ValidationError, RequestDataTooBig
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.shortcuts import render
from django.urls import reverse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.cache import never_cache
from .models import Order, SandboxPayment
from .esewa import payment_form
DATA=json.loads(Path(__file__).with_name('catalog.json').read_text())
WATCHES={w['id']:w for w in DATA['watches']}
User=get_user_model()
@ensure_csrf_cookie
def index(request): return render(request,'store/index.html')
def error(message,status=400): return JsonResponse({'detail':message},status=status)
def reject_json_constant(value):
    raise ValueError('Non-standard JSON constant')

def unique_json_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError('Duplicate JSON key')
        result[key] = value
    return result

def method_error(allowed):
    response = error('Method not allowed', 405)
    response['Allow'] = allowed
    return response

def profile(u):
    if not u.is_authenticated: return None
    return {'name':u.first_name,'email':u.email,'favorite_category':None,'orders':[{'id':o.pk,'status':o.status,'total':str(o.total),'lines':o.lines,'created_at':o.created_at.isoformat(),'payment_url':reverse('esewa-result',args=[o.sandboxpayment.pk]) if hasattr(o,'sandboxpayment') else None} for o in Order.objects.filter(user=u).select_related('sandboxpayment').order_by('-created_at')]}
@never_cache
def api(request,action):
    if action not in ('categories','watches','me','register','login','logout','order'):
        return error('Not found',404)
    allowed = 'GET, HEAD' if action in ('categories','watches','me') else 'POST'
    if request.method not in allowed.split(', '):
        return method_error(allowed)
    if request.method in ('GET', 'HEAD'):
        if action in ('categories','watches'): return JsonResponse(DATA[action],safe=False)
        if action=='me': return JsonResponse(profile(request.user),safe=False)
        return error('Not found',404)
    try:
        if request.content_type != 'application/json':
            return error('Expected application/json.',415)
        if len(request.body) > 256 * 1024:
            return error('Request too large.',413)
        b=json.loads(request.body, parse_constant=reject_json_constant, object_pairs_hook=unique_json_object)
        if not isinstance(b,dict): raise ValueError()
        if action in ('register','login'):
            email=b.get('email','').strip().lower(); password=b.get('password','')
            if not isinstance(password,str) or len(password)>4096: return error('Invalid password.')
            if action=='register':
                name=b.get('name','').strip()
                if not name or len(name)>150 or len(email)>150: return error('Enter a valid name and email.')
                validate_email(email)
                validate_password(password, user=User(username=email,email=email,first_name=name))
                try: u=User.objects.create_user(username=email,email=email,password=password,first_name=name)
                except IntegrityError: return error('An account with this email already exists.')
            else:
                u=authenticate(request,username=email,password=password)
                if u is None: return error('Wrong email or password.',401)
            login(request,u); return JsonResponse(profile(u))
        if action=='logout': logout(request); return JsonResponse({'ok':True})
        if action=='order':
            if not request.user.is_authenticated: return error('Sign in first.',401)
            name=b.get('customer_name','').strip(); email=b.get('email','').strip(); address=b.get('address','').strip(); phone=b.get('phone','').strip(); validate_email(email)
            items=b.get('items',[])
            if not isinstance(items,list) or not name or not address or not items or len(items)>210 or len(name)>150 or len(phone)>40 or len(email)>254 or len(address)>2000: return error('Complete your delivery details and bag.')
            lines=[]; total=Decimal('0'); seen=set()
            for i in items:
                if not isinstance(i,dict) or type(i.get('watch')) is not int: return error('Invalid watch or quantity.')
                w=WATCHES.get(i['watch']); q=i['quantity']
                if not w or type(q)!=int or not 1<=q<=w['stock'] or w['id'] in seen: return error('Invalid watch or quantity.')
                seen.add(w['id']); total+=Decimal(w['price'])*q; lines.append({'watch':w['id'],'name':w['name'],'quantity':q,'price':w['price']})
            method = b.get('payment_method', 'esewa_sandbox')
            if method != 'esewa_sandbox':
                return error('Checkout requires eSewa sandbox payment.')
            with transaction.atomic():
                User.objects.select_for_update().get(pk=request.user.pk)
                existing = Order.objects.filter(user=request.user, customer_name=name, email=email, address=address, phone=phone, lines=lines, total=total, status='sandbox_pending').select_related('sandboxpayment').order_by('-created_at').first()
                if existing and hasattr(existing, 'sandboxpayment'):
                    return JsonResponse({'id':existing.pk, 'payment':payment_form(request,existing.sandboxpayment),'checkout_url':reverse('esewa-start',args=[existing.sandboxpayment.pk])},status=201)
                o=Order.objects.create(user=request.user,customer_name=name,email=email,address=address,phone=phone,lines=lines,total=total,status='sandbox_pending' if method == 'esewa_sandbox' else 'new')
                if method == 'esewa_sandbox':
                    payment = SandboxPayment.objects.create(order=o, amount=total)
                    return JsonResponse({'id':o.pk, 'payment':payment_form(request,payment),'checkout_url':reverse('esewa-start',args=[payment.pk])},status=201)
            return JsonResponse({'id':o.pk},status=201)
        return error('Not found',404)
    except RequestDataTooBig: return error('Request too large.',413)
    except ValidationError as e: return error(' '.join(e.messages))
    except (ValueError,TypeError,KeyError,AttributeError,RecursionError): return error('Invalid request.')
