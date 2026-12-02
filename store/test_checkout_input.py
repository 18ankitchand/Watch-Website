from django.contrib.auth import get_user_model
from django.test import TestCase
from .views import WATCHES
from .models import Order

class CheckoutInputTests(TestCase):
    def setUp(self):
        self.client.force_login(get_user_model().objects.create_user(username='checkout-input-test'))
        self.data = {'customer_name': 'Test', 'email': 'test@example.com',
                     'address': 'Test address', 'items': [{'watch': next(iter(WATCHES)), 'quantity': 1}]}

    def test_invalid_items(self):
        for items in ({'watch': 1}, [True], [{'watch': True, 'quantity': 1}], [{'watch': 1.0, 'quantity': 1}]):
            with self.subTest(items=items):
                response = self.client.post('/api/order/', {**self.data, 'items': items}, content_type='application/json')
                self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())

    def test_oversized_address(self):
        response = self.client.post('/api/order/', {**self.data, 'address': 'a' * 2001}, content_type='application/json')
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())
