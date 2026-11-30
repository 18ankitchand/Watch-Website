from django.test import TestCase
from .views import WATCHES

class CatalogAPIConsistencyTests(TestCase):
    def test_public_prices_match_server_catalog(self):
        response = self.client.get('/api/watches/')
        self.assertEqual(response.status_code, 200)
        for watch in response.json():
            self.assertEqual(watch['price'], WATCHES[watch['id']]['price'])

    def test_public_stock_matches_server_catalog(self):
        for watch in self.client.get('/api/watches/').json():
            self.assertEqual(watch['stock'], WATCHES[watch['id']]['stock'])
