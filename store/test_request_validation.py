from django.test import TestCase

class RequestValidationTests(TestCase):
    def test_non_object_json(self):
        for body in ('null', '[]', '42', '"text"'):
            with self.subTest(body=body):
                response = self.client.post('/api/login/', body, content_type='application/json')
                self.assertEqual(response.status_code, 400)

    def test_wrong_email_type(self):
        response = self.client.post('/api/login/', {'email':123,'password':'example'},
                                    content_type='application/json')
        self.assertEqual(response.status_code, 400)

    def test_unknown_action(self):
        response = self.client.post('/api/not-a-real-action/', {}, content_type='application/json')
        self.assertEqual(response.status_code, 404)
