from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from .models import Order

class OrderPrivacyTests(TestCase):
    def test_profile_contains_only_own_orders(self):
        users = get_user_model()
        buyer = users.objects.create_user(username='buyer1')
        other = users.objects.create_user(username='buyer2')
        own = Order.objects.create(user=buyer, customer_name='Buyer', email='buyer@example.com',
                                   address='Test address', lines=[], total=Decimal('10'))
        Order.objects.create(user=other, customer_name='Other', email='other@example.com',
                             address='Other test address', lines=[], total=Decimal('20'))
        self.client.force_login(buyer)
        profile = self.client.get('/api/me/').json()
        self.assertEqual([o['id'] for o in profile['orders']], [own.pk])
