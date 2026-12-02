from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from .models import Order

class OrderDeletePolicyTests(TestCase):
    def test_account_deletion_cascades_only_owned_orders(self):
        users = get_user_model()
        owner = users.objects.create_user(username='delete-policy-owner')
        other = users.objects.create_user(username='delete-policy-other')
        fields = dict(customer_name='Test',email='test@example.com',address='Example address',lines=[],total=Decimal('1.00'))
        Order.objects.create(user=owner, **fields)
        retained = Order.objects.create(user=other, **fields)
        owner.delete()
        self.assertEqual(list(Order.objects.values_list('pk', flat=True)), [retained.pk])
