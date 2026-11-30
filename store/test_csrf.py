from django.test import Client, TestCase

class CsrfTests(TestCase):
    def test_post_without_token_is_rejected(self):
        client = Client(enforce_csrf_checks=True)
        response = client.post('/api/logout/', {}, content_type='application/json')
        self.assertEqual(response.status_code, 403)

    def test_home_sets_csrf_cookie(self):
        client = Client(enforce_csrf_checks=True)
        self.assertEqual(client.get('/').status_code, 200)
        self.assertIn('csrftoken', client.cookies)
