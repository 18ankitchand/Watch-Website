from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from .models import Order

class OrderHistoryTests(TestCase):
    def test_order_history(self):
        user = get_user_model().objects.create_user(username='history-test')
        fields = dict(user=user, customer_name='Test', email='test@example.com', address='Test address', lines=[])
        older = Order.objects.create(total=Decimal('12.50'), **fields)
        newer = Order.objects.create(total=Decimal('25.75'), **fields)
        Order.objects.filter(pk=older.pk).update(created_at=timezone.now()-timedelta(days=1))
        self.client.force_login(user)
        orders = self.client.get('/api/me/').json()['orders']
        self.assertEqual([o['id'] for o in orders], [newer.pk, older.pk])
        self.assertEqual(orders[0]['total'], '25.75')
        self.assertEqual(orders[0]['status'], 'new')
