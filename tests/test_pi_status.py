"""Lagebericht für das Home-Widget (tools/pi_status.py)."""

import datetime
import json
import os
import subprocess
import sys
import tempfile
import unittest

HIER = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.join(HIER, '..', 'tools')
sys.path.insert(0, TOOLS)
import pi_status  # noqa: E402

JETZT = datetime.datetime(2026, 12, 16, 18, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=1)))


class LageberichtTest(unittest.TestCase):
    def setUp(self):
        self.ordner = tempfile.mkdtemp()

    def schreibe(self, name, inhalt):
        pfad = os.path.join(self.ordner, name)
        with open(pfad, 'w', encoding='utf-8') as f:
            f.write(inhalt if isinstance(inhalt, str) else json.dumps(inhalt))
        return pfad

    def test_alles_vorhanden(self):
        self.schreibe('widget_status.json', {'geschrieben': '2026-12-16T17:55:00+01:00', 'mytt': {'sperren_24h': 0}})
        status = self.schreibe('spielplan.json', {'zeit': '2026-12-16T07:15:03+01:00', 'ok': True, 'code': 0,
                                                  'hochgeladen': False, 'unbekannt': 'weg'})
        uptime = self.schreibe('uptime', '7200.0 1234.0\n')
        temp = self.schreibe('temp', '48312\n')
        daten = pi_status.lagebericht(self.ordner, status, 'active', JETZT, proc=uptime, temp=temp,
                                      platte=self.ordner)
        self.assertEqual(daten['version'], 1)
        self.assertEqual(daten['pi']['zeit'], '2026-12-16T18:00:00+01:00')
        self.assertEqual(daten['pi']['an_seit'], '2026-12-16T16:00:00+01:00')
        self.assertEqual(daten['pi']['temperatur_c'], 48.3)
        self.assertTrue(0 <= daten['pi']['speicher_frei_prozent'] <= 100)
        self.assertEqual(daten['ticker']['dienst'], 'active')
        self.assertEqual(daten['ticker']['bericht']['mytt']['sperren_24h'], 0)
        self.assertEqual(daten['spielplan_upload'], {'zeit': '2026-12-16T07:15:03+01:00', 'ok': True,
                                                     'code': 0, 'hochgeladen': False})

    def test_fehlende_und_kaputte_dateien(self):
        self.schreibe('widget_status.json', '{kaputt')
        daten = pi_status.lagebericht(self.ordner, os.path.join(self.ordner, 'fehlt.json'), 'inactive', JETZT,
                                      proc='/gibt/es/nicht', temp='/gibt/es/nicht', platte='/gibt/es/nicht')
        self.assertIsNone(daten['ticker']['bericht'])
        self.assertIsNone(daten['spielplan_upload'])
        self.assertIsNone(daten['pi']['an_seit'])
        self.assertIsNone(daten['pi']['temperatur_c'])
        self.assertIsNone(daten['pi']['speicher_frei_prozent'])

    def test_aufruf_wie_auf_dem_pi(self):
        ziel = os.path.join(self.ordner, 'status.json')
        subprocess.run([sys.executable, '-I', os.path.join(TOOLS, 'pi_status.py'), '--ticker', self.ordner,
                        '--spielplan-status', os.path.join(self.ordner, 'fehlt.json'), '--dienst', 'active', ziel],
                       check=True)
        with open(ziel, encoding='utf-8') as f:
            daten = json.load(f)
        self.assertEqual(daten['ticker']['dienst'], 'active')
        self.assertIsNotNone(datetime.datetime.fromisoformat(daten['pi']['zeit']).utcoffset())


if __name__ == '__main__':
    unittest.main()
