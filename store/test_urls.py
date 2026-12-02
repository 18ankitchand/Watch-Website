from django.test import SimpleTestCase
from django.urls import reverse, resolve

class StoreURLTests(SimpleTestCase):
    def test_home(self):
        self.assertEqual(reverse('store-home'), '/')

    def test_api(self):
        self.assertEqual(reverse('store-api', kwargs={'action': 'watches'}), '/api/watches/')
        self.assertEqual(resolve('/api/watches/').kwargs, {'action': 'watches'})
