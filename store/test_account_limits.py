from django.test import TestCase
from django.contrib.auth import get_user_model

class AccountLimitTests(TestCase):
    def test_oversized_fields(self):
        for data in ({'name':'a'*151, 'email':'test@example.com'},
                     {'name':'Test', 'email': 'a'*60+'@'+'b'*60+'.'+'c'*40+'.com'}):
            response = self.client.post('/api/register/', {
                **data, 'password':'Strong-phrase-763!'}, content_type='application/json')
            self.assertEqual(response.status_code, 400)
        self.assertFalse(get_user_model().objects.exists())
