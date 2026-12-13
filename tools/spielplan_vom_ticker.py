#!/usr/bin/env python3
"""Baut spielplan.json aus den Daten von Jans Tischtennis-Liveticker (Raspberry Pi).

Hintergrund: Seit dem 10.12.2026 weist click-TT den automatischen Abruf aus
der GitHub-Action ab (403). Der Liveticker auf Jans Pi hat die Spielpläne aller
Mannschaften ohnehin jeden Tag frisch vorliegen (data/schedule_<gruppe>.json).
Dieses Skript liest sie nur aus, es ruft selbst nichts aus dem Netz ab.

Der Ticker kennt je Begegnung nur Termin, Heim, Gast und ob gespielt. Alles
andere (Liga-Kürzel, Halle, Ergebnis, Verlegt-Kennzeichen) kommt aus der
bisherigen spielplan.json, Ergebnisse neuer Spiele aus den game_states-Dateien
des Tickers. Die offenen Spiele je Gruppe (für das Entsperr-Datum der Tabellen)
rechnet das Skript aus den Gruppenspielplänen des Tickers. Tabellen und
Spielerbilanzen bleiben auf dem letzten Stand.

Nur Standardbibliothek. Aufruf:
    python3 tools/spielplan_vom_ticker.py <ticker-datenordner> <spielplan.json>
<spielplan.json> wird gelesen (alter Stand) und nur bei Änderungen neu geschrieben.
"""
import datetime
import glob
import json
import os
import sys
from zoneinfo import ZoneInfo

VEREIN = 'SV Hohentengen'
BERLIN = ZoneInfo('Europe/Berlin')
# Gruppe im Ticker → Liga-Kürzel wie in click-TT (Rückfall, falls kein alter Eintrag passt)
LIGEN = {'530337': 'E BOL', '527961': 'E BK', '528960': 'E KLC', '531502': 'J19 KLB'}


def eigen(name):
    return name == VEREIN or name.startswith(VEREIN + ' ')


def lesen(pfad):
    with open(pfad, encoding='utf-8') as f:
        return json.load(f)


def ergebnisse(ordner):
    """Ergebnisse live verfolgter Spiele: (heim, gast) → [(datum, „9:3“)]."""
    out = {}
    for pfad in glob.glob(os.path.join(ordner, 'game_states_*.json')):
        try:
            daten = lesen(pfad)
        except (OSError, ValueError):
            continue
        for st in (daten.values() if isinstance(daten, dict) else []):
            if not isinstance(st, dict) or not st.get('finished') or not st.get('result_str'):
                continue
            datum = ''
            if st.get('finished_at'):
                try:
                    datum = lokal(st['finished_at'])[0]
                except (TypeError, ValueError):
                    pass
            out.setdefault((st.get('home'), st.get('away')), []).append((datum, st['result_str'].replace(' ', '')))
    return out


def lokal(wert):
    """ISO-Zeit (UTC) oder Unix-Zeit → (JJJJ-MM-TT, HH:MM) in deutscher Zeit."""
    if isinstance(wert, (int, float)):
        t = datetime.datetime.fromtimestamp(wert, datetime.timezone.utc)
    else:
        t = datetime.datetime.fromisoformat(wert)
        if t.tzinfo is None:
            t = t.replace(tzinfo=datetime.timezone.utc)
    t = t.astimezone(BERLIN)
    return t.strftime('%Y-%m-%d'), t.strftime('%H:%M')


def tage(a, b):
    return abs((datetime.date.fromisoformat(a) - datetime.date.fromisoformat(b)).days)


def halbrunde_offen(fixtures):
    """Offene Begegnungen der laufenden Halbrunde einer Gruppe: [{datum, heim, gast}].

    Ohne neuen Abruf aus dem Gruppenspielplan des Tickers. Hinrunde ist je
    Paarung das frühere der beiden Spiele (Heim und Gast getauscht), Rückrunde
    das spätere. Jugendgruppen mit nur einer Runde haben je Paarung ein Spiel.
    Läuft noch ein Hinrundenspiel, zählt die Hinrunde, sonst die Rückrunde.
    """
    paare = {}
    for fx in fixtures:
        if not fx.get('start') or not fx.get('home') or not fx.get('away'):
            continue
        paare.setdefault(frozenset((fx['home'], fx['away'])), []).append(fx)
    hin, rueck = [], []
    for liste in paare.values():
        liste.sort(key=lambda f: f['start'])
        hin.append(liste[0])
        rueck.extend(liste[1:])
    runde = hin if any(f.get('state') != 'done' for f in hin) else rueck
    offen = [f for f in runde if f.get('state') != 'done']
    offen.sort(key=lambda f: (f['start'], f['home']))
    return [{'datum': lokal(f['start'])[0], 'heim': f['home'], 'gast': f['away']} for f in offen]


