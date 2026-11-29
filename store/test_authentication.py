from django.contrib.auth import get_user_model
from django.test import TestCase

class AuthenticationTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username='test@example.com', email='test@example.com',
            password='Example-strong-password-487', first_name='Test')

    def test_login(self):
        response = self.client.post('/api/login/', {
            'email': 'TEST@example.com', 'password': 'Example-strong-password-487'
        }, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['email'], self.user.email)

    def test_wrong_password(self):
        response = self.client.post('/api/login/', {
            'email': self.user.email, 'password': 'wrong'
        }, content_type='application/json')
        self.assertEqual(response.status_code, 401)

    def test_logout(self):
        self.client.force_login(self.user)
        self.assertEqual(self.client.post('/api/logout/', {}, content_type='application/json').status_code, 200)
        self.assertIsNone(self.client.get('/api/me/').json())
