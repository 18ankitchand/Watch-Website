from django.contrib.auth import get_user_model
from django.test import TestCase
from .views import WATCHES
from .models import Order

class OrderLineSnapshotTests(TestCase):
    def test_server_catalog_snapshot(self):
        self.client.force_login(get_user_model().objects.create_user(username='snapshot-order'))
        watch = next(w for w in WATCHES.values() if w['stock'] > 0)
        response = self.client.post('/api/order/', {
            'customer_name': 'Example', 'email': 'buyer@example.com', 'address': 'Test address',
            'items': [{'watch': watch['id'], 'quantity': 1, 'name': 'Injected', 'price': '0'}]
        }, content_type='application/json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Order.objects.get().lines, [{'watch': watch['id'], 'name': watch['name'], 'quantity': 1, 'price': watch['price']}])
