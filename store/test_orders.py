from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from .models import Order
from .views import WATCHES

class OrderTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username='buyer@example.com')
        self.watch = next(w for w in WATCHES.values() if w['stock'] >= 2)
        self.payload = {'customer_name':'Test Buyer','email':'buyer@example.com',
                        'address':'Test address','items':[{'watch':self.watch['id'],'quantity':2}]}

    def submit(self):
        return self.client.post('/api/order/', self.payload, content_type='application/json')

    def test_anonymous_order_rejected(self):
        self.assertEqual(self.submit().status_code, 401)

    def test_total_from_catalog(self):
        self.client.force_login(self.user)
        self.payload['items'][0]['price'] = '0.01'
        self.assertEqual(self.submit().status_code, 201)
        self.assertEqual(Order.objects.get().total, Decimal(self.watch['price']) * 2)

    def test_invalid_quantities(self):
        self.client.force_login(self.user)
        for quantity in (0, -1, True, 1.5, self.watch['stock'] + 1):
            self.payload['items'][0]['quantity'] = quantity
            self.assertEqual(self.submit().status_code, 400)
        self.assertFalse(Order.objects.exists())

    def test_duplicate_items_rejected(self):
        self.client.force_login(self.user)
        self.payload['items'] *= 2
        self.assertEqual(self.submit().status_code, 400)
        self.assertFalse(Order.objects.exists())
