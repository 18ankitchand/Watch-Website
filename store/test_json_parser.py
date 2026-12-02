from django.test import TestCase

class JSONParserTests(TestCase):
    def test_nonstandard_constants(self):
        for constant in ('NaN', 'Infinity', '-Infinity'):
            with self.subTest(constant=constant):
                response = self.client.post('/api/login/', '{"extra":' + constant + '}', content_type='application/json')
                self.assertEqual(response.status_code, 400)

    def test_excessively_nested_json(self):
        body = '{"extra":' + '[' * 2000 + '0' + ']' * 2000 + '}'
        response = self.client.post('/api/login/', body, content_type='application/json')
        self.assertEqual(response.status_code, 400)
