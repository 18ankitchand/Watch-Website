from django.contrib.auth import get_user_model
from django.test import TestCase
from .views import WATCHES
from .models import Order

class OrderAtomicValidationTests(TestCase):
    def test_invalid_second_item(self):
        self.client.force_login(get_user_model().objects.create_user(username='atomic-order'))
        response = self.client.post('/api/order/', {
            'customer_name': 'Example', 'email': 'buyer@example.com', 'address': 'Test address',
            'items': [{'watch': next(iter(WATCHES)), 'quantity': 1}, {'watch': -1, 'quantity': 1}]
        }, content_type='application/json')
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())
