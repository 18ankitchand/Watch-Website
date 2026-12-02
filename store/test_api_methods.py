from django.test import TestCase

class APIMethodTests(TestCase):
    def test_read_endpoints_reject_post(self):
        for action in ('categories', 'watches', 'me'):
            with self.subTest(action=action):
                response = self.client.post(f'/api/{action}/', {}, content_type='application/json')
                self.assertEqual(response.status_code, 405)
                self.assertEqual(response.headers['Allow'], 'GET, HEAD')

    def test_write_endpoints_reject_get(self):
        for action in ('register', 'login', 'logout', 'order'):
            with self.subTest(action=action):
                response = self.client.get(f'/api/{action}/')
                self.assertEqual(response.status_code, 405)
                self.assertEqual(response.headers['Allow'], 'POST')

    def test_unknown_get(self):
        self.assertEqual(self.client.get('/api/nonexistent/').status_code, 404)

    def test_read_endpoints_support_head(self):
        for action in ('categories', 'watches', 'me'):
            with self.subTest(action=action):
                response = self.client.head(f'/api/{action}/')
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.content, b'')
