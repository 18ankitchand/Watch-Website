from django.contrib.auth import get_user_model
from django.test import TestCase

class CachePolicyTests(TestCase):
    def test_profile_cache_headers(self):
        self.client.force_login(get_user_model().objects.create_user(username='cache-policy'))
        response = self.client.get('/api/me/')
        self.assertEqual(response.status_code, 200)
        self.assertIn('no-store', response.headers['Cache-Control'])
        self.assertIn('private', response.headers['Cache-Control'])
