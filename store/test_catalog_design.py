import re
from django.test import SimpleTestCase
from .views import DATA

class CatalogDesignTests(SimpleTestCase):
    def test_renderer_colors(self):
        for watch in DATA['watches']:
            design = watch['design']
            for key in ('dial','dial2','marks','strap','accent'):
                self.assertRegex(design[key], r'^#[0-9a-fA-F]{6}$')
            if design['bezel']:
                self.assertRegex(design['bezel'], r'^#[0-9a-fA-F]{6}$')
            self.assertIn(design['case'], ('gold','silver','black','rose','bronze'))
