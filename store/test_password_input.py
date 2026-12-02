from django.test import TestCase

class PasswordInputTests(TestCase):
    def test_invalid_password_input(self):
        for action in ('login', 'register'):
            for password in (None, 123, [], 'a' * 4097):
                with self.subTest(action=action, password_type=type(password)):
                    response = self.client.post('/api/' + action + '/', {
                        'name': 'Test', 'email': 'test@example.com', 'password': password
                    }, content_type='application/json')
                    self.assertEqual(response.status_code, 400)
