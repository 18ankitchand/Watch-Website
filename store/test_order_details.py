from django.contrib.auth import get_user_model
from django.test import TestCase
from .views import WATCHES
from .models import Order

class OrderDetailsTests(TestCase):
    def setUp(self):
        self.client.force_login(get_user_model().objects.create_user(username='details-test'))
        self.data = {'customer_name':'Test','email':'test@example.com','address':'Example address',
                     'items':[{'watch':next(iter(WATCHES)), 'quantity':1}]}

    def submit(self):
        return self.client.post('/api/order/', self.data, content_type='application/json')

    def test_missing_address(self):
        self.data['address'] = ''
        self.assertEqual(self.submit().status_code, 400)
        self.assertFalse(Order.objects.exists())

    def test_unknown_product(self):
        self.data['items'][0]['watch'] = -1
        self.assertEqual(self.submit().status_code, 400)
        self.assertFalse(Order.objects.exists())

    def test_empty_bag(self):
        self.data['items'] = []
        self.assertEqual(self.submit().status_code, 400)
