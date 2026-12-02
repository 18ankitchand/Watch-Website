from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from .views import WATCHES
from .models import Order

class MultipleProductsTests(TestCase):
    def test_combined_total(self):
        self.client.force_login(get_user_model().objects.create_user(username='multiple-products-test'))
        watches = [w for w in WATCHES.values() if w['stock'] >= 2][:2]
        self.assertEqual(len(watches), 2)
        response = self.client.post('/api/order/', {
            'customer_name':'Test', 'email':'test@example.com', 'address':'Example address',
            'items':[{'watch':w['id'],'quantity':2} for w in watches]
        }, content_type='application/json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Order.objects.get().total, sum((Decimal(w['price'])*2 for w in watches), Decimal('0')))
