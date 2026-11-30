from django.contrib.auth import get_user_model
from django.test import TestCase

class LoginSessionTests(TestCase):
    def test_login_persists_session(self):
        get_user_model().objects.create_user(username='session@example.com', email='session@example.com', password='Example-test-password-42')
        response = self.client.post('/api/login/', {'email':'session@example.com','password':'Example-test-password-42'}, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get('/api/me/').json()['email'], 'session@example.com')
        self.assertIsNone(self.client_class().get('/api/me/').json())
