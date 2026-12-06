#!/usr/bin/env python3
"""Holt den Vereinsspielplan des SV Hohentengen aus click-TT (TTBW) und schreibt
ihn als JSON. Läuft nachts als GitHub-Action (.github/workflows/spielplan.yml),
das Ergebnis liegt im Branch `spielplan-daten`. Der Generator lädt es beim Start.

Nur Standardbibliothek. Aufruf:
    python3 tools/spielplan_holen.py ausgabe.json
    python3 tools/spielplan_holen.py ausgabe.json --spielplan datei.html --verein datei.html   (offline testen)

Dazu kommen die Tabellen aller Mannschaften (Liste von clubTeams, je
Mannschaft die Gruppenseite). Fehlt eine Tabelle, bleibt der Spielplan
trotzdem gültig – die Tabellen sind ein Zusatz. Offline: --mannschaften
datei.html und --gruppe <gruppen-nr> datei.html (mehrfach).

Je Tabelle kommen außerdem die noch offenen Begegnungen der laufenden
Halbrunde dazu („offen“: Datum, Heim, Gast), aus dem Gruppen-Spielplan.
Daraus zeigt der Generator, ab wann die Tabellen voraussichtlich gepostet
werden können. Offline: --termine <gruppen-nr> datei.html (mehrfach).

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


ROEMISCH = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6}


def nummer(name):
    """Mannschaftsnummer aus „SV Hohentengen II“ / „Erwachsene III“, sonst 1."""
    m = re.search(r'\b(VI|IV|V|III|II|I|\d)\s*$', re.sub(r'\s*\(.*\)\s*$', '', name))
    if not m:
        return 1
    return ROEMISCH.get(m.group(1)) or int(m.group(1))


def mannschaften_lesen(seite):
    """Mannschaften des Vereins mit Liga und Gruppe aus clubTeams."""
    out = []
    for z in re.findall(r'<tr>.*?</tr>', seite, re.S):
        c = re.findall(r'<td[^>]*>(.*?)</td>', z, re.S)
        if len(c) < 2:
            continue
        link = re.search(r'href="([^"]*groupPage\?[^"]*)"', c[1])
        if not link:
            continue
        url = html.unescape(link.group(1))
        gruppe = re.search(r'group=(\d+)', url)
        out.append({'mannschaft': text(c[0]), 'liga': text(c[1]),
                    'gruppe': gruppe.group(1) if gruppe else '', 'url': url})
    return out


def zone(zelle):
    """Auf-/Abstiegszone aus dem Symbol vor der Zeile. click-TT schreibt bei
    der Relegation nur „Relegation“ ins alt, die Richtung steckt im Bild
    (up_grey / down_grey)."""
    img = re.search(r'<img[^>]*>', zelle)
    if not img:
        return ''
    alt = re.search(r'alt="([^"]*)"', img.group(0))
    alt = alt.group(1).lower() if alt else ''
    src = img.group(0).lower()
    if 'aufsteiger' in alt:
        return 'auf'
    if 'absteiger' in alt:
        return 'ab'
    if 'relegation' in alt:
        return 'rel-ab' if 'down' in src else 'rel-auf'
    return ''


def tabelle_lesen(seite):
    """Tabellenzeilen einer Gruppenseite (erste result-set-Tabelle)."""
    m = re.search(r'<table class="result-set".*?</table>', seite, re.S)
    if not m:
        raise ValueError('Keine Tabelle gefunden')
    zeilen = re.findall(r'<tr.*?</tr>', m.group(0), re.S)
    kopf = [text(c) for c in re.findall(r'<th[^>]*>(.*?)</th>', zeilen[0], re.S)]
    try:
        i = {k: kopf.index(k) for k in ('Rang', 'Mannschaft', 'Begegnungen', 'S', 'U', 'N', 'Spiele', '+/-', 'Punkte')}
    except ValueError:
        raise ValueError('Unerwartete Tabellenspalten: %r' % kopf)
    out = []
    for z in zeilen[1:]:
        roh = re.findall(r'<td[^>]*>(.*?)</td>', z, re.S)
        c = [text(x) for x in roh]
        if len(c) < len(kopf) or not c[i['Rang']].isdigit():
            continue
        zeichen = zone(roh[0]) if roh else ''
        out.append({
            'platz': int(c[i['Rang']]), 'name': c[i['Mannschaft']],
            'sp': c[i['Begegnungen']], 's': c[i['S']], 'u': c[i['U']], 'n': c[i['N']],
            'spiele': c[i['Spiele']], 'diff': c[i['+/-']], 'punkte': c[i['Punkte']],
            'zone': zeichen,
        })
    return out


def termine_lesen(seite):
    """Begegnungen eines Gruppen-Spielplans (displayDetail=meetings):
    Datum, Heim, Gast, Ergebnis. Datum und Tag stehen nur in der ersten
    Zeile eines Spieltags, die folgenden erben es."""
    m = re.search(r'<table class="result-set".*?</table>', seite, re.S)
    if not m:
        raise ValueError('Kein Gruppen-Spielplan gefunden')
    zeilen = re.findall(r'<tr.*?</tr>', m.group(0), re.S)
    kopf = [text(c) for c in re.findall(r'<th[^>]*>(.*?)</th>', zeilen[0], re.S)]
    try:
        i = {k: kopf.index(k) for k in ('Datum', 'Heimmannschaft', 'Gastmannschaft', 'Spiele')}
    except ValueError:
        raise ValueError('Unerwartete Spalten im Gruppen-Spielplan: %r' % kopf)
    out, datum = [], None
    for z in zeilen[1:]:
        c = [text(x) for x in re.findall(r'<td[^>]*>(.*?)</td>', z, re.S)]
        if len(c) <= i['Spiele']:
            continue
        if re.match(r'\d{2}\.\d{2}\.\d{4}$', c[i['Datum']]):
            d, mo, j = c[i['Datum']].split('.')
            datum = '%s-%s-%s' % (j, mo, d)
        elif c[i['Datum']] and not re.match(r'^\s*$', c[i['Datum']]):
            datum = None  # Termin noch offen („n.V.“ o. ä.)
        stand = c[i['Spiele']] if re.match(r'\d{1,2}:\d{1,2}$', c[i['Spiele']]) else ''
        out.append({'datum': datum, 'heim': c[i['Heimmannschaft']], 'gast': c[i['Gastmannschaft']], 'stand': stand})
    return out


def termine_url(url, rueck):
    """Gruppen-Spielplan der laufenden Halbrunde zur Gruppenseite."""
    basis, _, query = url.partition('?')
    teile = [t for t in query.split('&') if t and not re.match(r'(displayTyp|displayDetail)=', t)]
    return basis + '?' + '&'.join(teile) + '&displayTyp=' + ('rueckrunde' if rueck else 'vorrunde') + '&displayDetail=meetings'


def halbrunde_rueck(zeilen):
    """Rückrunde, sobald eine Mannschaft mehr als n−1 Begegnungen hat."""
    sp = [int(z['sp']) for z in zeilen if str(z['sp']).isdigit()]
    return bool(sp) and max(sp) > len(zeilen) - 1


def tabellen_holen(args):
    """Je Mannschaft des Vereins die Tabelle ihrer Gruppe. Fehler je Gruppe
    werden gemeldet, brechen aber nichts ab."""
    if '--mannschaften' in args:
        liste = mannschaften_lesen(open(args[args.index('--mannschaften') + 1], encoding='utf-8').read())
        offline = {}
        for k, a in enumerate(args):
            if a == '--gruppe':
                offline[args[k + 1]] = open(args[k + 2], encoding='utf-8').read()
        laden = lambda m: offline[m['gruppe']]
        termine_offline = {}
        for k, a in enumerate(args):
            if a == '--termine':
                termine_offline[args[k + 1]] = open(args[k + 2], encoding='utf-8').read()
        termine_laden = lambda m, rueck: termine_offline[m['gruppe']]
    else:
        liste = mannschaften_lesen(holen(BASIS + 'clubTeams?club=' + CLUB))
        cache = {}

        def laden(m):
            if m['url'] not in cache:
                cache[m['url']] = holen('https://ttbw.click-tt.de' + m['url'] if m['url'].startswith('/') else m['url'])
            return cache[m['url']]

        def termine_laden(m, rueck):
            u = termine_url(m['url'], rueck)
            if u not in cache:
                cache[u] = holen('https://ttbw.click-tt.de' + u if u.startswith('/') else u)
            return cache[u]
    out = []
    for m in liste:
        try:
            zeilen = tabelle_lesen(laden(m))
        except Exception as e:  # eine kaputte Gruppe soll den Rest nicht kosten
            print('Tabelle %s (%s) übersprungen: %s' % (m['mannschaft'], m['liga'], e))
            continue
        nr = nummer(m['mannschaft'])
        eigen = [z['platz'] for z in zeilen if re.search('hohentengen', z['name'], re.I) and nummer(z['name']) == nr]
        t = {'mannschaft': m['mannschaft'], 'liga': m['liga'], 'gruppe': m['gruppe'],
             'eigen': eigen[0] if eigen else None, 'zeilen': zeilen}
        try:
            termine = termine_lesen(termine_laden(m, halbrunde_rueck(zeilen)))
            t['offen'] = [{'datum': x['datum'], 'heim': x['heim'], 'gast': x['gast']}
                          for x in termine if not x['stand']]
        except Exception as e:  # ohne Termine fehlt nur das Datum im Hinweis
            print('Termine %s (%s) übersprungen: %s' % (m['mannschaft'], m['liga'], e))
        out.append(t)
    return out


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
    try:
        tabellen = tabellen_holen(args)
    except Exception as e:
        print('Tabellen nicht abrufbar: %s' % e)
        tabellen = None
    daten = {
        'saison': '%d/%s' % (von.year, str(bis.year)[2:]),
        'quelle': url,
        'hallen': hallen_lesen(vseite),
        'spiele': spiele,
        'tabellen': tabellen or [],
    }
    try:
        alt = json.load(open(ziel, encoding='utf-8'))
    except (OSError, ValueError):
        alt = None
    if tabellen is None and alt:
        daten['tabellen'] = alt.get('tabellen') or []  # Abruf gescheitert: letzten Stand behalten
    if alt and all(alt.get(k) == daten[k] for k in ('spiele', 'hallen', 'tabellen')):
        print('Unverändert: %d Spiele, %d Tabellen.' % (len(spiele), len(daten['tabellen'])))
        return
    daten['abgerufen'] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='minutes')
    with open(ziel, 'w', encoding='utf-8') as f:
        json.dump(daten, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('%d Spiele, %d mit Ergebnis, Hallen: %s' % (
        len(spiele), sum(1 for s in spiele if s['stand']), ', '.join(daten['hallen'].values())))
    for t in daten['tabellen']:
        print('Tabelle %s · %s: %d Zeilen, eigener Platz %s, offen: %s' % (
            t['mannschaft'], t['liga'], len(t['zeilen']), t['eigen'],
            ', '.join(sorted(set(str(x['datum']) for x in t.get('offen', [])))) or '–'))


if __name__ == '__main__':
    main()
