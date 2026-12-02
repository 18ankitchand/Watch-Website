from django.contrib.auth import get_user_model
from django.test import TestCase
from .views import WATCHES
from .models import Order

class OrderEmailTests(TestCase):
    def test_invalid_email_rejected(self):
        self.client.force_login(get_user_model().objects.create_user(username='email-checkout'))
        response = self.client.post('/api/order/', {
            'customer_name': 'Example', 'email': 'invalid', 'address': 'Test address',
            'items': [{'watch': next(iter(WATCHES)), 'quantity': 1}]
        }, content_type='application/json')
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())
