"""Contrats de publication : calendriers, prudence éditoriale et pages générées.

python -m unittest discover -s outils/aides -p test_actualisation.py
"""
from datetime import date
import json
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from contenus import AIDES, ACTUALISATION, ETAPES, REGIONS, STATUTS, TYPES

ROOT = Path(__file__).resolve().parents[2]
JOUR = date.fromisoformat(ACTUALISATION['date'])


class PublicationTest(unittest.TestCase):
    def test_inventaire_et_statuts(self):
        self.assertEqual(len(ACTUALISATION['modifications']), 64)
        self.assertEqual(len(ACTUALISATION['ajouts']), 19)
        self.assertEqual(len(AIDES), 83)
        self.assertEqual(len({a['id'] for a in AIDES}), len(AIDES))
        self.assertEqual(len({a['article'] for a in AIDES}), len(AIDES))
        regions = {r[0] for r in REGIONS} | {'fr', 'metropole'}
        for a in AIDES:
            with self.subTest(aide=a['id']):
                self.assertIn(a['etape'], ETAPES)
                self.assertIn(a['type'], TYPES)
                self.assertIn(a['statut'], STATUTS)
                self.assertLessEqual(set(a['territoire']), regions)
                self.assertTrue(a['sources'])
                self.assertTrue(all(u.startswith('https://') for _, u in a['sources']))
                self.assertEqual(a['revue'], JOUR.isoformat())
                self.assertTrue(a['revue_note'])
                if a.get('controle_partiel'):
                    self.assertLess(date.fromisoformat(a['verifie']), JOUR)
                if a['statut'] == 'ouvert':
                    self.assertIn('depot_limite', a)
                    self.assertGreaterEqual(date.fromisoformat(a['depot_limite']), JOUR)
                    self.assertLessEqual(date.fromisoformat(a.get('depot_ouverture', JOUR.isoformat())), JOUR)
                if a['statut'] == 'avenir':
                    self.assertGreater(date.fromisoformat(a['depot_ouverture']), JOUR)
                if a['statut'] == 'clos' and a.get('depot_limite'):
                    self.assertLess(date.fromisoformat(a['depot_limite']), JOUR)

    def test_pages_et_maillage(self):
        moteur = BeautifulSoup((ROOT/'aides-vignerons.html').read_text(encoding='utf-8'), 'html.parser')
        cards = {c['data-aide']: c for c in moteur.select('[data-aide]')}
        self.assertEqual(set(cards), {a['id'] for a in AIDES})
        sitemap = ET.parse(ROOT/'sitemap.xml')
        urls = {x.find('{*}loc').text: x.findtext('{*}lastmod', '') for x in sitemap.getroot()}
        for a in AIDES:
            with self.subTest(aide=a['id']):
                card = cards[a['id']]
                self.assertEqual(card['data-statut'], a['statut'])
                self.assertIn(a['article'], [l.get('href') for l in card.select('a[href]')])
                self.assertIn(a['revue_note'], card.get_text(' ', strip=True))
                if a.get('controle_partiel'):
                    self.assertIn('Contrôle partiel', card.get_text())
                doc = BeautifulSoup((ROOT/a['article']).read_text(encoding='utf-8'), 'html.parser')
                self.assertEqual(len(doc.select('title')), 1)
                self.assertEqual(len(doc.select('h1')), 1)
                self.assertEqual(doc.select_one('link[rel=canonical]')['href'], 'https://monchai.fr/'+a['article'])
                self.assertIn(a['revue_note'], doc.get_text(' ', strip=True))
                self.assertEqual(urls['https://monchai.fr/'+a['article']], JOUR.isoformat())
                schemas = [json.loads(s.string) for s in doc.select('script[type="application/ld+json"]')]
                articles = [s for s in schemas if isinstance(s, dict) and s.get('@type') == 'Article']
                self.assertEqual(len(articles), 1)
                self.assertEqual(articles[0]['dateModified'], JOUR.isoformat())

    def test_catalogue_publie(self):
        catalogue = json.loads((ROOT/'outils/aides/catalogue.json').read_text(encoding='utf-8'))
        self.assertEqual(catalogue['derniere_veille'], JOUR.isoformat())
        self.assertEqual({a['id']: a for a in catalogue['fiches']}, {a['id']: a for a in AIDES})


if __name__ == '__main__':
    unittest.main()
