from django.test import TestCase

class ContentTypeTests(TestCase):
    def test_plain_text_rejected(self):
        response = self.client.post('/api/login/', '{}', content_type='text/plain')
        self.assertEqual(response.status_code, 415)

    def test_form_encoded_rejected(self):
        response = self.client.post('/api/login/', {'email': 'test@example.com'})
        self.assertEqual(response.status_code, 415)
