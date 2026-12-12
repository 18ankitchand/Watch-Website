from django.contrib.auth import get_user_model
from django.test import TestCase
from .models import Order
from .views import WATCHES

class OrderResponseTests(TestCase):
    def test_response_contains_payment_session(self):
        self.client.force_login(get_user_model().objects.create_user(username='response-test'))
        watch = next(w for w in WATCHES.values() if w['stock'] > 0)
        response = self.client.post('/api/order/', {
            'customer_name':'Test','email':'test@example.com','address':'Example address',
            'items':[{'watch':watch['id'],'quantity':1}]
        }, content_type='application/json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['id'], Order.objects.get().pk)
        self.assertIn('payment', response.json())
