from django.contrib.auth import get_user_model
from django.test import TestCase

class AccountNormalizationTests(TestCase):
    def test_registration_normalizes_fields(self):
        response = self.client.post('/api/register/', {
            'name': '  Example Buyer  ', 'email': '  BUYER@example.com  ',
            'password': 'Example-strong-phrase-849!'
        }, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        user = get_user_model().objects.get(username='buyer@example.com')
        self.assertEqual(user.email, 'buyer@example.com')
        self.assertEqual(user.first_name, 'Example Buyer')
