from django.contrib.auth import get_user_model
from django.test import TestCase

class ProfileTests(TestCase):
    def test_new_account_profile(self):
        user = get_user_model().objects.create_user(username='profile-test', email='profile@example.com', first_name='Example')
        self.client.force_login(user)
        data = self.client.get('/api/me/').json()
        self.assertEqual(data['name'], 'Example')
        self.assertEqual(data['email'], 'profile@example.com')
        self.assertEqual(data['orders'], [])
        self.assertNotIn('password', data)
