"""Lagebericht des Raspberry Pi für das Home-Widget.

Liest, was Liveticker und Spielplan-Skript ohnehin hinterlassen, und schreibt
daraus status.json. Ruft nichts im Netz ab. Die Datei liegt öffentlich auf
GitHub, deshalb stehen darin nur Zeiten, Zähler und ok/Fehler, keine Namen
und keine Texte aus dem Log.

Aufruf (aus tools/pi_status.sh):
    python3 -I pi_status.py --ticker DATA_DIR --spielplan-status DATEI \
        --dienst active status.json
"""

import argparse
import datetime
import json
import os
import shutil

VERSION = 1


def _jetzt():
    return datetime.datetime.now().astimezone()


def _iso(dt):
    return dt.isoformat(timespec='seconds')


def _json_lesen(pfad):
    """Inhalt einer JSON-Datei oder None, wenn sie fehlt oder kaputt ist."""
    try:
        with open(pfad, encoding='utf-8') as f:
            daten = json.load(f)
        return daten if isinstance(daten, dict) else None
    except (OSError, ValueError):
        return None


def _zahl_lesen(pfad):
    try:
        with open(pfad, encoding='utf-8') as f:
            return float(f.read().split()[0])
    except (OSError, ValueError, IndexError):
        return None


def pi_daten(jetzt, proc='/proc/uptime', temp='/sys/class/thermal/thermal_zone0/temp', platte='/'):
    laufzeit = _zahl_lesen(proc)
    milligrad = _zahl_lesen(temp)
    try:
        belegung = shutil.disk_usage(platte)
        frei = round(100 * belegung.free / belegung.total)
    except OSError:
        frei = None
    return {
        'zeit': _iso(jetzt),
        'an_seit': _iso(jetzt - datetime.timedelta(seconds=laufzeit)) if laufzeit is not None else None,
        'temperatur_c': round(milligrad / 1000, 1) if milligrad is not None else None,
        'speicher_frei_prozent': frei,
    }


def ticker_daten(ordner, dienst):
    """Lagebericht des Tickers (data/widget_status.json) plus Dienststatus."""
    bericht = _json_lesen(os.path.join(ordner, 'widget_status.json'))
    return {'dienst': dienst, 'bericht': bericht}


def spielplan_daten(pfad):
    daten = _json_lesen(pfad)
    if daten is None:
        return None
    return {k: daten.get(k) for k in ('zeit', 'ok', 'code', 'hochgeladen')}


def lagebericht(ticker_ordner, spielplan_status, dienst, jetzt=None, **pi_pfade):
    jetzt = jetzt or _jetzt()
    return {
        'version': VERSION,
        'pi': pi_daten(jetzt, **pi_pfade),
        'ticker': ticker_daten(ticker_ordner, dienst),
        'spielplan_upload': spielplan_daten(spielplan_status),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--ticker', required=True, help='data-Ordner des Livetickers')
    parser.add_argument('--spielplan-status', required=True, help='Statusdatei von pi_spielplan.sh')
    parser.add_argument('--dienst', default='unbekannt', help='Ausgabe von systemctl is-active')
    parser.add_argument('ziel', help='zu schreibende status.json')
    args = parser.parse_args()
    daten = lagebericht(args.ticker, args.spielplan_status, args.dienst)
    tmp = args.ziel + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(daten, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, args.ziel)


if __name__ == '__main__':
    main()
