#!/usr/bin/env python3
"""Holt den Vereinsspielplan des SV Hohentengen aus click-TT (TTBW) und schreibt
ihn als JSON. Läuft nachts als GitHub-Action (.github/workflows/spielplan.yml),
das Ergebnis liegt im Branch `spielplan-daten`. Der Generator lädt es beim Start.

Nur Standardbibliothek. Aufruf:
    python3 tools/spielplan_holen.py ausgabe.json
    python3 tools/spielplan_holen.py ausgabe.json --spielplan datei.html --verein datei.html   (offline testen)

Liegt ausgabe.json schon vor und hat sich an Spielen und Hallen nichts
geändert, bleibt die Datei unberührt (kein Commit). „abgerufen“ ist also der
Zeitpunkt der letzten Änderung, nicht des letzten Abrufs.

Hinweis: myTischtennis.de sperrt automatische Abrufe (Verifizierungsseite),
click-TT selbst liefert die gleichen Daten ohne Sperre.
"""
import datetime
import html
import json
import re
import sys
import urllib.request

CLUB = '4264'  # click-TT-Vereinskennung (Vereinsnummer 2058044)
BASIS = 'https://ttbw.click-tt.de/cgi-bin/WebObjects/nuLigaTTDE.woa/wa/'
UA = 'SVH-Mediengenerator (Vereinsspielplan, einmal je Abruf)'


def saison(heute):
    """Saison 1.8. bis 31.7."""
    j = heute.year if heute.month >= 8 else heute.year - 1
    return datetime.date(j, 8, 1), datetime.date(j + 1, 7, 31)


def holen(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'de-DE,de;q=0.9'})
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read().decode('utf-8', 'replace')


def text(zelle):
    t = re.sub(r'<[^>]+>', ' ', zelle)
    t = html.unescape(t).replace('\xa0', ' ')
    return re.sub(r'\s+', ' ', t).strip()


def spiele_lesen(seite):
    m = re.search(r'<table class="result-set".*?</table>', seite, re.S)
    if not m:
        raise SystemExit('Keine Spielplan-Tabelle gefunden – hat click-TT das Seitenlayout geändert?')
    zeilen = re.findall(r'<tr.*?</tr>', m.group(0), re.S)
    kopf = [text(c) for c in re.findall(r'<th[^>]*>(.*?)</th>', zeilen[0], re.S)]
    erwartet = ['Tag', 'Datum', 'Zeit', 'Ort', 'Liga', 'Heimmannschaft', 'Gastmannschaft', 'Spiele']
    if kopf[:8] != erwartet:
        raise SystemExit('Unerwartete Spalten: %r' % kopf)
    out, datum = [], None
    for z in zeilen[1:]:
        c = [text(x) for x in re.findall(r'<td[^>]*>(.*?)</td>', z, re.S)]
        if len(c) < 8:
            continue
        if re.match(r'\d{2}\.\d{2}\.\d{4}$', c[1]):
            d, mo, j = c[1].split('.')
            datum = '%s-%s-%s' % (j, mo, d)
        zeit = re.match(r'(\d{1,2}:\d{2})', c[2])
        if not datum or not zeit:
            continue
        ort = re.search(r'\((\d+)\)', c[3])
        stand = c[7] if re.match(r'\d{1,2}:\d{1,2}$', c[7]) else ''
        out.append({
            'datum': datum, 'zeit': zeit.group(1).zfill(5),
            'verlegt': bool(re.search(r'\bv\b', c[2][len(zeit.group(1)):])),
            'ort': ort.group(1) if ort else '', 'liga': c[4],
            'heim': c[5], 'gast': c[6], 'stand': stand,
        })
    return out


def hallen_lesen(seite):
    """Spiellokale aus der Vereinsseite: Name und Straße (ohne PLZ/Ort)."""
    hallen = {}
    for nr, inhalt in re.findall(r'<h2>\s*Spiellokal (\d+)\s*</h2>\s*<p>(.*?)</p>', seite, re.S):
        teile = [text(t) for t in re.split(r'<br\s*/?>', inhalt)]
        teile = [t for t in teile if t and t != 'Routenplaner']
        if not teile:
            continue
        name = teile[0]
        strasse = teile[1].split(',')[0].strip() if len(teile) > 1 else ''
        hallen[nr] = name + (', ' + strasse if strasse else '')
    return hallen


def main():
    ziel = sys.argv[1]
    args = sys.argv[2:]
    von, bis = saison(datetime.date.today())
    url = (BASIS + 'clubMeetings?club=' + CLUB + '&searchType=1'
           + '&searchTimeRangeFrom=' + von.strftime('%d.%m.%Y')
           + '&searchTimeRangeTo=' + bis.strftime('%d.%m.%Y')
           + '&selectedTeamId=WONoSelectionString&searchMeetings=Suchen')
    vurl = BASIS + 'clubInfoDisplay?club=' + CLUB
    if '--spielplan' in args:
        seite = open(args[args.index('--spielplan') + 1], encoding='utf-8').read()
        vseite = open(args[args.index('--verein') + 1], encoding='utf-8').read()
    else:
        seite, vseite = holen(url), holen(vurl)
    spiele = spiele_lesen(seite)
    if not spiele:
        raise SystemExit('Spielplan ist leer.')
    daten = {
        'saison': '%d/%s' % (von.year, str(bis.year)[2:]),
        'quelle': url,
        'hallen': hallen_lesen(vseite),
        'spiele': spiele,
    }
    try:
        alt = json.load(open(ziel, encoding='utf-8'))
    except (OSError, ValueError):
        alt = None
    if alt and alt.get('spiele') == daten['spiele'] and alt.get('hallen') == daten['hallen']:
        print('Unverändert: %d Spiele.' % len(spiele))
        return
    daten['abgerufen'] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='minutes')
    with open(ziel, 'w', encoding='utf-8') as f:
        json.dump(daten, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('%d Spiele, %d mit Ergebnis, Hallen: %s' % (
        len(spiele), sum(1 for s in spiele if s['stand']), ', '.join(daten['hallen'].values())))


if __name__ == '__main__':
    main()
