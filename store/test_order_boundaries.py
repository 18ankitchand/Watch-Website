from django.contrib.auth import get_user_model
from django.test import TestCase
from .views import WATCHES
from .models import Order

class OrderBoundaryTests(TestCase):
    def test_maximum_valid_fields(self):
        self.client.force_login(get_user_model().objects.create_user(username='boundary-test'))
        watch = next(w for w in WATCHES.values() if w['stock'] > 0)
        response = self.client.post('/api/order/', {
            'customer_name': 'a'*150, 'email': 'test@example.com', 'address': 'a'*2000,
            'phone': '1'*40, 'items': [{'watch':watch['id'], 'quantity':watch['stock']}]
        }, content_type='application/json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Order.objects.get().lines[0]['quantity'], watch['stock'])
