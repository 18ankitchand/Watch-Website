from django.test import TestCase

class RegistrationSessionTests(TestCase):
    def test_registration_session(self):
        response = self.client.post('/api/register/', {
            'name':'Sample Buyer','email':'session-register@example.com',
            'password':'Unique-Strong-Phrase-895!'
        }, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get('/api/me/').json()['email'], 'session-register@example.com')
        self.assertIsNone(self.client_class().get('/api/me/').json())
