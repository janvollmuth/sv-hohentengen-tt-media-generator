#!/usr/bin/env python3
"""Baut spielplan.json aus den Daten von Jans Tischtennis-Liveticker (Raspberry Pi).

Hintergrund: Seit dem 10.12.2026 weist click-TT den automatischen Abruf aus
der GitHub-Action ab (403). Der Liveticker auf Jans Pi hat die Spielpläne aller
Mannschaften ohnehin jeden Tag frisch vorliegen (data/schedule_<gruppe>.json).
Dieses Skript liest sie nur aus, es ruft selbst nichts aus dem Netz ab.

Der Ticker liefert je Begegnung Termin, Heim, Gast, ob gespielt und (seit
Dezember 2026) Halle, Liga-Kürzel, Ergebnis und Verlegt-Kennzeichen. Fehlt
etwas davon, kommt es aus der bisherigen spielplan.json bzw. aus den
game_states-Dateien des Tickers. Die offenen Spiele je Gruppe (für das Entsperr-Datum der Tabellen)
rechnet das Skript aus den Gruppenspielplänen des Tickers. Tabellen,
Spielerbilanzen und Q-TTR kommen aus data/liga_<gruppe>.json des Tickers;
fehlen sie, bleibt der letzte Stand.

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
    gueltig = [f for f in fixtures if f.get('start') and f.get('home') and f.get('away')]
    if gueltig and all(f.get('round') in ('0', '1') for f in gueltig):
        # Neuere Ticker-Daten kennen die Halbrunde selbst (round_type).
        hin = [f for f in gueltig if f['round'] == '0']
        rueck = [f for f in gueltig if f['round'] == '1']
        return _offen(hin, rueck)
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
    return _offen(hin, rueck)


def _offen(hin, rueck):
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


# ---------- Tabellen und Spielerbilanzen (data/liga_<gruppe>.json) ----------
# Legt der Ticker seit Dezember 2026 an (liga_daten.py im Ticker-Repository),
# nur wenn der Spielplan neue Ergebnisse zeigt.

ROEMISCH = {2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI'}
ZONEN = {'rise': 'auf', 'riseRelegation': 'rel-auf', 'fallRelegation': 'rel-ab', 'fall': 'ab'}
HALBRUNDE = {'vr': 'vorrunde', 'rr': 'rueckrunde'}


def nummer(name):
    """Mannschaftsnummer aus „SV Hohentengen II“, sonst 1."""
    teile = (name or '').split()
    for nr, r in ROEMISCH.items():
        if teile and teile[-1] == r:
            return nr
    return 1


def mannschaft(altersklasse, team):
    """„Erwachsene“ + „SV Hohentengen II“ → „Erwachsene II“ (wie früher bei click-TT)."""
    nr = nummer(team)
    return (altersklasse or 'Erwachsene') + (' ' + ROEMISCH[nr] if nr > 1 else '')


def ligen_lesen(ordner):
    out = []
    for pfad in sorted(glob.glob(os.path.join(ordner, 'liga_*.json'))):
        try:
            d = lesen(pfad)
        except (OSError, ValueError) as e:
            print('%s übersprungen: %s' % (os.path.basename(pfad), e))
            continue
        if isinstance(d, dict) and d.get('group'):
            out.append(d)
    return out


def zeit_iso(ts):
    return datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).isoformat(timespec='minutes')


def tabellen_bauen(ligen):
    """Tabellen im bisherigen Format, eine je eigene Mannschaft."""
    out, stand = [], None
    for d in ligen:
        tab = d.get('table') or {}
        zeilen = []
        for r in tab.get('rows') or []:
            zeilen.append({
                'platz': r.get('table_rank'), 'name': r.get('team_name') or '',
                'sp': str(r.get('meetings_count', '')), 's': str(r.get('meetings_won', '')),
                'u': str(r.get('meetings_tie', '')), 'n': str(r.get('meetings_lost', '')),
                'spiele': '%s:%s' % (r.get('matches_won', ''), r.get('matches_lost', '')),
                'diff': str(r.get('matches_relation', '')),
                'punkte': '%s:%s' % (r.get('points_won', ''), r.get('points_lost', '')),
                'zone': ZONEN.get(r.get('rise_fall_state'), ''),
            })
        if not zeilen:
            continue
        # Stand = ältester Abruf, damit die Anzeige nie zu frisch aussieht
        stand = min(stand or 1e12, tab.get('fetched_at') or 0)
        for z in zeilen:
            if eigen(z['name']):
                out.append({'mannschaft': mannschaft(d.get('age_group'), z['name']),
                            'liga': d.get('league') or '', 'gruppe': d['group'],
                            'eigen': z['platz'], 'zeilen': zeilen})
    return out, (zeit_iso(stand) if stand else '')


def qttr_sammeln(ligen):
    """Q-TTR und Status je Spieler-ID aus allen Mannschaftsmeldungen: {(id, halbrunde): (qttr, status)}."""
    out = {}
    for d in ligen:
        for h, pools in (d.get('pools') or {}).items():
            for t in pools.get('teams') or []:
                for p in t.get('teampool') or []:
                    q = p.get('player_qttr')
                    out[(p.get('player_id'), h)] = (str(q) if q else '', p.get('player_status') or '')
    return out


def ergebnis(won, lost):
    return '%s:%s' % (won or 0, lost or 0)


def bilanzen_bauen(ligen):
    """Spielerbilanzen im bisherigen Format, je eigene Mannschaft und Halbrunde."""
    qttr = qttr_sammeln(ligen)
    out = []
    for d in ligen:
        modus = d.get('play_mode') or ''
        for h, bal in sorted((d.get('balances') or {}).items()):
            anders = 'rr' if h == 'vr' else 'vr'
            for t in bal.get('teams') or []:
                spieler, maxpos = [], 0
                for p in t.get('single_player_statistics') or []:
                    pos = {}
                    for s in p.get('single_statistics') or []:
                        try:
                            k = int(s.get('opponent_rank'))
                        except (TypeError, ValueError):
                            continue
                        if str(s.get('points_won')) in ('0', '') and str(s.get('points_lost')) in ('0', ''):
                            continue  # 0:0 heißt: auf dieser Position nicht gespielt
                        pos[k] = ergebnis(s.get('points_won'), s.get('points_lost'))
                        maxpos = max(maxpos, k)
                    pid = p.get('player_id')
                    q, status = qttr.get((pid, h)) or qttr.get((pid, anders)) or ('', '')
                    spieler.append({'rang': '%s.%s' % (p.get('team_number'), p.get('player_rank')),
                                    'name': '%s, %s' % (p.get('player_lastname', ''), p.get('player_firstname', '')),
                                    'zusatz': status, 'einsaetze': int(p.get('meeting_count') or 0),
                                    'einzel': int(p.get('meeting_count') or 0), 'pos': pos,
                                    'gesamt': ergebnis(p.get('points_won'), p.get('points_lost')),
                                    'qttr': q or (qttr.get((pid, anders)) or ('',))[0]})
                if not spieler:
                    continue
                n = 6 if 'Sechser' in modus else max(4, maxpos)
                for s in spieler:
                    s['pos'] = [s['pos'].get(k, '') for k in range(1, n + 1)]
                doppel = [{'paar': '%s, %s / %s, %s' % (x.get('lastname_player_1', ''), x.get('firstname_player_1', ''),
                                                      x.get('lastname_player_2', ''), x.get('firstname_player_2', '')),
                           'anzahl': int(x.get('meeting_count') or 0),
                           'bilanz': ergebnis(x.get('points_won'), x.get('points_lost'))}
                          for x in t.get('double_player_statistics') or []]
                out.append({'positionen': n, 'spieler': spieler, 'doppel': doppel,
                            'summe': {'einzel': ergebnis(t.get('team_single_points_won'), t.get('team_single_points_lost')),
                                      'doppel': ergebnis(t.get('team_double_points_won'), t.get('team_double_points_lost')),
                                      'gesamt': ergebnis(t.get('team_total_points_won'), t.get('team_total_points_lost'))},
                            'mannschaft': mannschaft(d.get('age_group'), t.get('team_name')),
                            'liga': d.get('league') or '', 'gruppe': d['group'], 'halbrunde': HALBRUNDE[h]})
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
            stand = fx.get('score') or (a.get('stand', '') if a else '')
            if not stand and fx.get('state') == 'done':
                treffer = sorted(res.get((heim, gast), []), key=lambda r: tage(r[0], datum) if r[0] else 99)
                if treffer and (not treffer[0][0] or tage(treffer[0][0], datum) <= 3):
                    stand = treffer[0][1]
            verlegt = bool(fx.get('moved') or (a and (a.get('verlegt') or a['datum'] != datum or a['zeit'] != zeit)))
            spiele.append({
                'datum': datum, 'zeit': zeit, 'verlegt': verlegt,
                'ort': fx.get('hall') or (a.get('ort', '') if a else ''),
                'liga': fx.get('league') or (a['liga'] if a else LIGEN.get(gruppe, '')),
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
    ligen = ligen_lesen(ordner)
    tabellen, tabellen_stand = tabellen_bauen(ligen)
    # Gruppen, für die der Ticker (noch) keine Tabelle hat, behalten den letzten Stand.
    gruppen = set(t['gruppe'] for t in tabellen)
    behalten = [t for t in alt.get('tabellen') or [] if t.get('gruppe') not in gruppen]
    tabellen += behalten
    if behalten or not gruppen:
        tabellen_stand = alt.get('tabellen_stand') or alt.get('abgerufen') or ''
    tabellen = tabellen_offen(sorted(tabellen, key=lambda t: t.get('mannschaft', '')), ordner)
    bilanzen = bilanzen_bauen(ligen)
    # Q-TTR, die in keiner Meldung des Tickers steht: vom letzten Stand übernehmen.
    alte_q = {}
    for b in alt.get('bilanzen') or []:
        for s in b.get('spieler') or []:
            if s.get('qttr'):
                alte_q[(b.get('mannschaft'), b.get('halbrunde'), s.get('name'))] = s['qttr']
    for b in bilanzen:
        for s in b['spieler']:
            if not s['qttr']:
                s['qttr'] = alte_q.get((b['mannschaft'], b['halbrunde'], s['name']), '')
    # Halbrunden, die der Ticker (noch) nicht hat, bleiben auf dem alten Stand.
    neu = set((b['mannschaft'], b['halbrunde']) for b in bilanzen)
    bilanzen += [b for b in alt.get('bilanzen') or [] if (b.get('mannschaft'), b.get('halbrunde')) not in neu]
    bilanzen.sort(key=lambda b: (b.get('gruppe', ''), b.get('mannschaft', ''), b.get('halbrunde', '')))
    if (alt.get('spiele') == spiele and alt.get('tabellen', []) == tabellen
            and alt.get('bilanzen', []) == bilanzen):
        print('Unverändert: %d Spiele, %d Tabellen, %d Bilanzen.' % (len(spiele), len(tabellen), len(bilanzen)))
        return
    heute = datetime.date.today()
    j = heute.year if heute.month >= 8 else heute.year - 1
    daten = {
        'saison': alt.get('saison') or '%d/%s' % (j, str(j + 1)[2:]),
        'quelle': 'myTischtennis (über den Liveticker)',
        'hallen': alt.get('hallen') or {},
        'spiele': spiele,
        'tabellen': tabellen,
        'bilanzen': bilanzen,
        'tabellen_stand': tabellen_stand,
        'abgerufen': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='minutes'),
    }
    tmp = ziel + '.neu'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(daten, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, ziel)
    print('%d Spiele, %d mit Ergebnis, %d verlegt; %d Tabellen (Stand %s), %d Bilanzen.' % (
        len(spiele), sum(1 for s in spiele if s['stand']), sum(1 for s in spiele if s['verlegt']),
        len(tabellen), tabellen_stand or '–', len(bilanzen)))


if __name__ == '__main__':
    main()
