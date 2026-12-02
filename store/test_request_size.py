from django.test import TestCase

class RequestSizeTests(TestCase):
    def test_large_json_rejected(self):
        response = self.client.post('/api/login/', {
            'email': 'test@example.com', 'password': 'x' * (256 * 1024)
        }, content_type='application/json')
        self.assertEqual(response.status_code, 413)
