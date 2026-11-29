from django.test import TestCase

class PublicAPITests(TestCase):
    def test_categories(self):
        response = self.client.get('/api/categories/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 7)

    def test_watches(self):
        response = self.client.get('/api/watches/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 210)

    def test_anonymous_profile(self):
        self.assertIsNone(self.client.get('/api/me/').json())

    def test_bad_json(self):
        response = self.client.post('/api/login/', '{', content_type='application/json')
        self.assertEqual(response.status_code, 400)

    def test_unsupported_method(self):
        self.assertEqual(self.client.put('/api/watches/').status_code, 405)
