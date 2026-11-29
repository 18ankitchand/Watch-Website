from django.test import SimpleTestCase
from .views import DATA, WATCHES
from decimal import Decimal

class CatalogTests(SimpleTestCase):
    def test_unique_watch_ids(self):
        self.assertEqual(len(WATCHES), len(DATA['watches']))

    def test_category_references(self):
        categories = {c['slug'] for c in DATA['categories']}
        for watch in DATA['watches']:
            self.assertIn(watch['category'], categories)

    def test_positive_prices(self):
        for watch in DATA['watches']:
            self.assertGreater(Decimal(watch['price']), 0)

    def test_stock_is_nonnegative(self):
        for watch in DATA['watches']:
            self.assertIs(type(watch['stock']), int)
            self.assertGreaterEqual(watch['stock'], 0)
