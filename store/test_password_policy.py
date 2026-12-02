from django.contrib.auth import get_user_model
from django.test import TestCase

class PasswordPolicyTests(TestCase):
    def test_rejected_passwords(self):
        for password in ('829463715039', 'distinctiveaccount'):
            with self.subTest(password=password):
                response = self.client.post('/api/register/', {
                    'name': 'Distinctive Account', 'email': 'distinctiveaccount@example.com',
                    'password': password
                }, content_type='application/json')
                self.assertEqual(response.status_code, 400)
        self.assertFalse(get_user_model().objects.filter(username='distinctiveaccount@example.com').exists())