def gruppen_offen(ordner):
    """Je Ticker-Gruppe die offenen Spiele der laufenden Halbrunde."""
    out = {}
    for pfad in sorted(glob.glob(os.path.join(ordner, 'schedule_*.json'))):
        gruppe = os.path.basename(pfad)[len('schedule_'):-len('.json')]
        try:
            out[gruppe] = halbrunde_offen(lesen(pfad).get('fixtures') or [])
        except (OSError, ValueError, TypeError) as e:
            print('Offene Spiele %s übersprungen: %s' % (gruppe, e))
    return out


def tabellen_offen(tabellen, ordner):
    """Setzt in jeder Tabelle „offen“ (Grundlage des Entsperr-Datums) neu."""
    offen = gruppen_offen(ordner)
    out = []
    for t in tabellen:
        t = dict(t)
        if t.get('gruppe') in offen:
            t['offen'] = offen[t['gruppe']]
        out.append(t)
    return out


def bauen(ordner, alt):
    alte = list((alt or {}).get('spiele') or [])
    frei = list(range(len(alte)))  # noch nicht zugeordnete alte Einträge
    res = ergebnisse(ordner)
    spiele, gruppen = [], 0
    for pfad in sorted(glob.glob(os.path.join(ordner, 'schedule_*.json'))):
        gruppe = os.path.basename(pfad)[len('schedule_'):-len('.json')]
        gruppen += 1
        for fx in lesen(pfad).get('fixtures') or []:
            heim, gast = fx.get('home') or '', fx.get('away') or ''
            if not (eigen(heim) or eigen(gast)) or not fx.get('start'):
                continue
            datum, zeit = lokal(fx['start'])
            # passenden alten Eintrag suchen: gleiche Paarung, nächstgelegener Termin
            kand = [i for i in frei if alte[i]['heim'] == heim and alte[i]['gast'] == gast]
            a = None
            if kand:
                i = min(kand, key=lambda k: tage(alte[k]['datum'], datum))
                frei.remove(i)
                a = alte[i]
            stand = a.get('stand', '') if a else ''
            if not stand and fx.get('state') == 'done':
                treffer = sorted(res.get((heim, gast), []), key=lambda r: tage(r[0], datum) if r[0] else 99)
                if treffer and (not treffer[0][0] or tage(treffer[0][0], datum) <= 3):
                    stand = treffer[0][1]
            verlegt = bool(a and (a.get('verlegt') or a['datum'] != datum or a['zeit'] != zeit))
            spiele.append({
                'datum': datum, 'zeit': zeit, 'verlegt': verlegt,
                'ort': a.get('ort', '') if a else '',
                'liga': a['liga'] if a else LIGEN.get(gruppe, ''),
                'heim': heim, 'gast': gast, 'stand': stand,
            })
    if not gruppen:
        raise SystemExit('Keine schedule_*.json in %s gefunden.' % ordner)
    spiele.sort(key=lambda s: (s['datum'], s['zeit'], s['heim']))
    return spiele


def main():
    ordner, ziel = sys.argv[1], sys.argv[2]
    try:
        alt = lesen(ziel)
    except (OSError, ValueError):
        alt = None
    spiele = bauen(ordner, alt)
    if not spiele:
        raise SystemExit('Keine Spiele des Vereins im Ticker gefunden.')
    alt = alt or {}
    tabellen = tabellen_offen(alt.get('tabellen') or [], ordner)
    if alt.get('spiele') == spiele and alt.get('tabellen', []) == tabellen:
        print('Unverändert: %d Spiele.' % len(spiele))
        return
    heute = datetime.date.today()
    j = heute.year if heute.month >= 8 else heute.year - 1
    daten = {
        'saison': alt.get('saison') or '%d/%s' % (j, str(j + 1)[2:]),
        'quelle': 'myTischtennis (über den Liveticker)',
        'hallen': alt.get('hallen') or {},
        'spiele': spiele,
        'tabellen': tabellen,
        'bilanzen': alt.get('bilanzen') or [],
        # Tabellen/Bilanzen stammen noch aus dem letzten click-TT-Abruf
        'tabellen_stand': alt.get('tabellen_stand') or alt.get('abgerufen') or '',
        'abgerufen': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='minutes'),
    }
    tmp = ziel + '.neu'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(daten, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, ziel)
    print('%d Spiele, %d mit Ergebnis, %d verlegt.' % (
        len(spiele), sum(1 for s in spiele if s['stand']), sum(1 for s in spiele if s['verlegt'])))


if __name__ == '__main__':
    main()
