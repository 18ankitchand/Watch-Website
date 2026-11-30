from django.contrib.auth import get_user_model
from django.test import TestCase

class RegistrationTests(TestCase):
    def register(self, **overrides):
        data = {'name':'Example Buyer','email':'example@example.com','password':'Example-password-8492!'}
        data.update(overrides)
        return self.client.post('/api/register/', data, content_type='application/json')

    def test_registration_creates_hashed_password(self):
        self.assertEqual(self.register().status_code, 200)
        user = get_user_model().objects.get(username='example@example.com')
        self.assertTrue(user.check_password('Example-password-8492!'))
        self.assertNotEqual(user.password, 'Example-password-8492!')

    def test_duplicate_email(self):
        self.assertEqual(self.register().status_code, 200)
        self.assertEqual(self.register(email='EXAMPLE@example.com').status_code, 400)
        self.assertEqual(get_user_model().objects.count(), 1)

    def test_invalid_email(self):
        self.assertEqual(self.register(email='invalid').status_code, 400)

    def test_empty_name(self):
        self.assertEqual(self.register(name=' ').status_code, 400)

    def test_short_password(self):
        self.assertEqual(self.register(password='abc').status_code, 400)
