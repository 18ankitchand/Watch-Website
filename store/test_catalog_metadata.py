from django.test import SimpleTestCase
from collections import Counter
from .views import DATA

class CatalogMetadataTests(SimpleTestCase):
    def test_declared_category_counts(self):
        counts = Counter(w['category'] for w in DATA['watches'])
        for category in DATA['categories']:
            self.assertEqual(category['count'], counts[category['slug']])

    def test_unique_product_slugs(self):
        slugs = [w['slug'] for w in DATA['watches']]
        self.assertEqual(len(slugs), len(set(slugs)))
