from django.contrib.auth import get_user_model
from django.test import TestCase
from .views import WATCHES
from .models import Order

class ContactLimitTests(TestCase):
    def test_oversized_contact_fields(self):
        self.client.force_login(get_user_model().objects.create_user(username='contact-limit-test'))
        data = {'customer_name':'Test','email':'test@example.com','address':'Test address',
                'items':[{'watch':next(iter(WATCHES)), 'quantity':1}]}
        for field, value in [('customer_name','a'*151), ('phone','1'*41)]:
            with self.subTest(field=field):
                response = self.client.post('/api/order/', {**data,field:value}, content_type='application/json')
                self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())
