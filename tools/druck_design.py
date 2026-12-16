"""Druck-Design (tintensparend) aus den A4-Blöcken des hellen Saison-Designs.

Aufruf im Repo-Ordner: python3 tools/druck_design.py
"""
import re, sys
src = open('designs/saison-2026-27-hell.html').read()
blocks = re.findall(r'(<!-- [^>]*· a4 -->\n<div lang="de".*?)(?=\n<!-- |\Z)', src, re.S)
assert len(blocks) == 8, len(blocks)
out = []
for b in blocks:
    n0 = len(b)
    # Grund weiß statt Creme (auch im Foto-Verlauf)
    b = b.replace('rgba(245,242,238,', 'rgba(255,255,255,').replace('#F5F2EE', '#FFFFFF')
    # Etikett oben rechts: rote Kontur statt rote Fläche
    b, k = re.subn(r'background:#E03131; (padding:[^;]+; transform:rotate\(-2\.5deg\);)">(\s*)<div style="([^"]*?)color:#fff;',
                   r'background:#FFFFFF; border:5px solid #E03131; \1">\2<div style="\3color:#E03131;', b)
    assert k <= 1, ('stamp', k)
    # Heimspiel: „Kommt vorbei“-Kasten als Kontur
    if 'padding:34px 44px' in b:
        b = b.replace('<div style="background:#E03131; padding:34px 44px;', '<div style="background:#FFFFFF; border:6px solid #E03131; padding:28px 38px;')
        b = b.replace('font-size:57px; line-height:1.08; color:#fff;', 'font-size:57px; line-height:1.08; color:#E03131;')
        b = b.replace('color:rgba(255,255,255,0.88); flex:none;', 'color:#151515; flex:none;')
    # Einladung: Kalenderblatt und Schlussbanner als rote Kontur, Schrift rot
    if 'data-occasion="einladung"' in b:
        b, k = re.subn(r'background:#E03131; (display:flex; flex-direction:column; align-items:center;)', r'background:#FFFFFF; border:6px solid #E03131; \1', b)
        assert k == 1, ('kalender', k)
        b = re.sub(r'color:#ffffff;( line-height:1;"><span data-field="evKal| margin:[^"]*"><span data-field="evKal)', r'color:#E03131;\1', b)
        b, k = re.subn(r'data-hide-empty="zusatz" style="flex:none; background:#E03131; ', r'data-hide-empty="zusatz" style="flex:none; background:#FFFFFF; border:6px solid #E03131; ', b)
        assert k == 1, ('banner', k)
        b = b.replace('line-height:1.1; color:#fff; text-transform:uppercase;', 'line-height:1.1; color:#E03131; text-transform:uppercase;')
        # Punktierter Kreis oben rechts weg (spart Tinte)
        b = re.sub(r'border:\d+px dotted rgba\(224,49,49,0\.28\);', 'border:none;', b)
    # Saisonleiste: nur Trennlinie statt grauer Fläche
    b, k = re.subn(r'(data-season-strip="1" style="[^"]*?)background:#E6E1DA;', r'\1background:#FFFFFF; border-left:3px solid #E6E1DA;', b)
    assert k == 1, ('strip', k)
    # Fußzeile: rote Linie und rote Schrift statt roter Balken
    b, k = re.subn(r'(data-footer="1" style="[^"]*?)background:#B01818;([^"]*)"><div style="([^"]*?)color:#ffffff;',
                   r'\1background:#FFFFFF; border-top:4px solid #E03131;\2"><div style="\3color:#B01818;', b)
    assert k == 1, ('footer', k)
    # Tabelle: eigene Zeile zart rot hinterlegt, Schrift rot
    b = b.replace('data-mark-bg="#E03131"', 'data-mark-bg="#FDE6E6"').replace('data-mark-color="#ffffff"', 'data-mark-color="#B01818"')
    # Hintergrundkreis der Vereinsnachricht weg (spart Fläche)
    b = b.replace('background:rgba(21,21,21,0.04);', 'background:transparent;')
    out.append(b)
kopf = ('<!-- Saison 2026/27 · Druck: tintensparende A4-Aushänge. Erzeugt aus den A4-Blöcken\n'
        '     von saison-2026-27-hell.html: weißer Grund, Farbe nur als Linien und Schrift. -->\n')
open('designs/saison-2026-27-druck.html', 'w').write(kopf + '\n\n'.join(x.rstrip('\n') for x in out) + '\n')
print('ok', [re.search(r'data-occasion="(\w+)"', x).group(1) for x in out])
