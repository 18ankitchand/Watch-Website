from django.contrib.auth import get_user_model
from django.test import TestCase
from .views import WATCHES
from .models import Order

class OrderAccountBindingTests(TestCase):
    def test_owner_is_authenticated_account(self):
        users = get_user_model()
        buyer = users.objects.create_user(username='binding-buyer')
        other = users.objects.create_user(username='binding-other')
        self.client.force_login(buyer)
        watch = next(w for w in WATCHES.values() if w['stock'] > 0)
        response = self.client.post('/api/order/', {
            'user':other.pk, 'user_id':other.pk, 'status':'paid',
            'customer_name':'Test', 'email':'test@example.com', 'address':'Example address',
            'items':[{'watch':watch['id'],'quantity':1}]
        }, content_type='application/json')
        self.assertEqual(response.status_code, 201)
        order = Order.objects.get()
        self.assertEqual(order.user_id, buyer.pk)
        self.assertEqual(order.status, 'sandbox_pending')
