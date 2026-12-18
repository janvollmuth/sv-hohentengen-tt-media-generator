/* SVH Mediengenerator
   Designs liegen in designs/ (Manifest: designs/manifest.json)
   Fotos liegen verschlüsselt in photos/ (Paket: photos/pack.json)
   Neue Designs, Anlässe und Fotos brauchen keine Änderung an dieser Datei –
   siehe README.md. */

/* Abteilungen: bestimmen, welche Anlässe zur Wahl stehen. Eine neue Abteilung
   braucht hier eine Zeile, Anlässe mit passendem dept und ein Design.
   disabled: true = Abteilung bleibt sichtbar, ist aber nicht anwählbar
   (Anlässe, Felder und Designs bleiben erhalten). */
var DEPTS = [
  { id: 'tt', label: 'Tischtennis' },
  { id: 'fb', label: 'Fußball', disabled: true }
];
function deptEnabled(id) {
  return DEPTS.some(function (d) { return d.id === id && !d.disabled; });
}

var OCCASIONS = [
  { id: 'ankuendigung', label: 'Heimspiel', dept: 'tt' },
  { id: 'erinnerung', label: 'Erinnerung', dept: 'tt' },
  { id: 'ergebnis', label: 'Ergebnis', dept: 'tt' },
  { id: 'wochenvorschau', label: 'Wochenvorschau', dept: 'tt' },
  { id: 'ergebnisse', label: 'Ergebnisse der Woche', dept: 'tt' },
  { id: 'tabelle', label: 'Tabellen', dept: 'tt' },
  { id: 'bilanz', label: 'Spielerbilanzen', dept: 'tt' },
  { id: 'portrait', label: 'Spielerporträt', dept: 'tt' },
  { id: 'werbung', label: 'Mitglieder werben', dept: 'tt' },
  { id: 'nachricht', label: 'Vereinsnachricht', dept: 'tt' },
  { id: 'einladung', label: 'Einladung', dept: 'tt' },
  { id: 'feiertage', label: 'Weihnachten & Neujahr', dept: 'tt' },
  { id: 'fbSpieltag', label: 'Spieltag', dept: 'fb' },
  { id: 'fbErinnerung', label: 'Erinnerung', dept: 'fb' },
  { id: 'fbErgebnis', label: 'Ergebnis', dept: 'fb' }
];
function deptOf(occ) {
  var o = occasionById(occ);
  return o.dept || 'tt';
}
function occasionsFor(dept) {
  return OCCASIONS.filter(function (o) { return o.dept === dept; });
}

var FORMATS = [
  /* Gerendert wird in doppelter Auflösung (ratio 2, glatte Kanten), geliefert
     aber genau in Instagram-Größe (out = 1). Größere Bilder rechnet Instagram
     selbst herunter – mit einfacherem Filter und härterer Kompression, kleine
     Schrift wirkt dann weich. Das saubere Halbieren übernehmen wir. */
  { id: 'story', label: 'Story & WhatsApp', note: '1080 × 1920', w: 1080, h: 1920, ratio: 2, out: 1 },
  { id: 'post45', label: 'Beitrag 4:5', note: '1080 × 1350', w: 1080, h: 1350, ratio: 2, out: 1 },
  { id: 'post11', label: 'Beitrag 1:1', note: '1080 × 1080', w: 1080, h: 1080, ratio: 2, out: 1 },
  { id: 'a4', label: 'A4-Aushang', note: 'zum Ausdrucken', w: 1240, h: 1754, ratio: 2 }
];

/* Feldregister: Beschriftung, Reihenfolge, Standardwert.
   scope 'occasion' = Wert gilt nur für diesen Anlass.
   computed = kein Eingabefeld, wird aus anderen Feldern gebildet. */
/* ---------- Datum & Uhrzeit ----------
   Felder mit picker werden über die Datums-/Zeitauswahl des Geräts befüllt.
   Gespeichert wird der Rohwert (2026-10-17, 19:30, 2026-10-17T19:30), ins
   Bild kommt die deutsche Schreibweise. Tippfehler wie „So, 26.09.“ an einem
   Samstag sind damit ausgeschlossen. Alte Freitext-Werte bleiben lesbar. */
var WTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function parseIsoDate(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
function fmtTag(d) { return WTAGE[d.getDay()] + ', ' + pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.'; }
function mondayOf(d) { var t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t; }
function isoWeek(d) {
  var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  var day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  var y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 864e5 + 1) / 7);
}
function plusDays(d, n) { var t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); t.setDate(t.getDate() + n); return t; }
function fmtPicker(f, raw) {
  raw = raw == null ? '' : String(raw).trim();
  if (!raw) return '';
  if (f.picker === 'time') return /^\d{2}:\d{2}/.test(raw) ? raw.slice(0, 5) : raw;
  var d = parseIsoDate(raw);
  if (!d) return raw;
  if (f.picker === 'date') return fmtTag(d);
  if (f.picker === 'datetime') { var tm = /T(\d{2}:\d{2})/.exec(raw); return fmtTag(d) + (tm ? ' · ' + tm[1] : ''); }
  if (f.picker === 'week') {
    var mo = mondayOf(d), su = plusDays(mo, 6);
    var range = mo.getMonth() === su.getMonth()
      ? pad2(mo.getDate()) + '.–' + pad2(su.getDate()) + '.' + pad2(su.getMonth() + 1) + '.'
      : pad2(mo.getDate()) + '.' + pad2(mo.getMonth() + 1) + '.–' + pad2(su.getDate()) + '.' + pad2(su.getMonth() + 1) + '.';
    return 'KW ' + isoWeek(mo) + ' · ' + range;
  }
  return raw;
}
var HEUTE = new Date();
/* Kalenderblatt der Einladung aus „Sa, 16.01.“ (formatiertes Datum). */
var WTAGE_LANG = { So: 'Sonntag', Mo: 'Montag', Di: 'Dienstag', Mi: 'Mittwoch', Do: 'Donnerstag', Fr: 'Freitag', Sa: 'Samstag' };
var MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
function evZeile(v, n) {
  var anzahl = parseInt(v.evProgAnzahl, 10);
  /* Beim Ermitteln, welche Eingaben ein Layout braucht, stehen hier
     Platzhalter statt Zahlen – dann beide Felder zurückgeben. */
  if (isNaN(anzahl)) return String(v.evProgAnzahl) + v['evProg' + n];
  return n <= anzahl ? v['evProg' + n] : '';
}
function evKalender(txt) {
  var m = /^(So|Mo|Di|Mi|Do|Fr|Sa), (\d{2})\.(\d{2})\.$/.exec(String(txt || '').trim());
  if (!m) return null;
  return { wochentag: WTAGE_LANG[m[1]], tag: String(+m[2]), monat: MONATE[+m[3] - 1] };
}
/* Auf-/Abstiegszonen der Tabelle (Farbstreifen vor dem Platz). */
var TB_ZONEN = ['', 'Aufstieg', 'Relegation ↑', 'Relegation ↓', 'Abstieg'];
var TB_ZONE_FARBEN = { Aufstieg: '#2f9e44', Relegation: '#E8A33D', Abstieg: '#8f8f8f' };
function tbZoneArt(wert) { return String(wert || '').split(' ')[0]; }
var WOCHE = mondayOf(HEUTE);
var NAECHSTER_SA = plusDays(HEUTE, (6 - HEUTE.getDay() + 7) % 7);

var FIELDS = [
  /* Eigene Mannschaft: Auswahl statt Freitext, damit die Schreibweise über
     alle Beiträge gleich bleibt. Neue Mannschaft = eine Zeile mehr.
     scope 'dept': Tischtennis und Fußball haben eigene Mannschaften. */
  { id: 'heim', label: 'Eigene Mannschaft', scope: 'dept',
    defs: { tt: 'SV Hohentengen', fb: 'SV Hohentengen' },
    optionsByDept: {
      tt: ['SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'],
      fb: ['SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen A-Jugend', 'SV Hohentengen B-Jugend']
    } },
  { id: 'gegner', label: 'Gegner', scope: 'dept', max: 26,
    defs: { tt: 'TTC Musterstadt', fb: 'FC Beispielheim' } },
  { id: 'liga', label: 'Liga', scope: 'dept', max: 30,
    defs: { tt: 'Bezirksklasse Gruppe 2', fb: 'Kreisliga A' } },
  { id: 'spieltag', label: 'Spieltag', def: '7. Spieltag', max: 18 },
  { id: 'datum', label: 'Datum', picker: 'date', short: true, def: isoDate(NAECHSTER_SA) },
  { id: 'uhrzeit', label: 'Uhrzeit', picker: 'time', short: true, def: '19:30' },
  { id: 'anstoss', label: 'Anstoß', picker: 'time', short: true, def: '15:00' },
  { id: 'halle', label: 'Halle', def: 'Mehrzweckhalle, Schulstraße 5', max: 42 },
  { id: 'sportplatz', label: 'Sportplatz', def: 'Sportgelände Hohentengen', max: 42 },
  { id: 'punkteHeim', label: 'Punkte eigene Mannschaft', def: '9', short: true, max: 3 },
  { id: 'punkteGast', label: 'Punkte Gegner', def: '5', short: true, max: 3 },
  { id: 'toreHeim', label: 'Tore eigene Mannschaft', def: '3', short: true, max: 3 },
  { id: 'toreGast', label: 'Tore Gegner', def: '1', short: true, max: 3 },
  { id: 'halbzeit', label: 'Halbzeitstand', def: '2:0', max: 8 },
  /* Torschützen: eine Zeile je Tor. Leere Zeilen verschwinden im Layout,
     damit auch ein 1:0 sauber aussieht. */
  { id: 'tor1', label: 'Tor 1', subtitle: 'Minute und Name, z. B. „12 Max Mustermann" — Gegentor: ein G davor', def: "12' Max Mustermann", max: 26, optional: true },
  { id: 'tor2', label: 'Tor 2', def: "34' Jonas Beispiel", max: 26, optional: true },
  { id: 'tor3', label: 'Tor 3', def: "71' Max Mustermann", max: 26, optional: true },
  { id: 'tor4', label: 'Tor 4', def: "G 88' L. Gegner", max: 26, optional: true },
  { id: 'tor5', label: 'Tor 5', def: '', max: 26, optional: true },
  { id: 'tor6', label: 'Tor 6', def: '', max: 26, optional: true },
  { id: 'tor7', label: 'Tor 7', def: '', max: 26, optional: true },
  { id: 'tor8', label: 'Tor 8', def: '', max: 26, optional: true },
  { id: 'tor9', label: 'Tor 9', def: '', max: 26, optional: true },
  { id: 'tor10', label: 'Tor 10', def: '', max: 26, optional: true },
  { id: 'ausgang', label: 'Ausgang', def: 'Sieg', options: ['Sieg', 'Niederlage', 'Unentschieden'] },
  { id: 'spielerName', label: 'Name', def: 'Max Mustermann', max: 24 },
  { id: 'spielerRolle', label: 'Mannschaft / Position', subtitle: 'Position wird durchnummeriert, z. B. „Herren I · Position 3"', def: 'Herren I · Position 3', max: 36 },
  { id: 'titel', label: 'Titel', scope: 'occasion', max: 40, defs: {
      werbung: 'Komm zum Probetraining',
      nachricht: 'Neuigkeiten aus der Abteilung',
      einladung: 'Vereinsmeisterschaft',
      feiertage: 'Frohe Weihnachten'
    } },
  { id: 'text', label: 'Text', scope: 'occasion', textarea: true, max: 230, maxByOcc: { einladung: 400 }, defs: {
      portrait: 'Seit zwölf Jahren im Verein, seit drei Jahren in der Ersten. Aufschlag mit Seitenschnitt, Nerven aus Draht.',
      werbung: 'Schläger gibt es bei uns, Vorkenntnisse brauchst du nicht. Einfach in Sportschuhen vorbeikommen — Kinder, Jugendliche und Erwachsene willkommen.',
      nachricht: 'Kurz und knapp, was gerade wichtig ist: Termine, Beschlüsse, Danksagungen — was die Abteilung wissen sollte.',
      einladung: 'Ob Stammspieler, Jugend oder Hobby: Wir spielen unsere Vereinsmeister aus und freuen uns auf einen spannenden Tag in der Halle.',
      feiertage: 'Danke an alle Spieler, Fans und Helfer für eine starke Hinrunde. Wir wünschen euch erholsame Feiertage!'
    } },
  { id: 'zeiten', label: 'Trainingszeiten', def: 'Di & Do 19:00 Uhr · Mehrzweckhalle', max: 44 },
  { id: 'kontakt', label: 'Kontakt', scope: 'dept', max: 38,
    defs: { tt: 'tischtennis@sv-hohentengen.de', fb: 'fussball@sv-hohentengen.de' } },
  /* Instagram-Account: bei Mitglieder werben als eigene Zeile, im Aushang (A4)
     und in der Wochenvorschau unten in der Saisonleiste. fixed = kein
     Eingabefeld, immer der hinterlegte Wert. */
  { id: 'insta', label: 'Instagram-Account', scope: 'dept', fixed: true,
    defs: { tt: '@svhohentengen1948.tt', fb: '' } },
  /* Tabelle (Kopf): Liga, Stand und welche Zeile hervorgehoben wird.
     Die Zeilen selbst stehen weiter unten (tbPl/tbName/tbSp/tbPkt). */
  { id: 'tbLiga', label: 'Liga', max: 34, def: 'Bezirksklasse Gr.\u00a02' },
  { id: 'tbStand', label: 'Stand vom', picker: 'date', short: true, def: isoDate(HEUTE) },
  { id: 'tbFazit', label: 'Fazit', optional: true, max: 48, def: '',
    subtitle: 'Leer lassen: kommt automatisch aus der Tabelle, z. B. „Herbstmeister!“ oder „Platz 3 – 2 Punkte hinter der Relegation“.' },
  { id: 'tbEigen', label: 'Hervorheben: Platz', short: true, def: '3', options: ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '– keiner –' },
  { id: 'zusatz', label: 'Zusätzlicher Text', scope: 'occasion', textarea: true, max: 70, defs: {
      ankuendigung: 'Kommt vorbei!',
      erinnerung: 'Wir brauchen euch — kommt vorbei!',
      ergebnis: 'Danke für eure Unterstützung!',
      wochenvorschau: 'Drückt uns die Daumen!',
      ergebnisse: 'Danke für eure Unterstützung!',
      fbSpieltag: 'Kommt vorbei und macht Stimmung!',
      fbErinnerung: 'Kommt vorbei und unterstützt die Mannschaft!',
      fbErgebnis: 'Danke für eure Unterstützung!',
      einladung: 'Alle sind willkommen – auch Hobbyspieler!',
      feiertage: 'Wir sehen uns im neuen Jahr an der Platte!'
    } },
  /* Wochenvorschau: bis zu sechs Spiele. Ohne Mannschaft verschwindet die
     Zeile im Bild, und die übrigen Felder dieses Spiels werden ausgeblendet. */
  { id: 'wvZeitraum', label: 'Woche', picker: 'week', rebuild: true, spielplanWoche: true, def: isoDate(WOCHE),
    subtitle: 'Einen beliebigen Tag der Woche wählen – Kalenderwoche und Zeitraum werden daraus gebildet.' },
  { id: 'wvTeam1', label: 'Mannschaft', group: 'Spiel 1', short: true, optional: true, rebuild: true, def: 'SV Hohentengen', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'wvGegner1', label: 'Gegner', group: 'Spiel 1', short: true, optional: true, dependsOn: 'wvTeam1', def: 'TTC Musterstadt', max: 26 },
  { id: 'wvTermin1', label: 'Tag & Uhrzeit', group: 'Spiel 1', short: true, optional: true, dependsOn: 'wvTeam1', picker: 'datetime', inWeek: 'wvZeitraum', def: isoDate(plusDays(WOCHE, 5)) + 'T19:30' },
  { id: 'wvOrt1', label: 'Ort', group: 'Spiel 1', short: true, dependsOn: 'wvTeam1', def: 'Heim', options: ['Heim', 'Auswärts'] },
  { id: 'wvTeam2', label: 'Mannschaft', group: 'Spiel 2', short: true, optional: true, rebuild: true, def: 'SV Hohentengen 2', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'wvGegner2', label: 'Gegner', group: 'Spiel 2', short: true, optional: true, dependsOn: 'wvTeam2', def: 'TV Beispielheim', max: 26 },
  { id: 'wvTermin2', label: 'Tag & Uhrzeit', group: 'Spiel 2', short: true, optional: true, dependsOn: 'wvTeam2', picker: 'datetime', inWeek: 'wvZeitraum', def: isoDate(plusDays(WOCHE, 4)) + 'T20:00' },
  { id: 'wvOrt2', label: 'Ort', group: 'Spiel 2', short: true, dependsOn: 'wvTeam2', def: 'Auswärts', options: ['Heim', 'Auswärts'] },
  { id: 'wvTeam3', label: 'Mannschaft', group: 'Spiel 3', short: true, optional: true, rebuild: true, def: 'SV Hohentengen U19', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'wvGegner3', label: 'Gegner', group: 'Spiel 3', short: true, optional: true, dependsOn: 'wvTeam3', def: 'SG Nachbarort', max: 26 },
  { id: 'wvTermin3', label: 'Tag & Uhrzeit', group: 'Spiel 3', short: true, optional: true, dependsOn: 'wvTeam3', picker: 'datetime', inWeek: 'wvZeitraum', def: isoDate(plusDays(WOCHE, 5)) + 'T14:00' },
  { id: 'wvOrt3', label: 'Ort', group: 'Spiel 3', short: true, dependsOn: 'wvTeam3', def: 'Heim', options: ['Heim', 'Auswärts'] },
  { id: 'wvTeam4', label: 'Mannschaft', group: 'Spiel 4', short: true, optional: true, rebuild: true, def: '', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'wvGegner4', label: 'Gegner', group: 'Spiel 4', short: true, optional: true, dependsOn: 'wvTeam4', def: '', max: 26 },
  { id: 'wvTermin4', label: 'Tag & Uhrzeit', group: 'Spiel 4', short: true, optional: true, dependsOn: 'wvTeam4', picker: 'datetime', inWeek: 'wvZeitraum', def: '' },
  { id: 'wvOrt4', label: 'Ort', group: 'Spiel 4', short: true, dependsOn: 'wvTeam4', def: 'Heim', options: ['Heim', 'Auswärts'] },
  { id: 'wvTeam5', label: 'Mannschaft', group: 'Spiel 5', short: true, optional: true, rebuild: true, def: '', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'wvGegner5', label: 'Gegner', group: 'Spiel 5', short: true, optional: true, dependsOn: 'wvTeam5', def: '', max: 26 },
  { id: 'wvTermin5', label: 'Tag & Uhrzeit', group: 'Spiel 5', short: true, optional: true, dependsOn: 'wvTeam5', picker: 'datetime', inWeek: 'wvZeitraum', def: '' },
  { id: 'wvOrt5', label: 'Ort', group: 'Spiel 5', short: true, dependsOn: 'wvTeam5', def: 'Heim', options: ['Heim', 'Auswärts'] },
  { id: 'wvTeam6', label: 'Mannschaft', group: 'Spiel 6', short: true, optional: true, rebuild: true, def: '', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'wvGegner6', label: 'Gegner', group: 'Spiel 6', short: true, optional: true, dependsOn: 'wvTeam6', def: '', max: 26 },
  { id: 'wvTermin6', label: 'Tag & Uhrzeit', group: 'Spiel 6', short: true, optional: true, dependsOn: 'wvTeam6', picker: 'datetime', inWeek: 'wvZeitraum', def: '' },
  { id: 'wvOrt6', label: 'Ort', group: 'Spiel 6', short: true, dependsOn: 'wvTeam6', def: 'Heim', options: ['Heim', 'Auswärts'] },
  /* Ergebnisse der Woche: bis zu sechs Spiele. Punkte per Auswahl (kein
     Tippen), Sieg/Remis/Niederlage wird daraus gebildet. */
  { id: 'weZeitraum', label: 'Woche', picker: 'week', rebuild: true, spielplanWoche: true, def: isoDate(WOCHE),
    subtitle: 'Einen beliebigen Tag der Woche wählen – Kalenderwoche und Zeitraum werden daraus gebildet.' },
  { id: 'weTeam1', label: 'Mannschaft', group: 'Spiel 1', short: true, optional: true, rebuild: true, def: 'SV Hohentengen', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'weGegner1', label: 'Gegner', group: 'Spiel 1', short: true, optional: true, dependsOn: 'weTeam1', def: 'TTC Musterstadt', max: 26 },
  { id: 'weHeim1', label: 'Punkte SVH', group: 'Spiel 1', short: true, dependsOn: 'weTeam1', def: '9', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weGast1', label: 'Punkte Gegner', group: 'Spiel 1', short: true, dependsOn: 'weTeam1', def: '5', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weTeam2', label: 'Mannschaft', group: 'Spiel 2', short: true, optional: true, rebuild: true, def: 'SV Hohentengen 2', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'weGegner2', label: 'Gegner', group: 'Spiel 2', short: true, optional: true, dependsOn: 'weTeam2', def: 'TV Beispielheim', max: 26 },
  { id: 'weHeim2', label: 'Punkte SVH', group: 'Spiel 2', short: true, dependsOn: 'weTeam2', def: '6', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weGast2', label: 'Punkte Gegner', group: 'Spiel 2', short: true, dependsOn: 'weTeam2', def: '9', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weTeam3', label: 'Mannschaft', group: 'Spiel 3', short: true, optional: true, rebuild: true, def: 'SV Hohentengen U19', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'weGegner3', label: 'Gegner', group: 'Spiel 3', short: true, optional: true, dependsOn: 'weTeam3', def: 'SG Nachbarort', max: 26 },
  { id: 'weHeim3', label: 'Punkte SVH', group: 'Spiel 3', short: true, dependsOn: 'weTeam3', def: '5', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weGast3', label: 'Punkte Gegner', group: 'Spiel 3', short: true, dependsOn: 'weTeam3', def: '5', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weTeam4', label: 'Mannschaft', group: 'Spiel 4', short: true, optional: true, rebuild: true, def: '', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'weGegner4', label: 'Gegner', group: 'Spiel 4', short: true, optional: true, dependsOn: 'weTeam4', def: '', max: 26 },
  { id: 'weHeim4', label: 'Punkte SVH', group: 'Spiel 4', short: true, dependsOn: 'weTeam4', def: '', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weGast4', label: 'Punkte Gegner', group: 'Spiel 4', short: true, dependsOn: 'weTeam4', def: '', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weTeam5', label: 'Mannschaft', group: 'Spiel 5', short: true, optional: true, rebuild: true, def: '', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'weGegner5', label: 'Gegner', group: 'Spiel 5', short: true, optional: true, dependsOn: 'weTeam5', def: '', max: 26 },
  { id: 'weHeim5', label: 'Punkte SVH', group: 'Spiel 5', short: true, dependsOn: 'weTeam5', def: '', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weGast5', label: 'Punkte Gegner', group: 'Spiel 5', short: true, dependsOn: 'weTeam5', def: '', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weTeam6', label: 'Mannschaft', group: 'Spiel 6', short: true, optional: true, rebuild: true, def: '', options: ['', 'SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'] },
  { id: 'weGegner6', label: 'Gegner', group: 'Spiel 6', short: true, optional: true, dependsOn: 'weTeam6', def: '', max: 26 },
  { id: 'weHeim6', label: 'Punkte SVH', group: 'Spiel 6', short: true, dependsOn: 'weTeam6', def: '', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  { id: 'weGast6', label: 'Punkte Gegner', group: 'Spiel 6', short: true, dependsOn: 'weTeam6', def: '', options: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], emptyLabel: '–' },
  /* Tabelle: bis zu zehn Plätze. Ohne Mannschaft verschwindet die Zeile.
     Die eigene Mannschaft wird über ihren Platz hervorgehoben (tbEigen,
     im Layout per data-mark-if). Der Rang (tbPl) steht nicht im Formular –
     er kommt aus click-TT bzw. ist 1–10. */
  /* Mannschaften in der Gruppe – nur nötig, wenn es mehr als zehn sind und
     die Grafik einen Ausschnitt zeigt (sonst zählen die Zeilen). */
  { id: 'tbAnzahl', hidden: true, def: '' },
  { id: 'tbPl1', hidden: true, def: '1' },
  { id: 'tbName1', label: 'Mannschaft', group: 'Platz 1', optional: true, rebuild: true, def: 'TTC Musterstadt', max: 32 },
  { id: 'tbSp1', label: 'Spiele', group: 'Platz 1', short: true, dependsOn: 'tbName1', def: '7', max: 3 },
  { id: 'tbPkt1', label: 'Punkte', group: 'Platz 1', short: true, dependsOn: 'tbName1', def: '12:2', max: 6 },
  { id: 'tbZone1', label: 'Auf-/Abstieg', group: 'Platz 1', dependsOn: 'tbName1', def: 'Aufstieg', options: TB_ZONEN, emptyLabel: '–' },
  { id: 'tbPl2', hidden: true, def: '2' },
  { id: 'tbName2', label: 'Mannschaft', group: 'Platz 2', optional: true, rebuild: true, def: 'TV Beispielheim', max: 32 },
  { id: 'tbSp2', label: 'Spiele', group: 'Platz 2', short: true, dependsOn: 'tbName2', def: '7', max: 3 },
  { id: 'tbPkt2', label: 'Punkte', group: 'Platz 2', short: true, dependsOn: 'tbName2', def: '11:3', max: 6 },
  { id: 'tbZone2', label: 'Auf-/Abstieg', group: 'Platz 2', dependsOn: 'tbName2', def: 'Relegation ↑', options: TB_ZONEN, emptyLabel: '–' },
  { id: 'tbPl3', hidden: true, def: '3' },
  { id: 'tbName3', label: 'Mannschaft', group: 'Platz 3', optional: true, rebuild: true, def: 'SV Hohentengen', max: 32 },
  { id: 'tbSp3', label: 'Spiele', group: 'Platz 3', short: true, dependsOn: 'tbName3', def: '7', max: 3 },
  { id: 'tbPkt3', label: 'Punkte', group: 'Platz 3', short: true, dependsOn: 'tbName3', def: '9:5', max: 6 },
  { id: 'tbZone3', label: 'Auf-/Abstieg', group: 'Platz 3', dependsOn: 'tbName3', def: '', options: TB_ZONEN, emptyLabel: '–' },
  { id: 'tbPl4', hidden: true, def: '4' },
  { id: 'tbName4', label: 'Mannschaft', group: 'Platz 4', optional: true, rebuild: true, def: 'SG Nachbarort', max: 32 },
  { id: 'tbSp4', label: 'Spiele', group: 'Platz 4', short: true, dependsOn: 'tbName4', def: '7', max: 3 },
  { id: 'tbPkt4', label: 'Punkte', group: 'Platz 4', short: true, dependsOn: 'tbName4', def: '8:6', max: 6 },
  { id: 'tbZone4', label: 'Auf-/Abstieg', group: 'Platz 4', dependsOn: 'tbName4', def: '', options: TB_ZONEN, emptyLabel: '–' },
  { id: 'tbPl5', hidden: true, def: '5' },
  { id: 'tbName5', label: 'Mannschaft', group: 'Platz 5', optional: true, rebuild: true, def: 'TSV Altdorf', max: 32 },
  { id: 'tbSp5', label: 'Spiele', group: 'Platz 5', short: true, dependsOn: 'tbName5', def: '7', max: 3 },
  { id: 'tbPkt5', label: 'Punkte', group: 'Platz 5', short: true, dependsOn: 'tbName5', def: '6:8', max: 6 },
  { id: 'tbZone5', label: 'Auf-/Abstieg', group: 'Platz 5', dependsOn: 'tbName5', def: '', options: TB_ZONEN, emptyLabel: '–' },
  { id: 'tbPl6', hidden: true, def: '6' },
  { id: 'tbName6', label: 'Mannschaft', group: 'Platz 6', optional: true, rebuild: true, def: 'TTF Neudorf', max: 32 },
  { id: 'tbSp6', label: 'Spiele', group: 'Platz 6', short: true, dependsOn: 'tbName6', def: '7', max: 3 },
  { id: 'tbPkt6', label: 'Punkte', group: 'Platz 6', short: true, dependsOn: 'tbName6', def: '5:9', max: 6 },
  { id: 'tbZone6', label: 'Auf-/Abstieg', group: 'Platz 6', dependsOn: 'tbName6', def: '', options: TB_ZONEN, emptyLabel: '–' },
  { id: 'tbPl7', hidden: true, def: '7' },
  { id: 'tbName7', label: 'Mannschaft', group: 'Platz 7', optional: true, rebuild: true, def: 'SC Bergheim', max: 32 },
  { id: 'tbSp7', label: 'Spiele', group: 'Platz 7', short: true, dependsOn: 'tbName7', def: '7', max: 3 },
  { id: 'tbPkt7', label: 'Punkte', group: 'Platz 7', short: true, dependsOn: 'tbName7', def: '3:11', max: 6 },
  { id: 'tbZone7', label: 'Auf-/Abstieg', group: 'Platz 7', dependsOn: 'tbName7', def: 'Relegation ↓', options: TB_ZONEN, emptyLabel: '–' },
  { id: 'tbPl8', hidden: true, def: '8' },
  { id: 'tbName8', label: 'Mannschaft', group: 'Platz 8', optional: true, rebuild: true, def: 'TSG Talhausen', max: 32 },
  { id: 'tbSp8', label: 'Spiele', group: 'Platz 8', short: true, dependsOn: 'tbName8', def: '7', max: 3 },
  { id: 'tbPkt8', label: 'Punkte', group: 'Platz 8', short: true, dependsOn: 'tbName8', def: '2:12', max: 6 },
  { id: 'tbZone8', label: 'Auf-/Abstieg', group: 'Platz 8', dependsOn: 'tbName8', def: 'Abstieg', options: TB_ZONEN, emptyLabel: '–' },
  { id: 'tbPl9', hidden: true, def: '9' },
  { id: 'tbName9', label: 'Mannschaft', group: 'Platz 9', optional: true, rebuild: true, def: '', max: 32 },
  { id: 'tbSp9', label: 'Spiele', group: 'Platz 9', short: true, dependsOn: 'tbName9', def: '', max: 3 },
  { id: 'tbPkt9', label: 'Punkte', group: 'Platz 9', short: true, dependsOn: 'tbName9', def: '', max: 6 },
  { id: 'tbZone9', label: 'Auf-/Abstieg', group: 'Platz 9', dependsOn: 'tbName9', def: '', options: TB_ZONEN, emptyLabel: '–' },
  { id: 'tbPl10', hidden: true, def: '10' },
  { id: 'tbName10', label: 'Mannschaft', group: 'Platz 10', optional: true, rebuild: true, def: '', max: 32 },
  { id: 'tbSp10', label: 'Spiele', group: 'Platz 10', short: true, dependsOn: 'tbName10', def: '', max: 3 },
  { id: 'tbPkt10', label: 'Punkte', group: 'Platz 10', short: true, dependsOn: 'tbName10', def: '', max: 6 },
  { id: 'tbZone10', label: 'Auf-/Abstieg', group: 'Platz 10', dependsOn: 'tbName10', def: '', options: TB_ZONEN, emptyLabel: '–' },
  /* Spielerbilanzen: Mannschaft, Zeitraum ('' = laufende Halbrunde) und ob
     die Tabelle mit aufs Blatt kommt. Gewählt wird in Schritt 3 über Knöpfe,
     die Zeilen selbst kommen aus click-TT (bzListe, berechnet). */
  { id: 'bzTeam', hidden: true, def: 'SV Hohentengen' },
  { id: 'bzRunde', hidden: true, def: '' },
  { id: 'bzMitTabelle', hidden: true, def: '' },
  /* Einladung (Vereinsmeisterschaft, Turnier, Feier): eigenes Datum und
     eigene Uhrzeit, damit der Heimspiel-Termin unberührt bleibt. Bis zu
     acht Programmpunkte: die Anzahl wählt man, leere verschwinden im Bild.
     upTo: [Feld, n] = Eingabe nur zeigen, wenn der Wert von Feld >= n. */
  { id: 'evUntertitel', label: 'Jahr / Untertitel', subtitle: 'Erscheint rot unter dem Titel, z. B. „2027“ oder „der Jugend“. Leer lassen geht auch.', optional: true, max: 22, def: String(plusDays(NAECHSTER_SA, 28).getFullYear()) },
  { id: 'evDatum', label: 'Datum', picker: 'date', short: true, def: isoDate(plusDays(NAECHSTER_SA, 28)) },
  { id: 'evUhrzeit', label: 'Beginn', picker: 'time', short: true, def: '13:00' },
  { id: 'evAnmeldung', label: 'Anmeldung', optional: true, max: 40, def: 'im Training oder per WhatsApp',
    subtitle: 'Wie und bis wann man sich anmeldet. Leer lassen, wenn keine Anmeldung nötig ist.' },
  { id: 'evProgAnzahl', label: 'Anzahl Punkte', group: 'Programm', short: true, rebuild: true, def: '4',
    options: ['0', '1', '2', '3', '4', '5', '6', '7', '8'] },
  { id: 'evProg1', label: 'Punkt 1', group: 'Programm', optional: true, upTo: ['evProgAnzahl', 1], max: 40, def: 'Herren-Einzel' },
  { id: 'evProg2', label: 'Punkt 2', group: 'Programm', optional: true, upTo: ['evProgAnzahl', 2], max: 40, def: 'Damen- und Jugend-Einzel' },
  { id: 'evProg3', label: 'Punkt 3', group: 'Programm', optional: true, upTo: ['evProgAnzahl', 3], max: 40, def: 'Doppel – Partner werden zugelost' },
  { id: 'evProg4', label: 'Punkt 4', group: 'Programm', optional: true, upTo: ['evProgAnzahl', 4], max: 40, def: 'Siegerehrung im Anschluss' },
  { id: 'evProg5', label: 'Punkt 5', group: 'Programm', optional: true, upTo: ['evProgAnzahl', 5], max: 40, def: '' },
  { id: 'evProg6', label: 'Punkt 6', group: 'Programm', optional: true, upTo: ['evProgAnzahl', 6], max: 40, def: '' },
  { id: 'evProg7', label: 'Punkt 7', group: 'Programm', optional: true, upTo: ['evProgAnzahl', 7], max: 40, def: '' },
  { id: 'evProg8', label: 'Punkt 8', group: 'Programm', optional: true, upTo: ['evProgAnzahl', 8], max: 40, def: '' },
  /* Weihnachten & Neujahr: Gruß und „So geht's weiter“. Die Zeilen
     füllen sich aus dem Spielplan (erstes Spiel jeder Mannschaft im neuen
     Jahr, siehe wnVorbereiten), leere verschwinden im Bild. */
  { id: 'wnZeile2', label: 'Zweite Zeile', subtitle: 'Erscheint rot unter dem Titel. Leer lassen geht auch.', optional: true, max: 30, def: '& einen guten Rutsch!' },
  { id: 'wnTeam1', label: 'Mannschaft', group: 'Zeile 1', short: true, optional: true, max: 16, def: 'Herren 1' },
  { id: 'wnSpiel1', label: 'Erstes Spiel', group: 'Zeile 1', optional: true, max: 44, def: 'Sa, 23.01. · bei TSV Laupheim' },
  { id: 'wnTeam2', label: 'Mannschaft', group: 'Zeile 2', short: true, optional: true, max: 16, def: 'Herren 3' },
  { id: 'wnSpiel2', label: 'Erstes Spiel', group: 'Zeile 2', optional: true, max: 44, def: 'Sa, 23.01. · bei TSV Meckenbeuren' },
  { id: 'wnTeam3', label: 'Mannschaft', group: 'Zeile 3', short: true, optional: true, max: 16, def: 'Herren 2' },
  { id: 'wnSpiel3', label: 'Erstes Spiel', group: 'Zeile 3', optional: true, max: 44, def: 'Sa, 30.01. · bei TSV Ertingen' },
  { id: 'wnTeam4', label: 'Mannschaft', group: 'Zeile 4', short: true, optional: true, max: 16, def: '' },
  { id: 'wnSpiel4', label: 'Erstes Spiel', group: 'Zeile 4', optional: true, max: 44, def: '' },
  { id: 'wnTeam5', label: 'Mannschaft', group: 'Zeile 5', short: true, optional: true, max: 16, def: '' },
  { id: 'wnSpiel5', label: 'Erstes Spiel', group: 'Zeile 5', optional: true, max: 44, def: '' },
  { id: 'verpflegung', label: 'Hinweis Bewirtung', def: 'Für Essen und Getränke ist gesorgt!', max: 40 },
  { id: 'hashtags', label: 'Hashtags', scope: 'dept', fixed: true,
    defs: {
      tt: '#1948 | #nurderSVH | #tischtennis | #gemeinsamfürdenSVH',
      fb: '#1948 | #nurderSVH | #fussball | #gemeinsamfürdenSVH'
    } },
  /* Einladung: Kalenderblatt aus dem Datum („Sa, 16.01.“ → Samstag · 16 · Januar). */
  { id: 'evKalWochentag', computed: function (v) { var k = evKalender(v.evDatum); return k ? k.wochentag : v.evDatum; } },
  { id: 'evKalTag', computed: function (v) { var k = evKalender(v.evDatum); return k ? k.tag : v.evDatum; } },
  { id: 'evKalMonat', computed: function (v) { var k = evKalender(v.evDatum); return k ? k.monat : v.evDatum; } },
  /* Titel der Einladung: lange Wörter brauchen eine Trennstelle, sonst
     schrumpft die Zeile (data-fit-line). „Vereinsmeisterschaft“ bekommt sie
     automatisch, auch wenn sie von Hand getippt ist. */
  { id: 'evTitelText', computed: function (v) { return String(v.titel || '').replace(/(vereins|stadt|orts|kreis|jugend)(meisterschaft)/gi, '$1\u00ad$2'); } },
  /* Programmzeilen im Bild: nur so viele, wie „Anzahl Punkte“ sagt. */
  { id: 'evZeile1', computed: function (v) { return evZeile(v, 1); } },
  { id: 'evZeile2', computed: function (v) { return evZeile(v, 2); } },
  { id: 'evZeile3', computed: function (v) { return evZeile(v, 3); } },
  { id: 'evZeile4', computed: function (v) { return evZeile(v, 4); } },
  { id: 'evZeile5', computed: function (v) { return evZeile(v, 5); } },
  { id: 'evZeile6', computed: function (v) { return evZeile(v, 6); } },
  { id: 'evZeile7', computed: function (v) { return evZeile(v, 7); } },
  { id: 'evZeile8', computed: function (v) { return evZeile(v, 8); } },
  { id: 'evUhrzeitText', computed: function (v) { return v.evUhrzeit ? v.evUhrzeit + ' Uhr' : ''; } },
  { id: 'termin', computed: function (v) { return v.datum + ' · ' + v.uhrzeit + ' Uhr'; } },
  /* Kopfzeile der Tabelle: „Ende Hinrunde · So, 06.12.“ – die Runde ergibt
     sich aus den Spielen (tbHalbrunde), solange sie läuft nur „Stand …“. */
  { id: 'tbKopf', computed: function (v) {
      var h = tbHalbrundeAusWerten(v);
      return (h && h.fertig ? 'Ende ' + h.runde + ' · ' : 'Stand ') + v.tbStand;
    } },
  /* Fazit unten in der Tabelle: eigener Text oder der automatische. */
  { id: 'tbFazitText', computed: function (v) { return String(v.tbFazit || '').trim() || tbFazitAuto(v); } },
  /* Spielerbilanzen (Blatt): Zeilen als JSON für data-liste, dazu Kopf,
     Titel, Liga und Summe. */
  { id: 'bzListe', computed: function (v) { return JSON.stringify(bzModellAusWerten(v)); } },
  { id: 'bzKopf', computed: function (v) { return bzKopfText(v); } },
  { id: 'bzTitel', computed: function (v) { return tbKurz(v.bzTeam); } },
  { id: 'bzLiga', computed: function (v) { return bzModellAusWerten(v).liga; } },
  { id: 'bzSumme', computed: function (v) { return bzSummeText(v); } },
  { id: 'bzHatDoppel', computed: function (v) { return bzModellAusWerten(v).doppel.length ? '1' : ''; } },
  { id: 'bzLeerText', computed: function (v) { return bzLeerText(v); } },
  { id: 'bzMitTabelleAn', computed: function (v) { return bzMitTabelle(v); } },
  { id: 'paarung', computed: function (v) { return v.heim + ' – ' + v.gegner; } },
  /* Kürzel für den Ersatz-Wappenkreis: Vereinstyp UND Ortsname, damit zwei
     Vereine nie dasselbe Monogramm bekommen. Kurzwörter mit mehreren
     Großbuchstaben gelten als Abkürzung (SV, TTC, VfL → VFL), alle übrigen
     Wörter steuern ihren Anfangsbuchstaben bei. Maximal vier Zeichen. */
  { id: 'gegnerKuerzel', computed: function (v) {
      var raw = String(v.gegner || '').trim();
      if (!raw) return '?';
      var out = '';
      raw.split(/[\s.\-–/]+/).filter(Boolean).forEach(function (w) {
        var caps = w.replace(/[^A-ZÄÖÜ]/g, '');
        if (caps.length >= 2) out += (w.length <= 4 ? w.toUpperCase() : caps);
        else out += w.charAt(0).toUpperCase();
      });
      return out.slice(0, 4) || '?';
    } }
];

var OUTCOME_COLORS = { 'Sieg': '#2f9e44', 'Niederlage': '#2d2d2d', 'Unentschieden': '#E8A33D' };
var VEREIN = 'SV Hohentengen';
var STORE = 'svh-media-generator-v1';
var FRAME_W = 346, FRAME_H = 615;
var BLANK = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDgwIiBoZWlnaHQ9IjEyMDAiPjxyZWN0IHdpZHRoPSIxMDgwIiBoZWlnaHQ9IjEyMDAiIGZpbGw9IiMyNjI1MmMiLz48dGV4dCB4PSI1NDAiIHk9IjYxNSIgZm9udC1mYW1pbHk9IkhlbHZldGljYSxBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ0IiBmaWxsPSIjN2M3YTg1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5Gb3RvIHdhZWhsZW48L3RleHQ+PC9zdmc+';

/* Transparent: Logo-Plätze zeigen im Leerzustand den Ersatzkreis, der im
   Layout hinter dem Bild liegt — kein grauer Kasten darüber. */
var BLANK_LOGO = 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"></svg>');

/* Bildplätze: ein Layout kann mehrere haben (data-photo="haupt" usw.).
   "1" ist der alte Einzelplatz und zählt als Hauptfoto. */
var SLOTS = {
  haupt:  { label: 'Hauptfoto', kind: 'foto' },
  zweit:  { label: 'Zweites Foto', kind: 'foto' },
  gegner: { label: 'Gegner-Logo', kind: 'logo' }
};
function slotId(img) {
  var v = img.getAttribute('data-photo');
  return (!v || v === '1') ? 'haupt' : v;
}
function slotMeta(id) { return SLOTS[id] || { label: 'Bild', kind: 'foto' }; }
function pkey(occ, slot) { return occ + '::' + slot; }
function slotsIn(node) {
  var seen = {}, out = [];
  Array.prototype.forEach.call(node.querySelectorAll('[data-photo]'), function (img) {
    var s = slotId(img);
    if (!seen[s]) { seen[s] = 1; out.push(s); }
  });
  return out;
}

var designs = [], gallery = [], logos = [], nodes = {};
var FONTS_READY = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

/* ---------- Schriften für den Export (einmal aufbereiten) ---------- */
var STORY_FONTS = [
  { family: 'Archivo Black', weight: '400', file: 'fonts/ArchivoBlack-Regular.ttf' },
  { family: 'Barlow Condensed', weight: '500', file: 'fonts/BarlowCondensed-Medium.ttf' },
  { family: 'Barlow Condensed', weight: '600 700', file: 'fonts/BarlowCondensed-Bold.ttf' }
];
var fontEmbedCSS = null;
function buildFontCSS() {
  if (fontEmbedCSS) return fontEmbedCSS;
  fontEmbedCSS = Promise.all(STORY_FONTS.map(function (f) {
    return inlineImage(f.file).then(function (data) {
      if (data.indexOf('data:') !== 0) return '';
      return "@font-face{font-family:'" + f.family + "';font-style:normal;font-weight:" + f.weight +
        ";src:url(" + data + ") format('truetype')}";
    });
  })).then(function (parts) { return parts.join('\n'); });
  return fontEmbedCSS;
}

/* ---------- Bilder ---------- */
var IMG_CACHE = {};
var IMG_CACHE_READY = {};
/* Fotos im Bild brauchen bei 2×-Export ~2200 px, mit Zoom mehr. */
var PHOTO_MAX = 2600;

function inlineImage(url) {
  if (!url || url.indexOf('data:') === 0) return Promise.resolve(url);
  if (IMG_CACHE[url]) return IMG_CACHE[url];
  IMG_CACHE[url] = fetch(url, { cache: 'force-cache' })
    .then(function (r) { if (!r.ok) throw new Error(url + ' → ' + r.status); return r.blob(); })
    .then(function (b) {
      return new Promise(function (res, rej) {
        var fr = new FileReader();
        fr.onload = function () { res(fr.result); };
        fr.onerror = rej;
        fr.readAsDataURL(b);
      });
    })
    .catch(function (e) { console.warn(e); return url; });
  return IMG_CACHE[url];
}

/* Fotos auf Maß bringen – hält den Export schnell, egal wie groß das Handyfoto war.
   Transparenz bleibt erhalten: Vereinswappen sind PNG mit Alphakanal, ein
   JPEG daraus hätte einen schwarzen Kasten um das Logo. */
function alphaSource(dataUrl) {
  return /^data:image\/(png|svg\+xml|webp|gif)/i.test(dataUrl || '');
}
function normalizePhoto(dataUrl) {
  return new Promise(function (res) {
    var img = new Image();
    var keepAlpha = alphaSource(dataUrl);
    img.onload = function () {
      var long = Math.max(img.width, img.height);
      if (long <= PHOTO_MAX && (keepAlpha || dataUrl.indexOf('data:image/jpeg') === 0)) return res(dataUrl);
      var scale = Math.min(1, PHOTO_MAX / long);
      var c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      try {
        res(keepAlpha ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.92));
      } catch (e) { res(dataUrl); }
    };
    img.onerror = function () { res(dataUrl); };
    img.src = dataUrl;
  });
}

/* Handyfotos haben oft 12–48 Megapixel. In voller Größe muss der Browser
   bei jeder Verschiebung ein riesiges Bild neu skalieren – das ruckelt.
   Darum wird beim Hochladen auf die längste Kante `max` verkleinert
   (2600 px reichen für A4 auch mit Zoom). Drehung aus den Kameradaten
   wird dabei übernommen; PNG bleibt PNG (Transparenz für Logos). */
function shrinkPhoto(file, max) {
  return new Promise(function (resolve) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var w = img.naturalWidth, h = img.naturalHeight;
      var k = Math.min(1, max / Math.max(w, h));
      var keep = k === 1 && file.size < 1.5e6;
      var c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      var x = c.getContext('2d');
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      if (keep) {
        var fr = new FileReader();
        fr.onload = function () { resolve(fr.result); };
        fr.readAsDataURL(file);
        return;
      }
      var png = /png|gif|webp/i.test(file.type);
      resolve(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.92));
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.readAsDataURL(file);
    };
    img.src = url;
  });
}

function usePhoto(ref) {
  if (!ref) return Promise.resolve();
  if (IMG_CACHE_READY[ref]) return Promise.resolve();
  if (ref.indexOf('enc:') === 0) {
    var it = packItem(ref.slice(4));
    if (!it || !packKey) return Promise.resolve();
    return fetch(it.file, { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error(it.file + ' → ' + r.status); return r.json(); })
      .then(function (j) { return decryptB64(packKey, j.iv, j.data); })
      .then(function (plain) { return normalizePhoto('data:' + (it.mime || 'image/jpeg') + ';base64,' + bufToB64(plain)); })
      .then(function (data) { IMG_CACHE_READY[ref] = data; })
      .catch(function (e) { console.warn(e); });
  }
  if (ref.indexOf('data:') === 0) {
    return normalizePhoto(ref).then(function (data) { IMG_CACHE_READY[ref] = data; });
  }
  return inlineImage(ref).then(normalizePhoto).then(function (data) { IMG_CACHE_READY[ref] = data; });
}

/* ---------- Verschlüsseltes Fotopaket ---------- */
var PW_STORE = 'svh-story-pw';
var pack = null, packKey = null, encThumbs = {};

function b64ToBuf(b64) {
  var bin = atob(b64), arr = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}
function bufToB64(buf) {
  var arr = new Uint8Array(buf), out = '', chunk = 0x8000;
  for (var i = 0; i < arr.length; i += chunk) out += String.fromCharCode.apply(null, arr.subarray(i, i + chunk));
  return btoa(out);
}
function deriveKey(pw) {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey'])
    .then(function (base) {
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: b64ToBuf(pack.kdf.salt), iterations: pack.kdf.iterations, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    });
}
function decryptB64(key, iv, dataB64) {
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBuf(iv) }, key, b64ToBuf(dataB64));
}
function unlockPack(pw) {
  if (!pack) return Promise.reject(new Error('kein Fotopaket'));
  return deriveKey(pw).then(function (key) {
    return decryptB64(key, pack.check.iv, pack.check.data).then(function (buf) {
      if (new TextDecoder().decode(buf) !== 'svh-ok') throw new Error('falsches Passwort');
      packKey = key;
      try { localStorage.setItem(PW_STORE, pw); } catch (e) {}
      return Promise.all((pack.items || []).map(function (it) {
        return decryptB64(key, it.thumb.iv, it.thumb.data).then(function (t) {
          encThumbs[it.id] = 'data:' + (it.mime || 'image/jpeg') + ';base64,' + bufToB64(t);
        });
      }));
    });
  });
}
function packItem(id) {
  var list = (pack && pack.items) || [];
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}
function galleryEntries() {
  var out = gallery.map(function (p) { return { ref: p.file, name: p.name || p.file, thumb: p.file }; });
  if (packKey) {
    (pack.items || []).forEach(function (it) {
      out.push({ ref: 'enc:' + it.id, name: it.name || it.id, thumb: encThumbs[it.id] });
    });
  }
  return out;
}

/* Gegner-Logos liegen offen in logos/ — fremde Vereinswappen sind nicht
   privat, ein Passwort wäre nur Reibung. Neues Logo: Datei ablegen und eine
   Zeile in logos/manifest.json ergänzen. */
function logoEntries() {
  return logos.map(function (l) { return { ref: l.file, name: l.name || l.file, thumb: l.file }; });
}

/* ---------- Zustand ---------- */
var state = { step: 1, seasonSeen: null, showArchive: false, dept: null, occasion: null, format: null, design: null, values: {}, occValues: {}, deptValues: {}, photos: {}, photoNames: {}, crops: {} };

try {
  var saved = JSON.parse(localStorage.getItem(STORE) || '{}');
  if (saved.values) state.values = saved.values;
  if (saved.occValues) state.occValues = saved.occValues;
  if (saved.deptValues) state.deptValues = saved.deptValues;
  if (saved.photos) state.photos = saved.photos;
  if (saved.photoNames) state.photoNames = saved.photoNames;
  if (saved.crops) state.crops = saved.crops;
  state.seasonSeen = saved.seasonSeen || null;
  /* Früher gab es einen Bildplatz pro Anlass (Schlüssel = Anlass).
     Jetzt sind es benannte Plätze — alte Auswahl wandert aufs Hauptfoto. */
  [state.photos, state.photoNames, state.crops].forEach(function (map) {
    Object.keys(map).forEach(function (k) {
      if (k.indexOf('::') < 0) { map[pkey(k, 'haupt')] = map[k]; delete map[k]; }
    });
  });
  state.occasion = saved.occasion || null;
  state.format = saved.format || null;
  state.design = saved.design || null;
  state.dept = saved.dept || (state.occasion ? deptOf(state.occasion) : null);
} catch (e) {}
/* Gespeicherte Auswahl aus einer deaktivierten Abteilung nicht wiederherstellen */
if (state.dept && !deptEnabled(state.dept)) {
  state.dept = null; state.occasion = null; state.format = null; state.design = null;
}

function persist() {
  try {
    var photos = {};
    Object.keys(state.photos).forEach(function (k) {
      if (String(state.photos[k]).indexOf('data:') !== 0) photos[k] = state.photos[k];
    });
    localStorage.setItem(STORE, JSON.stringify({
      values: state.values, occValues: state.occValues, deptValues: state.deptValues,
      dept: state.dept, occasion: state.occasion, format: state.format, design: state.design,
      photos: photos, photoNames: state.photoNames, crops: state.crops,
      seasonSeen: state.seasonSeen
    }));
  } catch (e) {}
}

/* ---------- Verlauf: zuletzt benutzte Gegner, Hallen, Ligen ----------
   Gemerkt wird erst beim Export (was im Bild stand, nicht jeder Tippstand),
   pro Abteilung, höchstens VERLAUF_MAX Einträge, neueste zuerst. Beim
   Tippen schlägt das Gerät sie dann über eine datalist vor. */
var VERLAUF_STORE = 'svh-media-generator-verlauf';
var VERLAUF_MAX = 40;
var verlauf = {};
try { verlauf = JSON.parse(localStorage.getItem(VERLAUF_STORE) || '{}') || {}; } catch (e) { verlauf = {}; }
function verlaufArt(f) {
  if (f.id === 'gegner' || /^(wv|we)Gegner\d$/.test(f.id)) return 'gegner';
  if (f.id === 'halle' || f.id === 'liga' || f.id === 'sportplatz') return f.id;
  return null;
}
function verlaufListe(art, occ) {
  return verlauf[deptOf(occ) + ':' + art] || [];
}
function merkeVerlauf(occ) {
  var dept = deptOf(occ), geaendert = false;
  FIELDS.forEach(function (f) {
    var art = verlaufArt(f);
    if (!art || f.computed) return;
    if (f.dependsOn) {
      var dep = fieldById(f.dependsOn);
      if (dep && !String(valueOf(dep, occ) || '').trim()) return;
    }
    var val = String(valueOf(f, occ) || '').trim();
    var std = f.defs ? (f.defs[dept] || '') : (f.def || '');
    /* Beispielwerte (TTC Musterstadt …) nicht in den Verlauf. */
    if (!val || val === std) return;
    var k = dept + ':' + art;
    var liste = (verlauf[k] || []).filter(function (x) { return x.toLowerCase() !== val.toLowerCase(); });
    liste.unshift(val);
    verlauf[k] = liste.slice(0, VERLAUF_MAX);
    geaendert = true;
  });
  if (!geaendert) return;
  try { localStorage.setItem(VERLAUF_STORE, JSON.stringify(verlauf)); } catch (e) {}
}

function valueOf(f, occ) {
  /* Feste Werte: gespeicherte Eingaben aus früheren Versionen ignorieren. */
  if (f.fixed) return f.defs ? (f.defs[deptOf(occ)] || '') : (f.def || '');
  if (f.scope === 'occasion') {
    var bag = state.occValues[occ] || {};
    return bag[f.id] != null ? bag[f.id] : ((f.defs && f.defs[occ]) || '');
  }
  if (f.scope === 'dept') {
    var dept = deptOf(occ);
    var dbag = state.deptValues[dept] || {};
    return dbag[f.id] != null ? dbag[f.id] : ((f.defs && f.defs[dept]) || '');
  }
  return state.values[f.id] != null ? state.values[f.id] : f.def;
}
function setValue(f, occ, val) {
  if (f.scope === 'occasion') {
    if (!state.occValues[occ]) state.occValues[occ] = {};
    state.occValues[occ][f.id] = val;
  } else if (f.scope === 'dept') {
    var dept = deptOf(occ);
    if (!state.deptValues[dept]) state.deptValues[dept] = {};
    state.deptValues[dept][f.id] = val;
  } else {
    state.values[f.id] = val;
  }
  persistSoon();
}
function fieldById(id) {
  for (var i = 0; i < FIELDS.length; i++) if (FIELDS[i].id === id) return FIELDS[i];
  return null;
}
function optionsOf(f, occ) {
  if (f.optionsByDept) return f.optionsByDept[deptOf(occ)] || [];
  return f.options || null;
}
function resolved(occ) {
  var v = { verein: VEREIN };
  FIELDS.forEach(function (f) { if (!f.computed) v[f.id] = f.picker ? fmtPicker(f, valueOf(f, occ)) : valueOf(f, occ); });
  FIELDS.forEach(function (f) { if (f.computed) v[f.id] = f.computed(v); });
  return v;
}

/* ---------- Abdeckung ---------- */
function key(d, occ, fmt) { return d + '|' + occ + '|' + fmt; }
function has(d, occ, fmt) { return !!nodes[key(d, occ, fmt)]; }
function formatsFor(occ) {
  return FORMATS.filter(function (f) {
    return designs.some(function (d) { return has(d.id, occ, f.id); });
  });
}
function designsFor(occ, fmt) {
  return designs.filter(function (d) { return has(d.id, occ, fmt); });
}
function formatsForDesign(occ, d) {
  return FORMATS.filter(function (f) { return has(d, occ, f.id); });
}

/* ---------- Zeichnen ---------- */
/* Torschützen: bis zu zehn Tore. Gleicher Name = eine Zeile mit allen
   Minuten dahinter, und ab sieben Zeilen läuft die Liste zweispaltig mit
   kleinerer Schrift — sonst passt ein 7:3 nicht mehr in die Kachel.
   Ein „G" vor der Zeile (oder „(G)" dahinter) markiert ein Gegentor. */
function goalGroups(v) {
  var list = [];
  for (var i = 1; i <= 10; i++) {
    var raw = v['tor' + i];
    if (raw == null) continue;
    raw = String(raw).trim();
    if (!raw) continue;
    var own = true, m;
    if ((m = raw.match(/^g\s*[:.\-\u00b7]?\s+(.+)$/i))) { own = false; raw = m[1].trim(); }
    if ((m = raw.match(/^(.*?)\(\s*g\s*\)$/i))) { own = false; raw = m[1].trim(); }
    var min = '', name = raw;
    if ((m = raw.match(/^(\d{1,3})\s*['\u2019\u00b4`\u00b7.+-]*\s*(.+)$/)) ) { min = m[1]; name = m[2].trim(); }
    list.push({ min: min, sort: min === '' ? 999 : parseInt(min, 10), name: name, own: own });
  }
  list.sort(function (a, b) { return a.sort - b.sort; });
  var groups = [], seen = {};
  list.forEach(function (g) {
    var key = (g.own ? 'h\u00b7' : 'a\u00b7') + g.name.toLowerCase();
    if (seen[key]) { seen[key].mins.push(g.min); return; }
    seen[key] = { name: g.name, own: g.own, mins: [g.min] };
    groups.push(seen[key]);
  });
  return groups;
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function layoutGoals(node, v) {
  var boxes = node.querySelectorAll('[data-goals]');
  if (!boxes.length) return;
  var groups = goalGroups(v);
  var n = groups.length, two = n > 6;
  var f = two ? 0.76 : (n > 4 ? 0.89 : 1);
  Array.prototype.forEach.call(boxes, function (box) {
    var nameSize = Math.round((+box.getAttribute('data-goal-name') || 38) * f);
    var minSize = Math.round((+box.getAttribute('data-goal-min') || 33) * f);
    var gap = +box.getAttribute('data-goal-gap') || 13;
    box.style.gridTemplateColumns = two ? 'minmax(0,1fr) minmax(0,1fr)' : 'minmax(0,1fr)';
    box.style.gap = Math.round(gap * (two ? 0.85 : 1)) + 'px ' + (two ? Math.round(gap * 2) + 'px' : '0px');
    Array.prototype.forEach.call(box.querySelectorAll('[data-goal-row]'), function (row, i) {
      var g = groups[i];
      if (!g) { row.style.display = 'none'; return; }
      row.style.display = 'flex';
      row.style.columnGap = Math.round(nameSize * 0.42) + 'px';
      var outer = row.firstElementChild;
      var inner = row.querySelector('[data-field]');
      if (!outer || !inner) return;
      outer.style.fontSize = nameSize + 'px';
      outer.style.color = g.own ? '#F5F2EE' : 'rgba(245,242,238,0.62)';
      var mins = g.mins.filter(function (m) { return m !== ''; }).map(function (m) {
        return '<span style="font-family:\'Archivo Black\',sans-serif; font-size:' + minSize +
          'px; line-height:1.15; color:' + (g.own ? '#E03131' : 'rgba(245,242,238,0.5)') + ';">' + m + '&#39;</span>';
      }).join('');
      inner.innerHTML = escHtml(g.name) +
        (mins ? '<span style="display:inline-flex; align-items:baseline; gap:' + Math.round(minSize * 0.33) +
          'px; margin-left:' + Math.round(nameSize * 0.42) + 'px;">' + mins + '</span>' : '');
    });
  });
}

/* Wochenvorschau: ab fünf Spielen werden die Zeilen kompakter gesetzt.
   Reicht das nicht (lange Namen, zweizeilige Mannschaften), wird nachgemessen
   und schrittweise weiter verkleinert, bis Zusatztext und Fußband frei sind. */
function layoutWeek(node, v) {
  var rows = node.querySelectorAll('[data-hide-empty^="wvTeam"], [data-hide-empty^="weTeam"], [data-hide-empty^="tbName"]');
  if (!rows.length) return;
  /* Die Tabelle ist auf zehn Zeilen ausgelegt: dort wird erst verkleinert,
     wenn es nachgemessen nicht passt. */
  var tabelle = rows[0].getAttribute('data-hide-empty').indexOf('tbName') === 0;
  var n = 0;
  Array.prototype.forEach.call(rows, function (r) {
    if (String(v[r.getAttribute('data-hide-empty')] || '').trim()) n++;
  });
  /* data-min-fs: kleine Schrift (Gegner, Termin, Ausgang) wird nie kleiner
     als lesbar; data-fs-pow="2": große Schrift (Spielstand) gibt zuerst nach. */
  var minK = 1;
  function apply(f) {
    Array.prototype.forEach.call(rows, function (r) {
      Array.prototype.forEach.call(r.querySelectorAll('*'), function (el) {
        if (el.style.fontSize) {
          if (!el.getAttribute('data-base-fs')) el.setAttribute('data-base-fs', String(parseFloat(el.style.fontSize)));
          var pw = parseFloat(el.getAttribute('data-fs-pow')) || 1;
          var mn = (parseFloat(el.getAttribute('data-min-fs')) || 0) * minK;
          el.style.fontSize = Math.max(mn, parseFloat(el.getAttribute('data-base-fs')) * Math.pow(f, pw)).toFixed(1) + 'px';
        }
        if (el.style.paddingTop && el.style.display === 'grid') {
          if (!el.getAttribute('data-base-pad')) el.setAttribute('data-base-pad', String(parseFloat(el.style.paddingTop)));
          var p = (parseFloat(el.getAttribute('data-base-pad')) * f).toFixed(1) + 'px';
          el.style.paddingTop = p; el.style.paddingBottom = p;
        }
      });
    });
  }
  var f = tabelle ? 1 : (n <= 4 ? 1 : (n === 5 ? 0.86 : 0.74));
  apply(f);
  var box = node.querySelector('[data-wv-box]');
  if (box && box.isConnected && box.clientHeight) {
    var guard = 0;
    while (box.scrollHeight > box.clientHeight + 1 && f > 0.5 && guard++ < 12) { f -= 0.04; apply(f); }
    /* Reicht es immer noch nicht: Zusatztext weglassen, zuletzt die
       Mindestgrößen leicht lockern. */
    var extra = node.querySelector('[data-field="zusatz"]');
    extra = extra && extra.parentElement;
    if (extra) extra.style.display = '';
    if (box.scrollHeight > box.clientHeight + 1 && extra) extra.style.display = 'none';
    if (box.scrollHeight > box.clientHeight + 1) { minK = 0.85; apply(f); }
  }
  fitLines(node);
}

/* data-fit-line: einzeilige Texte (lange Vereinsnamen in der Tabelle)
   schrumpfen, bis sie in ihre Spalte passen, höchstens bis data-min-fs.
   Was dann noch übersteht, kürzt die Zelle mit „…“. */
function fitLines(node) {
  Array.prototype.forEach.call(node.querySelectorAll('[data-fit-line]'), function (el) {
    if (!el.isConnected || !el.clientWidth || el.offsetParent === null) return;
    var fs = parseFloat(el.style.fontSize) || parseFloat(getComputedStyle(el).fontSize);
    var mn = parseFloat(el.getAttribute('data-min-fs')) || fs * 0.7;
    var guard = 0;
    while (el.scrollWidth > el.clientWidth + 1 && fs > mn && guard++ < 40) {
      fs = Math.max(mn, fs - 1);
      el.style.fontSize = fs + 'px';
    }
  });
}

function paintNode(node, occ) {
  var v = resolved(occ);
  Array.prototype.forEach.call(node.querySelectorAll('[data-field]'), function (el) {
    var id = el.getAttribute('data-field');
    var f = fieldById(id);
    /* Optionale Felder dürfen leer sein (z. B. das vierte Tor) — dann wird
       der Platzhalter aus dem Layout entfernt, nicht stehen gelassen. */
    if (f && f.optional) el.textContent = v[id] || '';
    else if (v[id] != null && v[id] !== '') el.textContent = v[id];
  });
  /* Ganze Zeilen ausblenden, wenn ihr Feld leer ist. */
  Array.prototype.forEach.call(node.querySelectorAll('[data-hide-empty]'), function (el) {
    var id = el.getAttribute('data-hide-empty');
    /* Das im Layout gesetzte display (flex, grid …) merken und beim
       Wiedereinblenden zurückgeben — sonst fällt die Zeile auf block. */
    if (!el.hasAttribute('data-display')) el.setAttribute('data-display', el.style.display === 'none' ? '' : el.style.display);
    el.style.display = (v[id] != null && String(v[id]).trim() !== '') ? el.getAttribute('data-display') : 'none';
  });
  /* data-mark-if="feld=wert": passt der Wert, bekommt das Element die
     Fläche data-mark-bg und seine Texte mit data-mark-color deren Farbe
     (Tabelle: eigene Mannschaft). Sonst gilt wieder das Layout. */
  Array.prototype.forEach.call(node.querySelectorAll('[data-mark-if]'), function (el) {
    var cond = el.getAttribute('data-mark-if').split('=');
    var on = String(v[cond[0]] || '') === cond[1];
    if (!el.hasAttribute('data-base-bg')) el.setAttribute('data-base-bg', el.style.background || '');
    el.style.background = on ? el.getAttribute('data-mark-bg') : el.getAttribute('data-base-bg');
    Array.prototype.forEach.call(el.querySelectorAll('[data-mark-color]'), function (t) {
      if (!t.hasAttribute('data-base-color')) t.setAttribute('data-base-color', t.style.color || '');
      t.style.color = on ? t.getAttribute('data-mark-color') : t.getAttribute('data-base-color');
    });
  });
  /* Tabelle: Farbstreifen je Zone, Legende nur mit den Zonen, die vorkommen. */
  var zonen = {};
  Array.prototype.forEach.call(node.querySelectorAll('[data-zone]'), function (el) {
    var art = tbZoneArt(v[el.getAttribute('data-zone')]);
    var name = el.getAttribute('data-zone').replace('Zone', 'Name');
    if (art && String(v[name] || '').trim()) zonen[art] = true;
    el.style.background = TB_ZONE_FARBEN[art] || 'transparent';
  });
  Array.prototype.forEach.call(node.querySelectorAll('[data-zone-key]'), function (el) {
    var k = el.getAttribute('data-zone-key');
    el.style.display = zonen[k] ? 'flex' : 'none';
    var sw = el.firstElementChild;
    if (sw) sw.style.background = TB_ZONE_FARBEN[k];
  });
  Array.prototype.forEach.call(node.querySelectorAll('[data-zone-legend]'), function (el) {
    el.style.display = Object.keys(zonen).length ? 'flex' : 'none';
  });
  layoutListen(node, v);
  layoutGoals(node, v);
  layoutWeek(node, v);
  layoutSchrumpf(node);
  /* Ergebnisse der Woche: Ausgang aus den Punkten. */
  Array.prototype.forEach.call(node.querySelectorAll('[data-we-outcome]'), function (el) {
    var n = el.getAttribute('data-we-outcome');
    var h = parseInt(v['weHeim' + n], 10), g = parseInt(v['weGast' + n], 10);
    var score = node.querySelector('[data-we-score="' + n + '"]');
    var known = !isNaN(h) && !isNaN(g);
    if (score) score.style.visibility = (isNaN(h) && isNaN(g)) ? 'hidden' : 'visible';
    el.style.visibility = known ? 'visible' : 'hidden';
    if (!known) return;
    var k = h > g ? 'Sieg' : (h < g ? 'Niederlage' : 'Unentschieden');
    el.style.background = OUTCOME_COLORS[k];
    el.style.color = k === 'Unentschieden' ? '#151515' : '#fff';
    el.firstChild.textContent = k === 'Unentschieden' ? 'Remis' : k;
  });
  /* Heim = rote Fläche, Auswärts = nur Rahmen. */
  Array.prototype.forEach.call(node.querySelectorAll('[data-ort]'), function (el) {
    var away = /ausw/i.test(String(v[el.getAttribute('data-ort')] || ''));
    el.style.background = away ? 'transparent' : '#E03131';
    el.style.borderColor = away ? (el.getAttribute('data-line') || '#909090') : '#E03131';
    el.style.color = away ? (el.getAttribute('data-ink') || '#F5F2EE') : '#fff';
  });
  var color = OUTCOME_COLORS[v.ausgang] || '#2d2d2d';
  Array.prototype.forEach.call(node.querySelectorAll('[data-outcome-bg]'), function (el) { el.style.background = color; });
  Array.prototype.forEach.call(node.querySelectorAll('[data-photo]'), function (img) {
    var slot = slotId(img), pk = pkey(occ, slot);
    var empty = slotMeta(slot).kind === 'logo' ? BLANK_LOGO : BLANK;
    var ref = state.photos[pk];
    var shown = ref ? (IMG_CACHE_READY[ref] || empty) : empty;
    if (img.getAttribute('src') !== shown) img.src = shown;
    if (slotMeta(slot).kind === 'logo') {
      /* Logos werden nicht zugeschnitten: ganz zeigen, nichts ziehen. */
      img.style.objectFit = 'contain';
      img.style.transform = 'none';
      img.style.pointerEvents = 'none';
      return;
    }
    bindCropDrag(img, pk);
    applyCrop(img, pk);
  });
  /* Kürzel im Wappenkreis mitskalieren: die Layouts sind auf drei Zeichen
     gesetzt, vier müssen ebenso hineinpassen. */
  Array.prototype.forEach.call(node.querySelectorAll('[data-field="gegnerKuerzel"]'), function (el) {
    var host = el.parentElement;
    if (!host) return;
    if (!host.getAttribute('data-fs-base')) {
      host.setAttribute('data-fs-base', String(parseFloat(getComputedStyle(host).fontSize) || 0));
    }
    var base = parseFloat(host.getAttribute('data-fs-base'));
    var len = (el.textContent || '').length;
    if (base) host.style.fontSize = Math.round(base * Math.min(1, 3 / Math.max(1, len))) + 'px';
  });

  /* Ersatzwappen nur zeigen, solange kein Gegner-Logo gewählt ist.
     Über visibility statt display, damit das im Layout gesetzte
     display (flex, grid, …) unangetastet bleibt. */
  /* Foto optional (Saison-Design): ohne gewähltes Foto verschwindet der
     Bildkasten samt Verlauf, der Text bekommt die Fläche. */
  if (node.hasAttribute('data-photo-optional')) {
    var withPhoto = slotsIn(node).some(function (s) { return slotMeta(s).kind === 'foto' && !!state.photos[pkey(occ, s)]; });
    Array.prototype.forEach.call(node.querySelectorAll('[data-photo-box]'), function (el) {
      el.style.display = withPhoto ? '' : 'none';
    });
    Array.prototype.forEach.call(node.querySelectorAll('[data-bottom-photo]'), function (el) {
      el.style.bottom = (withPhoto ? el.getAttribute('data-bottom-photo') : el.getAttribute('data-bottom-nophoto')) + 'px';
    });
  }
  Array.prototype.forEach.call(node.querySelectorAll('[data-logo-fallback]'), function (el) {
    var has = !!state.photos[pkey(occ, el.getAttribute('data-logo-fallback') || 'gegner')];
    el.style.visibility = has ? 'hidden' : 'visible';
  });
  applyDecor(node);
}

/* ---------- Tischtennis-Objekt im Hintergrund ----------
   Schläger-Silhouette: Game Icons (CC BY 3.0, Delapouite) — Namensnennung
   steht in README.md und github.md.
   Der Platz wird pro Layout gemessen: belegt ist alles, was gemalt wird oder
   Text trägt. Passt in kein freies Band ein Objekt, bleibt die Fläche leer. */
var GAME_BAT = 'M323.438 21.28c-1.136-.002-2.276.004-3.407.032-5.167.13-10.286.566-15.342 1.313-40.45 5.973-78.013 31.68-108.5 65.5-30.488 33.82-53.72 75.57-65.688 111.563-5.985 17.996-9.117 34.56-9.22 47.593-.1 13.034 2.973 21.942 7.282 26.25L238.438 383.44c4.31 4.31 13.25 7.383 26.282 7.28 11.386-.088 25.464-2.49 40.842-7.093 1.27-18.692 9.452-36.646 22.875-49.906 14.647-14.47 34.892-22.75 55.563-22.75 12.415 0 24.67 3.01 35.656 8.53 1.406-1.22 2.808-2.443 4.188-3.688 33.82-30.487 59.558-68.05 65.53-108.5 5.974-40.45-6.884-84.572-53.5-131.187C396.362 36.61 358.65 21.37 323.438 21.28zM135.375 305.814c.336 28.81-13.204 52.198-32.063 71.75-23.56 24.425-54.908 45.003-80.78 69.843 5.21 17.185 8.287 25.638 12.374 29.78 4.09 4.146 12.346 7.215 29.594 12.283 24.656-25.833 44.44-57.94 68.5-82 12.625-12.627 26.7-23.098 43.594-28.408 8.804-2.766 18.313-3.977 28.5-3.53l-69.72-69.72zM384 328.969c-15.79 0-31.774 6.565-42.906 17.56-11.132 10.998-17.724 26.717-17.72 42.22.006 15.497 6.59 31.23 17.72 42.22 11.13 10.988 27.12 17.53 42.906 17.53 15.785 0 31.775-6.542 42.906-17.53 11.13-10.99 17.714-26.723 17.72-42.22.004-15.503-6.588-31.222-17.72-42.22-11.132-10.995-27.115-17.56-42.906-17.56z';

function batUrl(color) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="' +
    color + '" d="' + GAME_BAT + '"/></svg>');
}

/* Füllt ein Foto die ganze Fläche? Dann kein Dekor — zwei Bilder würden um
   dieselbe Fläche konkurrieren. */
function photoFills(node, w, h) {
  var fills = false;
  Array.prototype.forEach.call(node.querySelectorAll('[data-photo]'), function (img) {
    var box = img.parentElement || img;
    if (box.offsetWidth * box.offsetHeight > w * h * 0.75) fills = true;
  });
  return fills;
}

function decorBands(node, w, h, x0, x1) {
  var br = node.getBoundingClientRect();
  if (!br.height) return [];
  var sc = br.height / h;
  var occ = [];
  function add(el, pad) {
    if (!el) return;
    var r = el.getBoundingClientRect();
    if (r.height < 1) return;
    /* Nur was in die betrachtete Spalte hineinreicht, blockiert sie. */
    var left = (r.left - br.left) / sc, right = (r.right - br.left) / sc;
    if (right <= x0 || left >= x1) return;
    occ.push({ top: (r.top - br.top) / sc - pad, bottom: (r.bottom - br.top) / sc + pad });
  }
  Array.prototype.forEach.call(node.querySelectorAll('[data-photo]'), function (im) {
    add(im.parentElement || im, 10);
  });
  add(node.querySelector('[data-footer]'), 10);
  Array.prototype.forEach.call(node.querySelectorAll('*'), function (el) {
    if (el.hasAttribute('data-tt-decor') || el.closest('[data-tt-decor]') || el.closest('[data-season-strip]')) return;
    var txt = (el.textContent || '').trim();
    var leaf = txt && !Array.prototype.some.call(el.children, function (c) {
      return (c.textContent || '').trim();
    });
    var cs = getComputedStyle(el);
    var paints = cs.backgroundImage !== 'none' ||
      (cs.backgroundColor && !/rgba\([^)]*,\s*0\)/.test(cs.backgroundColor) && cs.backgroundColor !== 'transparent');
    if (leaf || paints) add(el, 14);
  });

  var step = 6, bands = [], cur = null;
  for (var y = 0; y < h; y += step) {
    var hit = occ.some(function (o) { return y >= o.top && y < o.bottom; });
    if (hit) { if (cur) { bands.push(cur); cur = null; } }
    else if (cur) cur.bottom = y + step;
    else cur = { top: y, bottom: y + step };
  }
  if (cur) bands.push(cur);
  return bands.sort(function (a, b) { return (b.bottom - b.top) - (a.bottom - a.top); });
}

function applyDecor(node) {
  var w = node.offsetWidth, h = node.offsetHeight;
  if (!w || !h) return;
  var old = node.querySelector('[data-tt-decor]');
  if (old) old.parentNode.removeChild(old);
  /* Designs mit eigenem Grafikmotiv (z. B. das Fußball-Spielfeld) bringen
     ihren Hintergrund selbst mit — dort kein Tischtennis-Schläger. */
  if (node.hasAttribute('data-no-decor')) return;
  /* Saison-Designs kommen ohne Dekor aus (Leiste + Typo reichen). */
  if (node.hasAttribute('data-season')) return;
  if (photoFills(node, w, h)) return;

  var bg = (node.getAttribute('style') || '');
  var light = /#F5F2EE|#EFEDEA/i.test(bg);
  var ink = light ? 'rgba(21,21,21,0.1)' : 'rgba(245,242,238,0.085)';
  var strong = light ? 'rgba(21,21,21,0.2)' : 'rgba(245,242,238,0.18)';
  var s = w / 1080;

  /* Drei Spalten prüfen: ganze Breite, linke und rechte Hälfte. In dichten
     Layouts ist oft nur eine Hälfte frei — wer nur volle Breite messt,
     findet dort nie Platz und lässt ganze Designs ohne Objekt. */
  var stripEl = node.querySelector('[data-season-strip]');
  var wa = w - (stripEl ? stripEl.offsetWidth : 0);
  var cols = [
    { x0: 0, x1: wa, w: wa },
    { x0: 0, x1: wa * 0.56, w: wa * 0.56 },
    { x0: wa * 0.44, x1: wa, w: wa * 0.56 }
  ];
  var best = null;
  cols.forEach(function (c) {
    var band = decorBands(node, w, h, c.x0, c.x1)[0];
    if (!band) return;
    var bh = band.bottom - band.top;
    if (!best || bh > best.bh) best = { band: band, col: c, bh: bh };
  });
  /* Schläger und Ball stehen vollständig im freien Feld, nichts wird
     angeschnitten. Gedreht braucht das Motiv ~1,21× seiner Kantenlänge,
     daher die Teilung; reicht der Platz nicht für ein lesbares Motiv,
     bleibt die Fläche lieber leer. */
  if (!best) return;
  var cw = best.col.x1 - best.col.x0;
  var size = Math.min(best.bh / 1.21, cw / 1.21, 720 * s) * 0.92;
  if (size < 200 * s) return;
  var left = best.col.x0 + (cw - size) / 2;
  var top = best.band.top + (best.bh - size) / 2;
  var inner = '<img src="' + batUrl(ink) + '" alt="" style="position:absolute; left:' + left +
    'px; top:' + top + 'px; width:' + size + 'px; height:' + size +
    'px; transform:rotate(-14deg); object-fit:contain; display:block;">';

  var layer = document.createElement('div');
  layer.setAttribute('data-tt-decor', '1');
  layer.setAttribute('style', 'position:absolute; inset:0; overflow:hidden; pointer-events:none;');
  layer.innerHTML = inner;
  node.insertBefore(layer, node.firstChild);
}
/* Beim Tippen nicht bei jedem Zeichen alle Layouts neu zeichnen:
   erst wenn ~300 ms Ruhe ist, zuerst das sichtbare Layout, die übrigen
   (Vorschaubilder, andere Formate) danach häppchenweise im Leerlauf.
   Tippt man weiter, wird der Rest abgebrochen und neu angesetzt. */
var paintTimer = null, paintGen = 0, paintDirty = {};
function schedulePaint(ms) {
  clearTimeout(paintTimer);
  paintGen++;
  paintTimer = setTimeout(paintNow, ms == null ? 300 : ms);
}
function paintNow() {
  clearTimeout(paintTimer); paintTimer = null;
  var gen = ++paintGen;
  var cur = key(state.design, state.occasion, state.format);
  if (nodes[cur]) paintNode(nodes[cur], state.occasion);
  tbSperreAnwenden();
  bzKnopf();
  /* Erst die übrigen Formate des aktuellen Anlasses (für „Alle Formate“),
     dann der Rest. In Zeitscheiben von ~10 ms, damit Tippen flüssig bleibt. */
  var all = Object.keys(nodes).filter(function (k) { return k !== cur; });
  var rest = all.filter(function (k) { return k.split('|')[1] === state.occasion; })
    .concat(all.filter(function (k) { return k.split('|')[1] !== state.occasion; }));
  rest.forEach(function (k) { paintDirty[k] = true; });
  delete paintDirty[cur];
  (function step() {
    if (gen !== paintGen) return;
    var t0 = performance.now();
    while (rest.length && performance.now() - t0 < 10) {
      var k = rest.shift();
      if (paintDirty[k] && nodes[k]) { paintNode(nodes[k], k.split('|')[1]); delete paintDirty[k]; }
    }
    if (rest.length) setTimeout(step, 0);
  })();
}
/* Einzelnes Layout vor Export/Vorschaubild auf den aktuellen Stand bringen. */
function ensurePainted(k) {
  if (paintDirty[k] && nodes[k]) { paintNode(nodes[k], k.split('|')[1]); delete paintDirty[k]; }
}
/* Vor Export/Teilen: ausstehendes Zeichnen sofort nachholen. */
function flushPaint() {
  if (paintTimer) { clearTimeout(paintTimer); paintTimer = null; paintGen++; paintAll(); }
}
function paintAll() {
  Object.keys(nodes).forEach(function (k) { paintNode(nodes[k], k.split('|')[1]); });
  paintDirty = {};
}

/* ---------- Bildausschnitt ----------
   ox/oy = object-position in Prozent (50/50 = mittig), z = Zoom.
   Bewusst ohne gemessene Pixelwerte: object-position + scale() sind relative
   Angaben, die beim Export (losgelöster Knoten, andere Kantenlänge, 300 dpi)
   genauso gelten wie in der Vorschau. Gemessen wird nur beim Ziehen.
   Gilt pro Anlass, damit derselbe Ausschnitt in allen Formaten sitzt. */
function cropOf(occ) {
  var c = state.crops[occ] || {};
  var ox = typeof c.ox === 'number' ? c.ox : 50;
  var oy = typeof c.oy === 'number' ? c.oy : 50;
  return { ox: ox, oy: oy, z: c.z || 1 };
}
function resetCrop(occ) { delete state.crops[occ]; }

function cropBox(img) {
  var p = img.parentElement;
  return { bw: (p && p.clientWidth) || 0, bh: (p && p.clientHeight) || 0 };
}

/* Verschiebbarer Weg in Pixeln: verdeckter Bildanteil (cover) plus Zoom-Überhang. */
function panRange(img, z) {
  var b = cropBox(img);
  var nw = img.naturalWidth, nh = img.naturalHeight;
  if (!b.bw || !b.bh || !nw || !nh) return { x: 0, y: 0, bw: b.bw || 1, bh: b.bh || 1, ok: false };
  var cs = Math.max(b.bw / nw, b.bh / nh);
  return {
    x: Math.max(0, nw * cs * z - b.bw),
    y: Math.max(0, nh * cs * z - b.bh),
    bw: b.bw, bh: b.bh, ok: true
  };
}

/* Zoom, ab dem beide Achsen Spielraum haben (bei 100 % füllt eine Achse exakt). */
function minZoomForSlack(img, pad) {
  var b = cropBox(img);
  var nw = img.naturalWidth, nh = img.naturalHeight;
  if (!b.bw || !b.bh || !nw || !nh) return 1;
  var cs = Math.max(b.bw / nw, b.bh / nh);
  return Math.max(b.bw / (nw * cs), b.bh / (nh * cs)) * (pad || 1.12);
}

function applyCrop(img, occ) {
  var p = img.parentElement;
  if (p) {
    p.style.overflow = 'hidden';
    if (getComputedStyle(p).position === 'static') p.style.position = 'relative';
  }
  img.style.cursor = state.photos[occ] ? (img.__cropDragging ? 'grabbing' : 'grab') : '';
  img.style.position = ''; img.style.left = ''; img.style.top = '';
  img.style.width = '100%'; img.style.height = '100%';
  img.style.objectFit = 'cover';

  if (!state.photos[occ]) {
    img.style.objectPosition = ''; img.style.transform = 'none';
    return;
  }
  var c = cropOf(occ);
  img.style.objectPosition = c.ox.toFixed(2) + '% ' + c.oy.toFixed(2) + '%';
  if (c.z <= 1.001) {
    img.style.transform = 'none';
    return;
  }
  /* translate wird von scale mitskaliert, daher /(2*z) */
  var t = (c.z - 1) / (2 * c.z) * 100;
  img.style.transformOrigin = 'center';
  img.style.transform = 'scale(' + c.z.toFixed(4) + ') translate(' +
    (-(c.ox - 50) / 50 * t).toFixed(3) + '%,' + (-(c.oy - 50) / 50 * t).toFixed(3) + '%)';
}

function bindCropDrag(img, occ) {
  if (img.__cropBound) return;
  img.__cropBound = true;
  img.style.touchAction = 'none';
  img.style.pointerEvents = 'auto';
  var pinch = null;
  var pts = {};
  function dist() {
    var k = Object.keys(pts);
    if (k.length < 2) return 0;
    var a = pts[k[0]], b = pts[k[1]];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  var drag = null;
  function refresh() {
    img.__cropDragging = !!drag;
    img.style.cursor = state.photos[occ] ? (drag ? 'grabbing' : 'grab') : '';
  }
  img.addEventListener('pointerdown', function (e) {
    if (!state.photos[occ]) return;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (Object.keys(pts).length === 2) {
      drag = null;
      pinch = { d: dist(), z: cropOf(occ).z };
      refresh();
      e.preventDefault();
      return;
    }
    var r = img.getBoundingClientRect();
    var c = cropOf(occ);
    drag = {
      px: e.clientX, py: e.clientY, ox: c.ox, oy: c.oy, z: c.z,
      sc: (r.width / (img.offsetWidth || 1)) || 1
    };
    try { img.setPointerCapture(e.pointerId); } catch (err) {}
    refresh();
    e.preventDefault();
  });
  img.addEventListener('pointermove', function (e) {
    if (pts[e.pointerId]) { pts[e.pointerId].x = e.clientX; pts[e.pointerId].y = e.clientY; }
    if (pinch) {
      var d = dist();
      if (pinch.d > 8 && d > 8) setZoom(occ, pinch.z * d / pinch.d, true);
      e.preventDefault();
      return;
    }
    if (!drag) return;
    var dx = (e.clientX - drag.px) / drag.sc, dy = (e.clientY - drag.py) / drag.sc;
    if (!drag.checked && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
      drag.checked = true;
      var r0 = panRange(img, drag.z);
      var wantsX = Math.abs(dx) > Math.abs(dy);
      if (r0.ok && ((wantsX && r0.x < 1) || (!wantsX && r0.y < 1))) {
        drag.z = Math.max(drag.z, Math.min(2.6, minZoomForSlack(img)));
      }
    }
    var rg = panRange(img, drag.z);
    var ox = rg.x > 0.5 ? drag.ox - dx / rg.x * 100 : drag.ox;
    var oy = rg.y > 0.5 ? drag.oy - dy / rg.y * 100 : drag.oy;
    state.crops[occ] = {
      ox: Math.max(0, Math.min(100, ox)),
      oy: Math.max(0, Math.min(100, oy)),
      z: drag.z
    };
    repaintCrop(occ);
  });
  function end(e) {
    if (e && e.pointerId != null) delete pts[e.pointerId];
    if (pinch && Object.keys(pts).length < 2) { pinch = null; persist(); refresh(); return; }
    if (!drag) return;
    drag = null;
    persist(); refresh();
  }
  img.addEventListener('pointerup', end);
  img.addEventListener('pointercancel', end);
  img.addEventListener('wheel', function (e) {
    if (!state.photos[occ]) return;
    e.preventDefault();
    var c = cropOf(occ);
    setZoom(occ, c.z * (e.deltaY > 0 ? 0.94 : 1.06), true);
  }, { passive: false });
  refresh();
}

/* Während Ziehen/Zoomen nur die Bilder dieses Bildplatzes nachführen –
   nicht alle Layouts neu zeichnen – und höchstens einmal pro Bildschirm-
   Frame. Gespeichert wird erst, wenn die Bewegung ruht. */
var cropFrame = {};
function repaintCrop(pk) {
  if (cropFrame[pk]) return;
  cropFrame[pk] = requestAnimationFrame(function () {
    cropFrame[pk] = 0;
    var parts = pk.split('::'), occ = parts[0], slot = parts[1];
    Object.keys(nodes).forEach(function (k) {
      if (k.split('|')[1] !== occ) return;
      Array.prototype.forEach.call(nodes[k].querySelectorAll('[data-photo]'), function (img) {
        if (slotId(img) === slot) applyCrop(img, pk);
      });
    });
    syncZoomUI(pk);
  });
}
var persistTimer = null;
function persistSoon() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(persist, 400);
}
function setZoom(occ, z, live) {
  var c = cropOf(occ);
  state.crops[occ] = { ox: c.ox, oy: c.oy, z: Math.max(1, Math.min(2.6, z)) };
  if (live) { repaintCrop(occ); persistSoon(); }
  else { persist(); paintAll(); syncZoomUI(occ); }
}
var zoomUI = null;
function syncZoomUI(occ) {
  if (!zoomUI) return;
  var z = cropOf(occ).z;
  if (zoomUI.input) zoomUI.input.value = String(Math.round(z * 100));
  zoomUI.out.textContent = Math.round(z * 100) + ' %';
}

/* ---------- Laden ---------- */
function fetchJson(url) {
  return fetch(url, { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error(url + ' → ' + r.status);
    return r.json();
  });
}
function loadDesign(d) {
  return fetch(d.file, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(d.file + ' → ' + r.status); return r.text(); })
    .then(function (html) {
      var host = document.createElement('div');
      host.innerHTML = html;
      var own = [];
      Array.prototype.forEach.call(host.querySelectorAll('[data-occasion]'), function (node) {
        var k = key(d.id, node.getAttribute('data-occasion'), node.getAttribute('data-format') || 'story');
        node.parentNode.removeChild(node);
        nodes[k] = node;
        own.push(node);
      });
      return Promise.all(own.map(function (node) {
        return Promise.all(Array.prototype.map.call(node.querySelectorAll('img[src]'), function (img) {
          var src = img.getAttribute('src');
          if (!src || img.hasAttribute('data-photo')) return null;
          return inlineImage(src).then(function (data) { img.src = data; });
        }));
      }));
    });
}

function boot() {
  fetchJson('designs/manifest.json')
    .then(function (list) {
      /* Fehlt eine einzelne Design-Datei, wird nur dieses Design übersprungen
         statt den ganzen Generator lahmzulegen. */
      var missing = [];
      return Promise.all(list.map(function (d) {
        return loadDesign(d).then(function () { return d; }, function (e) {
          missing.push(d.file);
          if (window.console) console.warn('Design übersprungen:', e.message);
          return null;
        });
      })).then(function (res) {
        designs = res.filter(Boolean);
        if (!designs.length) throw new Error('keine Design-Datei gefunden: ' + missing.join(', '));
        if (missing.length) {
          var note = document.createElement('div');
          note.className = 'err';
          note.textContent = 'Hinweis: ' + missing.join(', ') + ' fehlt auf dem Server – dieses Design ist ausgeblendet.';
          document.body.insertBefore(note, document.body.firstChild);
        }
      });
    })
    .then(function () {
      /* Neue Saison: einmalig auf das aktuelle Saison-Design umstellen.
         Wer danach bewusst ein Archiv-Design wählt, behält es. */
      var cur = designs.filter(function (d) { return d.season && !d.archiv; })[0];
      if (cur && state.seasonSeen !== cur.season) {
        state.seasonSeen = cur.season;
        state.design = null;
        if (state.occasion && state.format) fixDesign();
        persist();
      }
    })
    .then(function () {
      return Promise.all([
        fetchJson('photos/manifest.json').catch(function () { return []; }),
        fetchJson('photos/pack.json').catch(function () { return null; }),
        fetchJson('logos/manifest.json').catch(function () { return []; })
      ]);
    })
    .then(function (res) {
      gallery = res[0] || [];
      pack = res[1];
      logos = res[2] || [];
      var pw = null;
      try { pw = localStorage.getItem(PW_STORE); } catch (e) {}
      if (!pack || !pw) return;
      return unlockPack(pw).catch(function () { try { localStorage.removeItem(PW_STORE); } catch (e) {} });
    })
    .then(function () {
      return Promise.all(Object.keys(state.photos).map(function (k) { return usePhoto(state.photos[k]); }));
    })
    .then(function () {
      /* Nur eine Abteilung frei: gleich wählen, die Zeile bleibt verborgen. */
      var frei = DEPTS.filter(function (d) { return !d.disabled; });
      if (!state.dept && frei.length === 1) state.dept = frei[0].id;
      /* Wer schon etwas gebaut hat, landet direkt bei den Inhalten;
         sync() stuft zurück, falls die Auswahl nicht mehr passt. */
      state.step = state.occasion ? 3 : 1;
      buildDepts();
      buildOccasions();
      paintAll();
      sync();
    })
    .catch(function (e) {
      console.error(e);
      var box = document.createElement('div');
      box.className = 'err';
      box.textContent = 'Designs konnten nicht geladen werden (' + e.message + '). Liegen designs/manifest.json und die Design-Dateien neben dieser Seite?';
      document.body.insertBefore(box, document.body.firstChild);
    });
}

/* ---------- Schritte ---------- */
var deptsBox = document.getElementById('depts');
var occsBox = document.getElementById('occs');
var fmtsBox = document.getElementById('fmts');
var designsBox = document.getElementById('designs');
var fieldsBox = document.getElementById('fields');
var frame = document.getElementById('frame');
var editor = document.getElementById('editor');
var stageTitle = document.getElementById('stage-title');
var hintEl = document.getElementById('hint');

function buildDepts() {
  deptsBox.innerHTML = '';
  DEPTS.forEach(function (dp) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seg';
    btn.setAttribute('data-dept', dp.id);
    btn.setAttribute('aria-pressed', String(dp.id === state.dept));
    btn.textContent = dp.label;
    if (dp.disabled) {
      btn.disabled = true;
      btn.title = 'Noch nicht freigeschaltet';
      var em = document.createElement('em');
      em.textContent = 'Demnächst';
      btn.appendChild(em);
    } else {
      btn.addEventListener('click', function () { pickDept(dp.id); });
    }
    deptsBox.appendChild(btn);
  });
}
function pickDept(id) {
  if (!deptEnabled(id)) return;
  state.dept = id;
  var occs = occasionsFor(id);
  if (!occs.some(function (o) { return o.id === state.occasion; })) {
    state.occasion = occs.length ? occs[0].id : null;
    var fmts = formatsFor(state.occasion);
    if (!fmts.some(function (f) { return f.id === state.format; })) state.format = fmts.length ? fmts[0].id : null;
    fixDesign();
  }
  persist(); sync();
}

function buildOccasions() {
  occsBox.innerHTML = '';
  occasionsFor(state.dept).forEach(function (o) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seg';
    btn.setAttribute('data-occasion', o.id);
    btn.textContent = o.label;
    btn.addEventListener('click', function () { pickOccasion(o.id); });
    occsBox.appendChild(btn);
  });
}
function pickOccasion(id) {
  spWocheVorbereiten(id);
  wnVorbereiten(id, false);
  tbVorbereiten(id);
  state.occasion = id;
  state.dept = deptOf(id);
  var fmts = formatsFor(id), vorher = state.format;
  if (!fmts.some(function (f) { return f.id === state.format; })) state.format = fmts.length ? fmts[0].id : null;
  /* Landet man so in A4 (Spielerbilanzen gibt es nur als A4), gilt wie beim
     Wechsel auf A4 das Druck-Design. */
  if (state.format === 'a4' && vorher !== 'a4') {
    var druck = designsFor(id, 'a4').filter(function (d) { return d.druck && !d.archiv; })[0];
    if (druck) state.design = druck.id;
  }
  fixDesign();
  persist();
  goStep(2);
}
function pickFormat(id) {
  state.format = id;
  /* A4 wird gedruckt: dafür gibt es ein tintensparendes Design
     (manifest: "druck": true), das beim Wechsel auf A4 vorgewählt wird. */
  if (id === 'a4') {
    var druck = designsFor(state.occasion, id).filter(function (d) { return d.druck && !d.archiv; })[0];
    if (druck) state.design = druck.id;
  }
  fixDesign();
  persist(); sync();
}
function fixDesign() {
  var list = designsFor(state.occasion, state.format);
  list = list.filter(function (d) { return !d.archiv; }).concat(list.filter(function (d) { return d.archiv; }));
  if (!list.some(function (d) { return d.id === state.design; })) state.design = list.length ? list[0].id : null;
}

function buildFormats() {
  fmtsBox.innerHTML = '';
  formatsFor(state.occasion).forEach(function (f) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seg';
    btn.setAttribute('data-format', f.id);
    btn.setAttribute('aria-pressed', String(f.id === state.format));
    btn.innerHTML = f.label + '<em>' + f.note + '</em>';
    btn.addEventListener('click', function () { pickFormat(f.id); });
    fmtsBox.appendChild(btn);
  });
}

/* Pro Saison ein Design (in Varianten). Frühere Designs liegen im Archiv
   (manifest: "archiv": true) und lassen sich weiter auswählen. */
function buildDesigns() {
  designsBox.innerHTML = '';
  var all = designsFor(state.occasion, state.format);
  var current = all.filter(function (d) { return !d.archiv; });
  var archived = all.filter(function (d) { return d.archiv; });
  var open = state.showArchive || archived.some(function (d) { return d.id === state.design; });
  var season = (current.filter(function (d) { return d.season; })[0] || {}).season;
  if (season) {
    var head = document.createElement('div');
    head.className = 'dirs-h';
    head.textContent = 'Saison ' + season;
    designsBox.appendChild(head);
  }
  current.forEach(designButton);
  if (archived.length) {
    var tog = document.createElement('button');
    tog.type = 'button';
    tog.className = 'arch-t';
    tog.setAttribute('aria-expanded', String(open));
    tog.textContent = (open ? 'Archiv ausblenden' : 'Archiv: frühere Designs') + ' (' + archived.length + ')';
    tog.addEventListener('click', function () { state.showArchive = !open; sync(); });
    designsBox.appendChild(tog);
    if (open) archived.forEach(designButton);
  }
}
function designButton(d) {
  {
    var fmt = formatById(state.format);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dir';
    btn.setAttribute('data-design', d.id);
    btn.setAttribute('aria-pressed', String(d.id === state.design));
    var thumbH = 110, thumbW = Math.round(thumbH * fmt.w / fmt.h);
    var thumb = document.createElement('div');
    thumb.className = 'thumb';
    thumb.style.width = thumbW + 'px';
    thumb.style.height = thumbH + 'px';
    var tImg = document.createElement('img');
    tImg.alt = '';
    tImg.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .2s';
    thumb.appendChild(tImg);
    thumbFor(key(d.id, state.occasion, state.format), fmt).then(function (src) {
      if (src) { tImg.src = src; tImg.style.opacity = '1'; }
    });
    var text = document.createElement('div');
    text.innerHTML = '<div class="dir-k">' + d.name + (d.archiv ? ' <span class="dir-a">Archiv</span>' : '') + '</div><div class="dir-d">' + (d.description || '') + '</div>';
    btn.appendChild(thumb); btn.appendChild(text);
    btn.addEventListener('click', function () { state.design = d.id; persist(); sync(); });
    designsBox.appendChild(btn);
  }
}

function formatById(id) {
  for (var i = 0; i < FORMATS.length; i++) if (FORMATS[i].id === id) return FORMATS[i];
  return FORMATS[0];
}
function occasionById(id) {
  for (var i = 0; i < OCCASIONS.length; i++) if (OCCASIONS[i].id === id) return OCCASIONS[i];
  return { label: '' };
}

/* ---------- Eingabefelder ---------- */
/* ---------- Spielplan aus click-TT ----------
   Zwei Quellen, beide liefern dieselben Spiel-Datensätze:

   1. Automatisch (Beta): Eine GitHub-Action (.github/workflows/spielplan.yml,
      tools/spielplan_holen.py) holt den Vereinsspielplan mehrmals täglich aus
      click-TT und legt ihn als spielplan.json in den Branch spielplan-daten.
      Der Generator lädt die Datei beim Start (SPIELPLAN_URL).
   2. Von Hand: Man kopiert die Tabelle aus click-TT oder myTischtennis und
      fügt sie ein. Das geht immer und hat Vorrang, solange es gespeichert ist
      – auch als Notlösung, falls der automatische Abruf einmal ausfällt.

   Der Leser für die eingefügte Tabelle ist tolerant: Zellen dürfen durch
   Tabs, Zeilenumbrüche oder mehrere Leerzeichen getrennt sein. Ein Spiel
   beginnt an einer Uhrzeit; ein Datum gilt, bis ein neues kommt (click-TT
   schreibt es bei mehreren Spielen am selben Tag nur einmal). Die eigene
   Mannschaft erkennt man an „Hohentengen“, der Gegner ist die Nachbarzelle. */
var SPIELPLAN_URL = 'https://raw.githubusercontent.com/janvollmuth/sv-hohentengen-tt-media-generator/spielplan-daten/spielplan.json';
var SPIELPLAN_STORE = 'svh-media-generator-spielplan';
var spielplan = null;      /* von Hand eingefügt (pro Gerät gespeichert) */
var spielplanAuto = null;  /* automatisch geladen (Beta) */
var spielplanAutoFehler = false;
try { spielplan = JSON.parse(localStorage.getItem(SPIELPLAN_STORE) || 'null'); } catch (e) { spielplan = null; }
var SP_ANLAESSE = { ankuendigung: 'heim', erinnerung: 'heim', ergebnis: 'ergebnis', wochenvorschau: 'woche', ergebnisse: 'woche', tabelle: 'tabelle', bilanz: 'bilanz', feiertage: 'weiter' };

/* Ligakürzel aus click-TT („E BOL“, „J19 KLB“) in Klartext für das Feld Liga. */
var SP_LIGEN = {
  OL: 'Oberliga', RL: 'Regionalliga', VL: 'Verbandsliga', VOL: 'Verbandsoberliga',
  LL: 'Landesliga', BOL: 'Bezirksoberliga', BL: 'Bezirksliga', BK: 'Bezirksklasse',
  KL: 'Kreisliga', KK: 'Kreisklasse'
};
function spLigaName(kurz) {
  var m = /^([A-Z]+)(\d*)\s+([A-Z]+)$/.exec(String(kurz || '').trim());
  if (!m) return '';
  var stufe = m[3], gruppe = '';
  if (!SP_LIGEN[stufe] && SP_LIGEN[stufe.slice(0, -1)]) { gruppe = ' ' + stufe.slice(-1); stufe = stufe.slice(0, -1); }
  if (!SP_LIGEN[stufe]) return '';
  var wer = m[1] === 'J' ? 'Jugend ' + m[2] + ' ' : m[1] === 'M' ? 'Mädchen ' + m[2] + ' ' : '';
  return wer + SP_LIGEN[stufe] + gruppe;
}
function spIstJugend(liga, name) {
  return /^(J|M)\d/.test(String(liga || '')) || /jugend|jungen|U\s?1[5-9]|nachwuchs/i.test(name);
}

function spZeit(z) {
  var m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(z);
  if (!m) return null;
  /* „6:10“ wäre auch ein Spielstand: als Uhrzeit nur ab 8 Uhr und volle
     5 Minuten. */
  var h = Number(m[1]), mi = Number(m[2]);
  if (h < 8 || mi % 5) return null;
  return pad2(h) + ':' + m[2];
}
function spDatum(z) {
  var m = /(\d{1,2})\.(\d{1,2})\.(\d{2,4})/.exec(z);
  if (!m) return null;
  var j = Number(m[3]); if (j < 100) j += 2000;
  return j + '-' + pad2(Number(m[2])) + '-' + pad2(Number(m[1]));
}
function spIstVerein(z) {
  if (!/[A-Za-zÄÖÜäöüß]{3}/.test(z)) return false;
  if (/^(Mo|Di|Mi|Do|Fr|Sa|So)\.?$/i.test(z)) return false;
  if (/^[A-Z]+\d*\s+[A-Z]{2,4}$/.test(z)) return false; /* Ligakürzel */
  if (/^(Bericht|Spielbericht|Ergebnis|genehmigt|verlegt|nicht gespielt|kampflos|Spiellokal|Ort|Halle|Liga|Tag|Datum|Zeit|Heimmannschaft|Gastmannschaft|Spiele|Nr\.?)$/i.test(z)) return false;
  return true;
}
/* Eigene Mannschaft auf die Schreibweise der Auswahlliste bringen:
   „SV Hohentengen II“ → „SV Hohentengen 2“, Jugendliga → U19. */
function spEigeneMannschaft(name, liga) {
  var roem = /\b(III|II|I|3|2|1)\s*$/.exec(name.replace(/\s*\(.*\)\s*$/, ''));
  var nr = roem ? ({ I: 1, II: 2, III: 3 }[roem[1]] || Number(roem[1])) : 1;
  var team = 'SV Hohentengen' + (spIstJugend(liga, name) ? ' U19' : '') + (nr > 1 ? ' ' + nr : '');
  var liste = (fieldById('heim').optionsByDept || {}).tt || [];
  return liste.indexOf(team) > -1 ? team : null;
}

/* Gemeinsamer Datensatz für beide Quellen. r: datum, zeit, heim, gast,
   stand („9:5“ aus Sicht der Heimmannschaft), liga (Kürzel), ort (Nummer). */
function spSpiel(r, hallen) {
  var wirHeim = /hohentengen/i.test(r.heim);
  if (!wirHeim && !/hohentengen/i.test(r.gast)) return null;
  var team = spEigeneMannschaft(wirHeim ? r.heim : r.gast, r.liga);
  if (!team) return null;
  var st = /^(\d{1,2}):(\d{1,2})$/.exec(r.stand || '');
  return {
    d: r.datum, t: r.zeit, team: team,
    gegner: spGegnerName(String(wirHeim ? r.gast : r.heim).replace(/\s*\(.*\)\s*$/, ''), r.liga),
    heimspiel: wirHeim,
    h: st ? (wirHeim ? st[1] : st[2]) : '',
    g: st ? (wirHeim ? st[2] : st[1]) : '',
    liga: spLigaName(r.liga),
    /* Spiellokal-Nummer gilt nur daheim für unsere Hallen. */
    halle: wirHeim && hallen && r.ort && hallen[r.ort] ? hallen[r.ort] : ''
  };
}

/* Vereinsinternes Spiel: auch der Gegner in unserer Schreibweise. */
function spGegnerName(name, liga) {
  return /hohentengen/i.test(name) ? (spEigeneMannschaft(name, liga) || name) : name;
}

function spielplanLesen(text) {
  var zellen = [];
  String(text || '').replace(/\r/g, '').split(/\t|\n| {2,}/).forEach(function (z) {
    z = z.replace(/ /g, ' ').trim();
    if (!z) return;
    /* „Sa. 05.10.2026 18:00“ in einer Zelle: Datum und Zeit abtrennen. */
    var d = /(\d{1,2}\.\d{1,2}\.\d{2,4})/.exec(z);
    if (d) {
      zellen.push(d[1]);
      z = z.replace(d[1], ' ').replace(/^(Mo|Di|Mi|Do|Fr|Sa|So)\.?\s+/i, '').trim();
    }
    var t = /(?:^|\s)(\d{1,2}:\d{2})(?:\s*v)?(?:\s|$)/.exec(z);
    if (t && spZeit(t[1]) && z.replace(t[0], ' ').trim().length <= 3) {
      zellen.push(t[1]);
      z = '';
    }
    if (z) zellen.push(z);
  });

  var spiele = [], datum = null, reihe = null;
  function abschliessen() {
    var r = reihe;
    reihe = null;
    if (!r || !r.datum) return;
    var z = r.zellen, i, eigen = -1;
    for (i = 0; i < z.length; i++) if (/hohentengen/i.test(z[i])) { eigen = i; break; }
    if (eigen < 0) return;
    /* Heim steht vor Gast. Nachbar rechts ist ein Verein → wir sind Heim. */
    var heim, gast, idx;
    var rechts = z[eigen + 1], links = z[eigen - 1];
    if (rechts && spIstVerein(rechts) && !/^\d+:\d+$/.test(rechts)) { heim = z[eigen]; gast = rechts; idx = eigen + 1; }
    else if (links && spIstVerein(links)) { heim = links; gast = z[eigen]; idx = eigen; }
    else return;
    var stand = '', liga = '', ort = '';
    for (i = idx + 1; i < z.length; i++) if (/^\d{1,2}:\d{1,2}$/.test(z[i])) { stand = z[i]; break; }
    z.forEach(function (c) {
      if (!liga && /^[A-Z]+\d*\s+[A-Z]{2,4}$/.test(c)) liga = c;
      var o = /^\((\d+)\)$/.exec(c);
      if (!ort && o) ort = o[1];
    });
    var s = spSpiel({ datum: r.datum, zeit: r.zeit, heim: heim, gast: gast, stand: stand, liga: liga, ort: ort });
    if (s) spiele.push(s);
  }
  zellen.forEach(function (z) {
    var d = spDatum(z);
    if (d && /^\d{1,2}\.\d{1,2}\.\d{2,4}$/.test(z)) { abschliessen(); datum = d; return; }
    var t = spZeit(z);
    if (t) {
      abschliessen();
      reihe = { datum: datum, zeit: t, zellen: [] };
      return;
    }
    if (reihe) reihe.zellen.push(z);
  });
  abschliessen();
  return spSortiert(spiele);
}
function spSortiert(spiele) {
  return spiele.sort(function (a, b) { return (a.d + a.t) < (b.d + b.t) ? -1 : 1; });
}

/* Automatischer Spielplan: einmal beim Start laden. Schlägt das fehl (kein
   Netz, Datei fehlt), bleibt alles wie ohne – Einfügen von Hand geht immer. */
function spielplanLaden() {
  return fetch(SPIELPLAN_URL, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('Spielplan → ' + r.status); return r.json(); })
    .then(function (j) {
      var spiele = (j.spiele || []).map(function (r) { return spSpiel(r, j.hallen); }).filter(Boolean);
      if (!spiele.length) throw new Error('Spielplan leer');
      /* Tabellen und Bilanzen können älter sein als der Spielplan (seit der
         click-TT-Sperre kommt der Spielplan vom Liveticker, siehe
         tools/spielplan_vom_ticker.py) – deshalb ein eigener Stand. */
      spielplanAuto = { spiele: spSortiert(spiele), stand: j.abgerufen || '', saison: j.saison || '',
        tabStand: j.tabellen_stand || j.abgerufen || '',
        herkunft: /mytischtennis/i.test(j.quelle || '') ? 'myTischtennis' : 'click-TT',
        tabellen: (j.tabellen || []).map(tbAusClickTT).filter(Boolean), bilanzen: j.bilanzen || [] };
    })
    .catch(function (e) { console.warn(e); spielplanAutoFehler = true; })
    .then(function () {
      if (state.occasion === 'tabelle' && tbVorbereiten('tabelle')) { persist(); paintAll(); }
      if (state.occasion === 'feiertage' && wnVorbereiten('feiertage', false)) { persist(); paintAll(); }
      /* Felder neu aufbauen, falls Schritt 3 gerade offen ist – aber nicht
         mitten im Tippen. */
      var fokus = document.activeElement;
      if (SP_ANLAESSE[state.occasion] && !(fokus && fieldsBox.contains(fokus))) buildFields();
      renderAnstehend();
    });
}
function spAktiv() {
  if (spielplan && spielplan.spiele && spielplan.spiele.length) return { quelle: 'hand', spiele: spielplan.spiele };
  if (spielplanAuto) return { quelle: 'auto', spiele: spielplanAuto.spiele };
  return null;
}

function spSpeichern(spiele) {
  spielplan = { spiele: spiele, stand: isoDate(new Date()) };
  try { localStorage.setItem(SPIELPLAN_STORE, JSON.stringify(spielplan)); } catch (e) {}
}
function spLoeschen() {
  spielplan = null;
  try { localStorage.removeItem(SPIELPLAN_STORE); } catch (e) {}
}
function spLabel(s) {
  var d = parseIsoDate(s.d);
  var paar = s.heimspiel ? s.team + ' – ' + s.gegner : s.gegner + ' – ' + s.team;
  /* Stand in der Reihenfolge der Paarung, wie in click-TT. */
  var stand = s.h === '' ? '' : ' · ' + (s.heimspiel ? s.h + ':' + s.g : s.g + ':' + s.h);
  return fmtTag(d) + ' ' + s.t + ' · ' + paar + stand;
}
function spSetze(id, occ, val) { setValue(fieldById(id), occ, val); }
function spAusgang(h, g) {
  h = Number(h); g = Number(g);
  return h > g ? 'Sieg' : h < g ? 'Niederlage' : 'Unentschieden';
}
function spStandText(iso) {
  var d = iso ? new Date(iso) : null;
  if (!d || isNaN(d)) return '';
  return fmtTag(d) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' Uhr';
}

/* Ein Spiel in Heimspiel / Erinnerung / Ergebnis übernehmen. */
function spUebernehmen(s, occ) {
  spSetze('heim', occ, s.team);
  spSetze('gegner', occ, s.gegner);
  spSetze('datum', occ, s.d);
  spSetze('uhrzeit', occ, s.t);
  if (s.liga) spSetze('liga', occ, s.liga);
  if (s.halle) spSetze('halle', occ, s.halle);
  if (s.h !== '') {
    spSetze('punkteHeim', occ, s.h);
    spSetze('punkteGast', occ, s.g);
    spSetze('ausgang', occ, spAusgang(s.h, s.g));
  }
}
/* Alle Spiele der gewählten Woche in Wochenvorschau / Ergebnisse der Woche. */
function spWocheUebernehmen(occ, spiele) {
  var vor = occ === 'wochenvorschau' ? 'wv' : 'we';
  var wd = parseIsoDate(valueOf(fieldById(vor + 'Zeitraum'), occ));
  if (!wd) return 0;
  var mo = isoDate(mondayOf(wd)), so = isoDate(plusDays(mondayOf(wd), 6));
  /* Merken, welche Woche zuletzt aus dem Spielplan kam (siehe spWocheVorbereiten). */
  state.values['spWoche:' + occ] = mo;
  /* Vorschau in der laufenden Woche: schon gespielte Tage weglassen. */
  var ab = vor === 'wv' && isoDate(new Date()) > mo ? isoDate(new Date()) : mo;
  var liste = spiele.filter(function (s) { return s.d >= ab && s.d <= so; }).slice(0, 6);
  for (var i = 1; i <= 6; i++) {
    var s = liste[i - 1];
    spSetze(vor + 'Team' + i, occ, s ? s.team : '');
    spSetze(vor + 'Gegner' + i, occ, s ? s.gegner : '');
    if (vor === 'wv') {
      spSetze('wvTermin' + i, occ, s ? s.d + 'T' + s.t : '');
      spSetze('wvOrt' + i, occ, s && !s.heimspiel ? 'Auswärts' : 'Heim');
    } else {
      spSetze('weHeim' + i, occ, s ? s.h : '');
      spSetze('weGast' + i, occ, s ? s.g : '');
    }
  }
  return liste.length;
}

/* ---------- Tabelle ----------
   Die Tabellen kommen mit dem automatischen Spielplan (spielplan.json,
   Schlüssel „tabellen“, je Mannschaft des Vereins die Tabelle ihrer Gruppe).
   Von Hand geht es über „Tabelle einfügen“ (aus click-TT oder
   myTischtennis kopiert) oder direkt in den Feldern. */
var TB_MAX = 10;

/* „Erwachsene Bezirksklasse Gr. 2“ → „Bezirksklasse Gr. 2“,
   „Jugend 19 Kreisliga B Gr. 3 VR“ → „Jugend 19 Kreisliga B Gr. 3“. */
function tbLigaName(liga) {
  /* „Gr. 2“ bleibt zusammen, sonst steht die 2 allein in der zweiten Zeile. */
  return String(liga || '').replace(/^(Erwachsene|Herren)\s+/i, '').replace(/\s+(VR|RR)$/, '').trim()
    .replace(/\b(Gr\.|Gruppe)\s+(\w+)$/, '$1\u00a0$2');
}
/* click-TT-Mannschaft („Erwachsene II“, „Jugend 19“) → unsere Schreibweise. */
function tbTeamName(mannschaft) {
  var m = /\b(VI|IV|V|III|II|I)\s*$/.exec(String(mannschaft || ''));
  var nr = m ? { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 }[m[1]] : 1;
  var jugend = /jugend|jungen|m(ä|ae)dchen|U\s?1\d/i.test(mannschaft);
  return 'SV Hohentengen' + (jugend ? ' U19' : '') + (nr > 1 ? ' ' + nr : '');
}
function tbAusClickTT(t) {
  if (!t || !t.zeilen || !t.zeilen.length) return null;
  return {
    team: tbTeamName(t.mannschaft), liga: tbLigaName(t.liga), eigen: t.eigen || null,
    offen: t.offen || null,
    halbrunde: tbHalbrunde(t.zeilen.map(function (z) { return z.sp; }), t.zeilen.length),
    zeilen: t.zeilen.map(function (z) {
      return { pl: String(z.platz), name: z.name, sp: z.sp, pkt: z.punkte,
        zone: { auf: 'Aufstieg', 'rel-auf': 'Relegation ↑', 'rel-ab': 'Relegation ↓', ab: 'Abstieg' }[z.zone] || '' };
    })
  };
}
function tbTabellen() { return spielplanAuto && spielplanAuto.tabellen ? spielplanAuto.tabellen : []; }

/* Ist die Halbrunde fertig? Gepostet wird die Tabelle nur am Ende einer
   Halbrunde (Jans Vorgabe). Fertig heißt: jede Mannschaft hat gleich viele
   Begegnungen, und zwar n−1 (Hinrunde) bzw. 2·(n−1) (Rückrunde).
   sp: Begegnungen je Mannschaft, n: Mannschaften in der Gruppe.
   Ergebnis: { fertig, runde: 'Hinrunde'|'Rückrunde', offen: fehlende Spiele }
   oder null, wenn Angaben fehlen. */
function tbHalbrunde(sp, n) {
  n = n || sp.length;
  if (n < 2 || !sp.length) return null;
  var zahlen = sp.map(function (x) { return /^\d+$/.test(String(x || '').trim()) ? Number(x) : NaN; });
  if (zahlen.some(isNaN)) return null;
  var max = Math.max.apply(null, zahlen);
  var rueck = max > n - 1;
  var ziel = (rueck ? 2 : 1) * (n - 1);
  var fehlend = 0;
  zahlen.forEach(function (z) { fehlend += Math.max(0, ziel - z); });
  /* Ausschnitt (mehr als zehn Mannschaften): die nicht gezeigten Zeilen
     kennen wir nicht, also nur prüfen, was da ist. */
  return { fertig: fehlend === 0, runde: rueck ? 'Rückrunde' : 'Hinrunde', offen: Math.ceil(fehlend / 2) };
}
/* Stand der Halbrunde nach den Feldern – gilt für automatisch, eingefügt
   und von Hand gleichermaßen. */
function tbHalbrundeAusFeldern(occ) { return tbHalbrundeAusWerten(resolved(occ)); }
function tbHalbrundeAusWerten(v) {
  var sp = [];
  for (var i = 1; i <= TB_MAX; i++) if (String(v['tbName' + i] || '').trim()) sp.push(v['tbSp' + i]);
  return tbHalbrunde(sp, Number(v.tbAnzahl) || 0);
}
function tbHalbrundeText(h) {
  if (!h) return 'Bei jeder Mannschaft die Zahl der Spiele eintragen, dann lässt sich die Tabelle erstellen.';
  return 'Die ' + h.runde + ' läuft noch, es ' + (h.offen === 1 ? 'fehlt noch 1 Spiel' : 'fehlen noch ' + h.offen + ' Spiele')
    + '. Die Tabellen werden erst gepostet, wenn alle Mannschaften alle Spiele der Halbrunde gespielt haben.';
}
/* Automatisches Fazit aus der Sicht der hervorgehobenen Mannschaft.
   Punkte = Pluspunkte („13:3“ → 13). Kurz halten: steht groß unten im Bild. */
function tbFazitAuto(v) {
  var e = Number(v.tbEigen);
  if (!e || !String(v['tbName' + e] || '').trim()) return '';
  var h = tbHalbrundeAusWerten(v);
  var fertig = h && h.fertig;
  function plus(i) { var m = /^(\d+)/.exec(String(v['tbPkt' + i] || '')); return m ? Number(m[1]) : null; }
  function zone(i) { return String(v['tbZone' + i] || ''); }
  function pkt(n) { return n === 1 ? '1 Punkt' : n + ' Punkte'; }
  var pl = String(v['tbPl' + e] || e), z = zone(e), eigen = plus(e);
  var platz = 'Platz ' + pl + ' – ';
  if (pl === '1') return fertig ? (h.runde === 'Hinrunde' ? 'Herbstmeister!' : 'Meister!') : 'Tabellenführer!';
  if (z === 'Aufstieg') return platz + 'Aufstiegsplatz!';
  if (z === 'Relegation ↑') return platz + 'Relegation zum Aufstieg!';
  if (z === 'Relegation ↓') return platz + 'Relegation gegen den Abstieg';
  var i;
  if (z === 'Abstieg') {
    if (fertig && h.runde === 'Rückrunde') return platz + 'leider Abstieg';
    for (i = e - 1; i >= 1; i--) {
      if (zone(i) !== 'Abstieg' && plus(i) != null && eigen != null) {
        var rel = zone(i) === 'Relegation ↓';
        var g = plus(i) - eigen;
        return platz + (g <= 0 ? 'punktgleich mit dem ' + (rel ? 'Relegationsplatz' : 'rettenden Platz')
          : pkt(g) + (rel ? ' zur Relegation' : ' zum Klassenerhalt'));
      }
    }
    return platz + 'wir kämpfen weiter!';
  }
  /* Mittelfeld: Abstand nach oben (Aufstieg/Relegation) oder Polster nach unten. */
  var oben = null, unten = null;
  for (i = e - 1; i >= 1; i--) if (/^(Aufstieg|Relegation ↑)$/.test(zone(i))) { oben = i; break; }
  for (i = e + 1; i <= TB_MAX; i++) if (/^(Abstieg|Relegation ↓)$/.test(zone(i)) && String(v['tbName' + i] || '').trim()) { unten = i; break; }
  if (oben && eigen != null && plus(oben) != null && plus(oben) - eigen <= 4) {
    var go = plus(oben) - eigen;
    var was = zone(oben) === 'Aufstieg' ? 'dem Aufstiegsplatz' : 'der Relegation';
    return platz + (go === 0 ? 'punktgleich mit ' + was : pkt(go) + ' hinter ' + was);
  }
  if (unten && eigen != null && plus(unten) != null && eigen - plus(unten) <= 4) {
    var gu = eigen - plus(unten);
    return platz + (gu === 0 ? 'punktgleich mit der Abstiegszone' : pkt(gu) + ' Polster nach unten');
  }
  /* Untere Hälfte ohne Abstiegszone (unterste Liga): einfach den Stand. */
  var n = 0;
  for (i = 1; i <= TB_MAX; i++) if (String(v['tbName' + i] || '').trim()) n++;
  if (e > n / 2) return platz + v['tbPkt' + e] + ' Punkte';
  return platz + 'solides Mittelfeld';
}

/* ---------- Karussell: alle Mannschaften in einem Beitrag ----------
   Die Tabellen werden am Ende jeder Halbrunde gemeinsam gepostet (Jans
   Vorgabe), deshalb ist das Karussell der normale Weg: In Schritt 3 stehen
   alle Mannschaften untereinander, ein Tipp zeigt ihr Bild in der Vorschau,
   in Schritt 4 ist „Karussell erstellen“ der Hauptknopf. Reihenfolge laut
   Jan: Herren 1, 2, 3, dann U19 1 und 2. Die beiden U19 spielen in derselben
   Gruppe: gleiche Tabelle, jeweils die eigene Zeile hervorgehoben. */
var TB_REIHENFOLGE = ['SV Hohentengen', 'SV Hohentengen 2', 'SV Hohentengen 3', 'SV Hohentengen U19', 'SV Hohentengen U19 2'];
function tbKarussellTabellen() {
  return tbTabellen().filter(function (t) { return TB_REIHENFOLGE.indexOf(t.team) > -1; })
    .sort(function (a, b) { return TB_REIHENFOLGE.indexOf(a.team) - TB_REIHENFOLGE.indexOf(b.team); });
}
function tbKarussellOffen(tabs) {
  return tabs.filter(function (t) { return !(t.halbrunde && t.halbrunde.fertig); });
}
/* Karussell-Ablauf, sobald die automatischen Tabellen da sind. Ohne sie
   (oder als Notlösung) bleibt der Weg über Einfügen und eigene Eingaben. */
function tbKarussellModus() {
  return state.occasion === 'tabelle' && tbKarussellTabellen().length > 1;
}
/* „SV Hohentengen U19 2“ → „U19 2“, „SV Hohentengen“ → „Herren 1“. */
function tbKurz(team) {
  var r = String(team || '').replace(/^SV Hohentengen\s*/, '');
  if (/^U19/.test(r)) return r === 'U19' ? 'U19 1' : r;
  return 'Herren ' + (r || '1');
}

/* Werte einer Tabelle für die Felder, ohne sie zu setzen. Hat die Gruppe
   mehr als zehn Mannschaften, kommt ein Ausschnitt mit der eigenen. */
function tbWerte(t) {
  var z = t.zeilen, ab = 0, w = {};
  if (z.length > TB_MAX && t.eigen) {
    var i = 0;
    for (var k = 0; k < z.length; k++) if (Number(z[k].pl) === Number(t.eigen)) i = k;
    ab = Math.max(0, Math.min(z.length - TB_MAX, i - Math.floor(TB_MAX / 2)));
  }
  z = z.slice(ab, ab + TB_MAX);
  /* Hervorgehoben wird nach Zeile (data-mark-if="tbEigen=3" ist die dritte
     Zeile im Layout); bis zehn Mannschaften ist das zugleich der Platz. */
  var zeile = '';
  for (var n = 1; n <= TB_MAX; n++) {
    var r = z[n - 1];
    if (r && t.eigen && Number(r.pl) === Number(t.eigen)) zeile = String(n);
    w['tbPl' + n] = r ? r.pl : String(n);
    w['tbName' + n] = r ? r.name : '';
    w['tbSp' + n] = r ? r.sp : '';
    w['tbPkt' + n] = r ? r.pkt : '';
    w['tbZone' + n] = r && r.zone ? r.zone : '';
  }
  if (t.liga) w.tbLiga = t.liga;
  w.tbAnzahl = t.zeilen.length > TB_MAX ? String(t.zeilen.length) : '';
  w.tbEigen = zeile;
  w.tbStand = isoDate(new Date());
  w.tbFazit = '';
  return w;
}
function tbUebernehmen(occ, t) {
  var w = tbWerte(t);
  Object.keys(w).forEach(function (k) {
    /* Fazit nur leeren, wenn eine andere Mannschaft kommt. */
    if (k === 'tbFazit' && t.team && state.values['spTabelle'] === t.team) return;
    spSetze(k, occ, w[k]);
  });
  if (t.team) state.values['spTabelle'] = t.team;
}

/* Eigene Änderungen je Mannschaft (Fazit, korrigierte Zeilen) merken, damit
   sie beim Blättern und im Karussell erhalten bleiben. Kommt ein neuer
   click-TT-Stand, gelten wieder die frischen Zahlen. */
var TB_FELD_RE = /^tb(Pl|Name|Sp|Pkt|Zone)\d+$|^tb(Liga|Stand|Fazit|Eigen|Anzahl)$/;
function tbAnpassungen() {
  var a = state.values.karussellAnpassungen;
  var stand = spielplanAuto ? spielplanAuto.tabStand : '';
  if (!a || typeof a !== 'object' || a.stand !== stand) a = state.values.karussellAnpassungen = { stand: stand, teams: {} };
  return a.teams;
}
function tbAktuelleWerte() {
  var w = {};
  Object.keys(state.values).forEach(function (k) { if (TB_FELD_RE.test(k)) w[k] = state.values[k]; });
  return w;
}
/* Aktuelle Folie sichern – nur, was vom click-TT-Stand abweicht. */
function tbFolieSichern() {
  var team = state.values['spTabelle'];
  var t = tbKarussellTabellen().filter(function (x) { return x.team === team; })[0];
  if (!t) return;
  var frisch = tbWerte(t), jetzt = tbAktuelleWerte(), diff = {};
  Object.keys(jetzt).forEach(function (k) {
    if (k !== 'tbStand' && String(jetzt[k] || '') !== String(frisch[k] || '')) diff[k] = jetzt[k];
  });
  var a = tbAnpassungen();
  if (Object.keys(diff).length) a[team] = diff; else delete a[team];
}
/* Werte einer Folie: click-TT plus eigene Änderungen. */
function tbFolienWerte(t) {
  var w = tbWerte(t), eigene = tbAnpassungen()[t.team] || {};
  Object.keys(eigene).forEach(function (k) { w[k] = eigene[k]; });
  return w;
}
function tbFolieLaden(t) {
  var w = tbFolienWerte(t);
  Object.keys(w).forEach(function (k) { spSetze(k, 'tabelle', w[k]); });
  state.values['spTabelle'] = t.team;
}
function tbFolieGeaendert(team) {
  var a = tbAnpassungen()[team];
  return !!a && Object.keys(a).some(function (k) { return k !== 'tbFazit'; });
}
/* Zu einer anderen Mannschaft blättern. */
function tbWechsel(team) {
  var t = tbKarussellTabellen().filter(function (x) { return x.team === team; })[0];
  if (!t || state.values['spTabelle'] === team) return;
  tbFolieSichern();
  tbFolieLaden(t);
  persist();
  buildFields();
  paintNow();
}
function tbFolieIndex() {
  var tabs = tbKarussellTabellen();
  for (var i = 0; i < tabs.length; i++) if (tabs[i].team === state.values['spTabelle']) return i;
  return 0;
}

/* ---------- Entsperr-Datum ----------
   Aus den offenen Begegnungen der Gruppen-Spielpläne (spielplan.json,
   „offen“): Am Tag nach dem letzten offenen Spiel ist die Halbrunde laut
   Plan durch. Fehlen Termine, gibt es kein Datum. */
function tbLetztesOffenes(offen) {
  var letzt = '', ohne = false;
  offen.forEach(function (t) {
    if (!t.offen) { ohne = true; return; }
    t.offen.forEach(function (s) { if (!s.datum) ohne = true; else if (s.datum > letzt) letzt = s.datum; });
  });
  return { datum: letzt, ohneTermin: ohne };
}
function tbFreiAb(offen) {
  var l = tbLetztesOffenes(offen);
  if (!l.datum || l.ohneTermin) return null;
  var d = parseIsoDate(l.datum);
  if (!d) return null;
  var frei = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  var heute = new Date(HEUTE.getFullYear(), HEUTE.getMonth(), HEUTE.getDate());
  if (frei <= heute) return { kopf: 'Frei, sobald alle Ergebnisse in click-TT stehen',
    text: 'Laut Spielplan sind alle Spiele der Halbrunde gespielt.' };
  return { kopf: 'Gesperrt bis voraussichtlich ' + fmtTag(frei),
    text: 'Laut Spielplan wird das letzte Spiel der Halbrunde am ' + fmtTag(d) + ' gespielt.' };
}

/* Hauptknopf „Karussell erstellen“, ganz oben in den Export-Knöpfen. Die
   anderen Knöpfe beziehen sich dann auf das gerade gezeigte Bild. */
var TB_KNOPF_TEXTE = null;
function tbKarussellKnopf() {
  var btns = document.getElementById('btns');
  var one = document.getElementById('save-one');
  var vid = document.getElementById('save-video');
  if (!btns || !one) return;
  if (!TB_KNOPF_TEXTE) {
    TB_KNOPF_TEXTE = { oneT: one.querySelector('.xb-t').textContent,
      vidS: vid ? vid.querySelector('.xb-s').textContent : '' };
  }
  var btn = document.getElementById('save-karussell');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'save-karussell';
    btn.className = 'primary xb';
    btn.innerHTML = '<span class="xb-t"></span><span class="xb-s"></span>';
    btns.insertBefore(btn, btns.firstChild);
    btn.addEventListener('click', tbKarussellErstellen);
  }
  var modus = tbKarussellModus();
  var tabs = tbKarussellTabellen();
  btn.hidden = !modus;
  one.classList.toggle('primary', !modus);
  one.classList.toggle('ghost', modus);
  /* Tabellen gehen als Karussell raus, „Alle Formate“ braucht es dafür nicht. */
  var pack = document.getElementById('save-pack');
  if (state.occasion === 'tabelle') {
    pack.hidden = true;
    document.getElementById('pack-h').hidden = true;
  }
  if (modus) {
    var i = tbFolieIndex(), name = tbKurz(tabs[i] && tabs[i].team);
    var a4 = state.format === 'a4';
    btn.disabled = !a4 && !!tbKarussellOffen(tabs).length;
    btn.querySelector('.xb-t').textContent = a4 ? 'Alle ' + tabs.length + ' Tabellen als A4' : 'Karussell erstellen';
    btn.querySelector('.xb-s').textContent = a4
      ? (a4Datei() === 'pdf' ? 'Ein PDF mit ' + tabs.length + ' Seiten' : 'Ein A4-Blatt je Mannschaft') + ', aktueller Stand – zum Ausdrucken'
      : tabs.length + ' Bilder in der richtigen Reihenfolge, dazu der Beitragstext – in Instagram alle auswählen';
    one.querySelector('.xb-t').textContent = 'Nur dieses Bild';
    one.querySelector('.xb-s').textContent = 'Bild ' + (i + 1) + ': ' + name;
    if (vid) vid.querySelector('.xb-s').textContent = 'Bild ' + (i + 1) + ' (' + name + ') als MP4 – braucht etwas länger';
  } else {
    one.querySelector('.xb-t').textContent = TB_KNOPF_TEXTE.oneT;
    if (vid) vid.querySelector('.xb-s').textContent = TB_KNOPF_TEXTE.vidS;
  }
}
function tbKarussellErstellen() {
  var btn = document.getElementById('save-karussell');
  var occ = 'tabelle', fmt = state.format, design = state.design;
  var tabs = tbKarussellTabellen();
  var a4 = fmt === 'a4';
  if (!a4 && tbKarussellOffen(tabs).length) return;
  tbFolieSichern();
  var zurueck = tabs[tbFolieIndex()];
  busy(btn, true, 'Erzeuge …');
  if (typeof layoutSperren === 'function') layoutSperren();
  var p = progress(tabs.length, null, btn);
  var files = [], zeilen = [];
  tabs.reduce(function (prev, t, i) {
    return prev.then(function () {
      p.step(i + 1, tbKurz(t.team));
      tbFolieLaden(t);
      var v = resolved(occ);
      zeilen.push('🏓 ' + tbKurz(t.team) + ' (' + t.liga.replace(/ /g, ' ') + '): ' + v.tbFazitText);
      paintAll();
      return renderFile(occ, fmt, design).then(function (f) {
        if (f) files.push(new File([f], f.name.replace(/\.png$/, '-' + (i + 1) + '-' + slug(tbKurz(t.team)) + '.png'), { type: f.type }));
        p.doneStep(i + 1);
      });
    });
  }, Promise.resolve())
    .then(function () {
      p.end();
      if (a4) return deliver(files);
      var runde = tabs[0].halbrunde ? tabs[0].halbrunde.runde : '';
      var text = ['Unsere Tabellen zum Ende der ' + runde + '!', ''].concat(zeilen);
      var tags = String(resolved(occ).hashtags || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean).join(' ');
      if (tags) text.push('', tags);
      return deliver(files, text.join('\n'));
    })
    .catch(fail)
    .then(function () {
      p.end();
      if (zurueck) tbFolieLaden(zurueck);
      persist();
      paintAll();
      if (typeof layoutFreigeben === 'function') layoutFreigeben();
      busy(btn, false);
      tbKarussellKnopf();
    });
}

/* Blättern unter der Vorschau: „‹ Bild 2 von 5 · Herren 2 ›“ und eine
   Leiste mit allen Mannschaften. */
function tbNavZeigen() {
  var nav = document.getElementById('tb-nav');
  if (!nav) {
    nav = document.createElement('div');
    nav.id = 'tb-nav';
    nav.className = 'tb-nav';
    frame.parentNode.insertBefore(nav, frame.nextSibling);
  }
  var tabs = tbKarussellTabellen();
  nav.hidden = !tbKarussellModus();
  if (nav.hidden) return;
  var i = tbFolieIndex();
  nav.innerHTML = '';
  var zeile = document.createElement('div');
  zeile.className = 'tb-nav-z';
  function pfeil(txt, ziel, label) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tb-pf';
    b.textContent = txt;
    b.setAttribute('aria-label', label);
    b.disabled = ziel < 0 || ziel >= tabs.length;
    b.addEventListener('click', function () { tbWechsel(tabs[ziel].team); });
    return b;
  }
  var mitte = document.createElement('div');
  mitte.className = 'tb-nav-t';
  mitte.textContent = 'Bild ' + (i + 1) + ' von ' + tabs.length + ' · ' + tbKurz(tabs[i].team);
  zeile.appendChild(pfeil('‹', i - 1, 'Voriges Bild'));
  zeile.appendChild(mitte);
  zeile.appendChild(pfeil('›', i + 1, 'Nächstes Bild'));
  nav.appendChild(zeile);
  var chips = document.createElement('div');
  chips.className = 'tb-chips';
  tabs.forEach(function (t, k) {
    var c = document.createElement('button');
    c.type = 'button';
    c.className = 'tb-chip';
    c.setAttribute('aria-pressed', String(k === i));
    c.textContent = (k + 1) + ' · ' + tbKurz(t.team);
    c.addEventListener('click', function () { tbWechsel(t.team); });
    chips.appendChild(c);
  });
  nav.appendChild(chips);
}

/* In Schritt 3/4: Export-Knöpfe nur bei fertiger Halbrunde, sonst ein
   Hinweis an ihrer Stelle. */
function tbSperreAnwenden() {
  var btns = document.getElementById('btns');
  if (!btns) return;
  var box = document.getElementById('tb-sperre');
  var h = state.occasion === 'tabelle' ? tbHalbrundeAusFeldern('tabelle') : { fertig: true };
  /* Jans Vorgabe: Tabellen gibt es nur gemeinsam am Ende der Halbrunde –
     solange eine Mannschaft (laut click-TT) noch Spiele offen hat, ist
     auch jede einzelne Tabelle gesperrt. */
  var offen = state.occasion === 'tabelle' ? tbKarussellOffen(tbKarussellTabellen()) : [];
  var zu = !h || !h.fertig || offen.length > 0;
  /* Jans Wunsch: als A4-Aushang gehen die Tabellen jederzeit, mit dem
     aktuellen Stand. Gesperrt sind nur Story und Beiträge. */
  if (state.format === 'a4') zu = false;
  if (tbKarussellModus()) tbFolieSichern();
  tbKarussellKnopf();
  tbNavZeigen();
  btns.hidden = zu;
  hintEl.hidden = zu;
  if (!zu) { if (box) box.hidden = true; return; }
  if (!box) {
    box = document.createElement('div');
    box.id = 'tb-sperre';
    box.className = 'tb-sperre';
    btns.parentNode.insertBefore(box, btns);
  }
  box.hidden = false;
  tbSperreFuellen(box, offen.length ? offen : null, h);
}
/* Text des Sperr-Hinweises: Überschrift mit Datum, dann was noch fehlt. */
function tbSperreFuellen(box, offen, h) {
  box.innerHTML = '';
  var kopf = document.createElement('b');
  kopf.className = 'tb-sp-k';
  var text = document.createElement('div');
  if (offen) {
    var frei = tbFreiAb(offen);
    kopf.textContent = '🔒 ' + (frei ? frei.kopf : 'Noch gesperrt');
    text.textContent = (frei ? frei.text + ' ' : '') + tbOffenText(offen)
      + ' Als A4-Aushang (Schritt 2) geht es schon jetzt.';
  } else {
    kopf.textContent = '🔒 Noch gesperrt';
    text.textContent = tbHalbrundeText(h);
  }
  box.appendChild(kopf);
  box.appendChild(text);
}
function tbOffenText(offen) {
  var runde = offen[0] && offen[0].halbrunde ? offen[0].halbrunde.runde : 'Halbrunde';
  return 'Die Tabellen werden gemeinsam am Ende der ' + runde + ' gepostet. Noch nicht fertig: '
    + offen.map(function (t) {
      var n = t.halbrunde ? t.halbrunde.offen : 0;
      return tbKurz(t.team) + (n ? ' (' + (n === 1 ? '1 Spiel' : n + ' Spiele') + ')' : '');
    }).join(', ') + '.';
}

/* Beim Wählen des Anlasses: einmal die erste Tabelle holen (im Karussell
   Herren 1). Danach bleibt, was man gewählt oder geändert hat. */
function tbVorbereiten(occ) {
  if (occ !== 'tabelle' || state.values['spTabelle']) return false;
  var kar = tbKarussellTabellen();
  if (kar.length > 1) { tbFolieLaden(kar[0]); return true; }
  var alle = tbTabellen();
  var t = alle.filter(function (x) { return x.halbrunde && x.halbrunde.fertig; })[0] || alle[0];
  if (!t) return false;
  tbUebernehmen(occ, t);
  return true;
}

/* Kopierte Tabelle lesen (click-TT, myTischtennis). Browser trennen Zellen
   mal mit Tabs, mal mit Zeilenumbrüchen – deshalb wird auf Wortebene
   gesucht: Rang, Name, dann Begegnungen, S, U, N, Spiele, +/-, Punkte.
   Ohne S/U/N (manche Ansichten) geht es auch. */
function tabelleLesen(text) {
  var w = String(text || '').replace(/ /g, ' ').split(/\s+/).filter(Boolean);
  var out = [], i = 0;
  function zahl(x) { return /^\d{1,3}$/.test(x || ''); }
  function stand(x) { return /^\d{1,4}:\d{1,4}$/.test(x || ''); }
  function diff(x) { return /^[+\-−±]?\d{1,4}$/.test(x || ''); }
  while (i < w.length) {
    if (!zahl(w[i]) || Number(w[i]) < 1 || Number(w[i]) > 30) { i++; continue; }
    var j = i + 1, name = [];
    while (j < w.length && !(zahl(w[j]) && name.length)) { if (stand(w[j])) break; name.push(w[j]); j++; }
    if (!name.length || !zahl(w[j])) { i++; continue; }
    /* Zahl im Vereinsnamen („TV Isny 46“): vor dem ersten Stand stehen sonst
       genau vier Zahlen (Begegnungen, S, U, N) oder eine (Begegnungen). */
    var vor = 0;
    while (zahl(w[j + vor])) vor++;
    if ((vor === 5 || vor === 2) && stand(w[j + vor])) { name.push(w[j]); j++; }
    var sp = w[j];
    /* Ende der Zeile: die nächsten beiden Stände (Spiele, Punkte). */
    var k = j + 1, staende = [];
    while (k < w.length && k <= j + 7) {
      if (stand(w[k])) { staende.push(k); if (staende.length === 2) break; }
      else if (!zahl(w[k]) && !diff(w[k])) break;
      k++;
    }
    if (!staende.length) { i++; continue; }
    var pkt = w[staende[staende.length - 1]];
    var nm = name.join(' ');
    if (/^(Rang|Platz|Mannschaft|Pl\.?)$/i.test(nm)) { i++; continue; }
    out.push({ pl: w[i], name: nm, sp: sp, pkt: pkt });
    i = staende[staende.length - 1] + 1;
  }
  return out;
}

/* Schritt 3 im Karussell: alle Mannschaften untereinander, je mit Stand
   der Halbrunde, Platz und Fazit. Ein Tipp zeigt das Bild in der Vorschau. */
function tbKartenBlock(box) {
  var tabs = tbKarussellTabellen();
  var aktiv = tbFolieIndex();
  box.firstChild.textContent = 'Die ' + tabs.length + ' Bilder des Karussells';
  var offen = tbKarussellOffen(tabs);
  if (offen.length && state.format !== 'a4') {
    var sperre = document.createElement('div');
    sperre.className = 'tb-sperre tb-sperre-p';
    tbSperreFuellen(sperre, offen);
    box.appendChild(sperre);
  } else if (offen.length) {
    var a4h = document.createElement('div');
    a4h.className = 'f-note';
    a4h.textContent = 'Die Halbrunde läuft noch – als A4-Aushang geht es trotzdem, mit dem aktuellen Stand. Für Instagram sind die Tabellen bis zum Ende der Halbrunde gesperrt.';
    box.appendChild(a4h);
  }
  var liste = document.createElement('div');
  liste.className = 'tb-karten';
  tabs.forEach(function (t, i) {
    var w = tbFolienWerte(t);
    var karte = document.createElement('div');
    karte.className = 'tb-karte';
    karte.setAttribute('aria-current', String(i === aktiv));
    var nr = document.createElement('div');
    nr.className = 'tb-nr';
    nr.textContent = String(i + 1);
    var kopf = document.createElement('button');
    kopf.type = 'button';
    kopf.className = 'tb-k';
    var titel = document.createElement('span');
    titel.className = 'tb-t';
    titel.textContent = tbKurz(t.team);
    var hr = t.halbrunde;
    var status = document.createElement('span');
    status.className = 'tb-st' + (hr && hr.fertig ? ' ok' : '');
    status.textContent = hr && hr.fertig ? '✓ ' + hr.runde + ' fertig'
      : hr ? 'noch ' + hr.offen + (hr.offen === 1 ? ' Spiel' : ' Spiele') : '';
    var unter = document.createElement('span');
    unter.className = 'tb-u';
    unter.textContent = t.liga.replace(/\u00a0/g, ' ') + (t.eigen ? ' · Platz ' + t.eigen : '')
      + (i === aktiv ? ' · in der Vorschau' : '');
    kopf.appendChild(titel); kopf.appendChild(status); kopf.appendChild(unter);
    kopf.addEventListener('click', function () { tbWechsel(t.team); });
    var lab = document.createElement('label');
    lab.className = 'tb-fl';
    lab.textContent = 'Fazit';
    var inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'tb-fazit';
    inp.maxLength = 48;
    inp.setAttribute('data-team', t.team);
    inp.id = 'tb-fazit-' + i;
    lab.setAttribute('for', inp.id);
    inp.value = w.tbFazit || '';
    inp.placeholder = tbFazitAuto(w) || 'Kurzes Fazit';
    /* Wer in das Fazit einer anderen Mannschaft tippt, sieht gleich ihr Bild. */
    inp.addEventListener('focus', function () {
      if (state.values['spTabelle'] === t.team) return;
      tbWechsel(t.team);
      var neu = document.querySelector('.tb-fazit[data-team="' + t.team + '"]');
      if (neu) { neu.focus(); neu.setSelectionRange(neu.value.length, neu.value.length); }
    });
    inp.addEventListener('input', function () {
      if (state.values['spTabelle'] !== t.team) return;
      setValue(fieldById('tbFazit'), 'tabelle', inp.value);
      schedulePaint();
    });
    inp.addEventListener('blur', function () { if (paintTimer) paintNow(); persist(); });
    var hilfe = document.createElement('div');
    hilfe.className = 'f-note';
    hilfe.textContent = 'Leer lassen für den Vorschlag (grau).';
    var body = document.createElement('div');
    body.className = 'tb-b';
    body.appendChild(kopf); body.appendChild(lab); body.appendChild(inp);
    if (i === aktiv) body.appendChild(hilfe);
    if (tbFolieGeaendert(t.team)) {
      var ge = document.createElement('button');
      ge.type = 'button';
      ge.className = 'tb-reset';
      ge.textContent = 'Von Hand geändert · auf click-TT-Stand zurücksetzen';
      ge.addEventListener('click', function () {
        var a = tbAnpassungen(), fz = a[t.team] && a[t.team].tbFazit;
        delete a[t.team];
        if (fz) a[t.team] = { tbFazit: fz };
        state.values['spTabelle'] = '';
        tbWechsel(t.team);
      });
      body.appendChild(ge);
    }
    karte.appendChild(nr); karte.appendChild(body);
    liste.appendChild(karte);
  });
  box.appendChild(liste);
  var quelle = document.createElement('div');
  quelle.className = 'f-note sp-quelle';
  var beta = document.createElement('span');
  beta.className = 'beta';
  beta.textContent = 'Beta';
  quelle.appendChild(beta);
  quelle.appendChild(document.createTextNode(' Automatisch aus click-TT geladen'
    + (spielplanAuto.tabStand ? ', Stand ' + spStandText(spielplanAuto.tabStand) : '') + '. Bitte vor dem Posten kurz prüfen.'));
  box.appendChild(quelle);
}

function tabelleBlock(box, fertig) {
  var occ = 'tabelle';
  if (tbKarussellModus()) { tbKartenBlock(box); return; }
  box.firstChild.textContent = 'Aus click-TT';
  var tabs = tbTabellen();
  var quelle = document.createElement('div');
  quelle.className = 'f-note sp-quelle';
  if (tabs.length) {
    var sel = document.createElement('select');
    sel.className = 'sp-sel';
    var o0 = document.createElement('option');
    o0.value = '';
    o0.textContent = 'Mannschaft auswählen …';
    sel.appendChild(o0);
    tabs.forEach(function (t, i) {
      var o = document.createElement('option');
      o.value = String(i);
      var hr = t.halbrunde;
      o.textContent = t.team + ' · ' + t.liga + (t.eigen ? ' · Platz ' + t.eigen : '')
        + (hr && hr.fertig ? ' · ' + hr.runde + ' fertig' : hr ? ' · noch ' + hr.offen + (hr.offen === 1 ? ' Spiel' : ' Spiele') : '');
      if (state.values['spTabelle'] === t.team) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () {
      if (sel.value === '') return;
      var t = tabs[Number(sel.value)];
      tbUebernehmen(occ, t);
      fertig('Tabelle von ' + t.team + ' übernommen.');
    });
    box.appendChild(sel);
    var beta = document.createElement('span');
    beta.className = 'beta';
    beta.textContent = 'Beta';
    quelle.appendChild(beta);
    quelle.appendChild(document.createTextNode(' Automatisch aus click-TT geladen'
      + (spielplanAuto.tabStand ? ', Stand ' + spStandText(spielplanAuto.tabStand) : '') + '. Bitte vor dem Posten kurz prüfen.'));
  } else {
    quelle.textContent = spielplanAutoFehler || spielplanAuto
      ? 'Die automatische Tabelle (Beta) ist gerade nicht da. Du kannst sie unten einfügen – oder alles direkt eintragen.'
      : 'Die Tabelle lädt gerade aus click-TT …';
  }
  var msg = document.createElement('div');
  msg.className = 'f-note sp-msg';
  box.appendChild(msg);
  box.appendChild(quelle);

  var det = document.createElement('details');
  det.className = 'sp-ein';
  det.open = !tabs.length && !!(spielplanAutoFehler || spielplanAuto);
  var sum = document.createElement('summary');
  sum.textContent = 'Tabelle selbst einfügen';
  det.appendChild(sum);
  var hilfe = document.createElement('div');
  hilfe.className = 'f-note';
  hilfe.textContent = 'In click-TT oder myTischtennis die Tabelle der Gruppe öffnen, von Platz 1 bis zum letzten Platz markieren, kopieren und hier einfügen.';
  var ta = document.createElement('textarea');
  ta.className = 'sp-ta';
  ta.rows = 4;
  ta.placeholder = 'Hier einfügen …';
  var ok = document.createElement('button');
  ok.type = 'button';
  ok.className = 'ghost sp-b';
  ok.textContent = 'Tabelle übernehmen';
  var info = document.createElement('div');
  info.className = 'f-check';
  ok.addEventListener('click', function () {
    var zeilen = tabelleLesen(ta.value);
    if (zeilen.length < 2) {
      info.className = 'f-check warn';
      info.textContent = 'Darin habe ich keine Tabelle gefunden. Bitte alle Zeilen mit Platz, Mannschaft und Punkten kopieren.';
      return;
    }
    var eigen = null;
    zeilen.forEach(function (z) { if (!eigen && /hohentengen/i.test(z.name)) eigen = z.pl; });
    tbUebernehmen(occ, { zeilen: zeilen, eigen: eigen, liga: '', team: '' });
    fertig(zeilen.length + ' Plätze übernommen' + (eigen ? ', SV Hohentengen auf Platz ' + eigen + ' hervorgehoben.' : '.') + ' Liga bitte unten prüfen.');
  });
  det.appendChild(hilfe); det.appendChild(ta); det.appendChild(ok); det.appendChild(info);
  box.appendChild(det);
}

/* ---------- Spielerbilanzen ----------
   Anlass „Spielerbilanzen“ (nur A4, zum Aushängen, Jans Wunsch): je
   Mannschaft die Bilanzen der Spieler aus click-TT – Rang, Q-TTR, Einsätze,
   Bilanz je Position, gesamt und Siegquote, darunter alle Doppel und die
   Summe der Mannschaft. Ersatzspieler (Rang aus einer anderen Mannschaft)
   stehen grau unter einem Strich, Spieler ohne Einsatz fallen weg.
   Die Daten kommen mit dem automatischen Spielplan (spielplan.json,
   Schlüssel „bilanzen“, je Mannschaft und Halbrunde) oder werden in
   Schritt 3 aus click-TT eingefügt; Eingefügtes hat Vorrang.
   Zeitraum: Hinrunde, Rückrunde oder die ganze Saison (beide Halbrunden
   zusammengezählt); ohne Wahl die laufende Halbrunde. Wahlweise steht die
   Tabelle der Gruppe mit auf dem Blatt (Werte wie im Anlass „Tabellen“).
   Im Layout: data-liste / data-zeile / data-wert (Zeilen aus bzListe),
   data-spalte (Spalten, die wegfallen können), data-schrumpf (wird kleiner
   gesetzt, bis alles auf das Blatt passt). */
var BZ_RUNDEN = ['Hinrunde', 'Rückrunde', 'Saison'];
var BZ_HR = { Hinrunde: 'vorrunde', 'Rückrunde': 'rueckrunde' };

function bzAuto() { return spielplanAuto && spielplanAuto.bilanzen ? spielplanAuto.bilanzen : []; }
function bzEingefuegt() {
  var e = state.values.bzEingefuegt;
  return e && typeof e === 'object' ? e : {};
}
/* Rohdaten einer Mannschaft und Halbrunde (vorrunde/rueckrunde). */
function bzRoh(team, hr) {
  var e = bzEingefuegt()[team];
  if (e && e[hr]) return e[hr];
  return bzAuto().filter(function (b) { return tbTeamName(b.mannschaft) === team && b.halbrunde === hr; })[0] || null;
}
function bzGespielt(b) { return !!b && (b.spieler || []).some(function (s) { return s.einsaetze > 0; }); }
/* Ohne Wahl: die laufende Halbrunde (Rückrunde, sobald dort jemand gespielt hat). */
function bzRundeAuto(team) { return bzGespielt(bzRoh(team, 'rueckrunde')) ? 'Rückrunde' : 'Hinrunde'; }
function bzRunde(team, wahl) { return BZ_RUNDEN.indexOf(wahl) > -1 ? wahl : bzRundeAuto(team); }
/* „SV Hohentengen U19 2“ → 2: Ränge 2.x gehören zu dieser Mannschaft. */
function bzTeamNr(team) { var m = /\s(\d)$/.exec(String(team || '')); return m ? Number(m[1]) : 1; }

/* „Frank, Daniel-Johannes“ → „Daniel-Johannes Frank“ bzw. kurz „D.-J. Frank“. */
function bzName(n) {
  var t = String(n || '').split(',');
  return t.length > 1 ? t.slice(1).join(',').trim() + ' ' + t[0].trim() : String(n || '');
}
function bzKurzName(n) {
  var t = String(n || '').split(',');
  if (t.length < 2) return String(n || '');
  var vor = t.slice(1).join(',').trim().split(/\s+/).map(function (w) {
    return w.split('-').map(function (x) { return x ? x.charAt(0) + '.' : ''; }).join('-');
  }).join(' ');
  return (vor ? vor + ' ' : '') + t[0].trim();
}
function bzSN(x) { var m = /^(\d+):(\d+)$/.exec(String(x || '').trim()); return m ? [Number(m[1]), Number(m[2])] : null; }
function bzPlus(a, b) {
  var x = bzSN(a), y = bzSN(b);
  if (!x) return y ? String(b) : '';
  if (!y) return String(a);
  return (x[0] + y[0]) + ':' + (x[1] + y[1]);
}
function bzQuote(x) {
  var p = bzSN(x);
  return p && p[0] + p[1] ? Math.round(p[0] * 100 / (p[0] + p[1])) + ' %' : '';
}
function bzPositiv(x) { var p = bzSN(x); return !!p && p[0] > p[1]; }
function bzRangWert(r) { var m = /^(\d+)\.(\d+)$/.exec(String(r || '')); return m ? Number(m[1]) * 100 + Number(m[2]) : 9999; }

/* Saison: Hin- und Rückrunde zusammenzählen. Rang und Q-TTR vom neueren Stand. */
function bzZusammen(a, b) {
  if (!a || !b) return a || b;
  var n = Math.max(a.positionen || 0, b.positionen || 0), spieler = {}, liste = [];
  [a, b].forEach(function (x) {
    (x.spieler || []).forEach(function (s) {
      var z = spieler[s.name];
      if (!z) { z = spieler[s.name] = { name: s.name, einsaetze: 0, einzel: 0, pos: [], gesamt: '' }; liste.push(z); }
      z.rang = s.rang;
      if (s.qttr) z.qttr = s.qttr;
      z.einsaetze += s.einsaetze || 0;
      z.einzel += s.einzel || 0;
      for (var i = 0; i < n; i++) z.pos[i] = bzPlus(z.pos[i], (s.pos || [])[i]);
      z.gesamt = bzPlus(z.gesamt, s.gesamt);
    });
  });
  var dop = {}, dl = [];
  [a, b].forEach(function (x) {
    (x.doppel || []).forEach(function (d) {
      var z = dop[d.paar];
      if (!z) { z = dop[d.paar] = { paar: d.paar, anzahl: 0, bilanz: '' }; dl.push(z); }
      z.anzahl += d.anzahl || 0;
      z.bilanz = bzPlus(z.bilanz, d.bilanz);
    });
  });
  dl.sort(function (x, y) { return y.anzahl - x.anzahl; });
  var su = {};
  ['einzel', 'doppel', 'gesamt'].forEach(function (k) { su[k] = bzPlus((a.summe || {})[k], (b.summe || {})[k]); });
  return { positionen: n, spieler: liste, doppel: dl, summe: su, liga: b.liga || a.liga, stand: b.stand || a.stand };
}

/* Was aufs Blatt kommt. */
function bzModell(team, wahl) {
  var runde = bzRunde(team, wahl);
  var roh = runde === 'Saison' ? bzZusammen(bzRoh(team, 'vorrunde'), bzRoh(team, 'rueckrunde')) : bzRoh(team, BZ_HR[runde]);
  var n = roh && roh.positionen ? roh.positionen : 6, nr = bzTeamNr(team);
  var sp = (roh ? roh.spieler || [] : []).filter(function (s) { return s.einsaetze > 0; })
    .sort(function (x, y) { return bzRangWert(x.rang) - bzRangWert(y.rang); });
  var stamm = 0, ersatz = 0;
  var spieler = sp.map(function (s) {
    var stil = [];
    if (Math.floor(bzRangWert(s.rang) / 100) !== nr) {
      stil.push('ersatz');
      if (!ersatz++ && stamm) stil.push('trenner');
    } else stamm++;
    if (bzPositiv(s.gesamt)) stil.push('plus');
    var z = { rang: s.rang, name: bzName(s.name), qttr: s.qttr || '–', eins: String(s.einsaetze),
      gesamt: s.gesamt || '', quote: bzQuote(s.gesamt), stil: stil };
    for (var i = 1; i <= 6; i++) z['p' + i] = (s.pos || [])[i - 1] || '';
    return z;
  });
  var doppel = (roh ? roh.doppel || [] : []).map(function (d) {
    return { paar: d.paar.split(' / ').map(bzKurzName).join(' / '), anzahl: String(d.anzahl || ''),
      bilanz: d.bilanz || '', quote: bzQuote(d.bilanz), stil: bzPositiv(d.bilanz) ? ['plus'] : [] };
  });
  /* Q-TTR-Spalte immer zeigen (Jans Wunsch): ohne Wert in click-TT steht „–“. */
  var aus = { qttr: false };
  /* Positionen ohne einen einzigen Wert (auch: eingefügt ohne Spalten) weglassen. */
  for (var k = 1; k <= 6; k++) aus['p' + k] = k > n || !sp.some(function (s) { return (s.pos || [])[k - 1]; });
  return { team: team, runde: runde, roh: !!roh, liga: roh && roh.liga ? tbLigaName(roh.liga) : '',
    stand: roh && roh.stand ? roh.stand : '', summe: roh ? roh.summe || {} : {},
    spieler: spieler, doppel: doppel, aus: aus };
}
function bzModellAusWerten(v) { return bzModell(v.bzTeam, v.bzRunde); }
function bzSaisonText() {
  if (spielplanAuto && spielplanAuto.saison) return spielplanAuto.saison;
  var j = HEUTE.getMonth() >= 7 ? HEUTE.getFullYear() : HEUTE.getFullYear() - 1;
  return j + '/' + String(j + 1).slice(2);
}
/* Kopfzeile: „Hinrunde 2026/27 · Stand So, 06.12.“ */
function bzKopfText(v) {
  var m = bzModellAusWerten(v);
  var stand = m.stand || (spielplanAuto && spielplanAuto.tabStand) || '';
  var d = stand ? new Date(stand) : null;
  var wann = d && !isNaN(d) ? ' · Stand ' + fmtTag(d) : '';
  return (m.runde === 'Saison' ? 'Saison ' : m.runde + ' ') + bzSaisonText() + wann;
}
function bzSummeText(v) {
  var m = bzModellAusWerten(v), s = m.summe, out = [];
  if (!m.spieler.length) return '';
  if (s.einzel) out.push('Einzel ' + s.einzel);
  if (s.doppel) out.push('Doppel ' + s.doppel);
  if (s.gesamt) out.push('Gesamt ' + s.gesamt);
  return out.join(' · ');
}
function bzLeerText(v) {
  var m = bzModellAusWerten(v);
  if (m.spieler.length) return '';
  if (!m.roh && !spielplanAuto) return 'Keine Bilanzen geladen. In Schritt 3 lassen sie sich aus click-TT einfügen.';
  return m.runde === 'Rückrunde' ? 'In der Rückrunde hat noch niemand gespielt.' : 'Noch keine Einsätze in diesem Zeitraum.';
}
/* Tabelle mit aufs Blatt: nur, wenn sie zur gewählten Mannschaft gehört. */
function bzTabelleDa(team) { return tbKarussellTabellen().some(function (t) { return t.team === team; }); }
function bzMitTabelle(v) {
  return v.bzMitTabelle === '1' && bzTabelleDa(v.bzTeam) && state.values.spTabelle === v.bzTeam ? '1' : '';
}
/* Tabellenwerte (gemeinsam mit dem Anlass „Tabellen“) auf die Mannschaft
   der Bilanz bringen – eigene Änderungen dort bleiben je Mannschaft erhalten. */
function bzTabelleAbgleichen() {
  var team = valueOf(fieldById('bzTeam'), 'bilanz');
  if (valueOf(fieldById('bzMitTabelle'), 'bilanz') !== '1' || state.values.spTabelle === team) return;
  var t = tbKarussellTabellen().filter(function (x) { return x.team === team; })[0];
  if (!t) return;
  tbFolieSichern();
  tbFolieLaden(t);
}

/* ---------- Zeilen aus Listen (data-liste) ----------
   data-liste="feld:schlüssel": Liste aus dem JSON eines (berechneten)
   Felds. Die erste Zeile mit data-zeile ist die Vorlage, je Eintrag wird
   sie kopiert; data-wert="x" bekommt den Wert x. Einträge mit stil: ['a']
   hängen an jedes Element mit data-stil-a dessen CSS an.
   data-spalten-fluss="2": Liste läuft spaltenweise in zwei Spalten.
   data-spalte="feld:x" blendet die Spalte aus, wenn aus.x gesetzt ist;
   data-liste-leer zeigt sich nur bei leerer Liste. */
function layoutListen(node, v) {
  var cache = {};
  function daten(ref) {
    var t = String(ref || '').split(':');
    if (!(t[0] in cache)) {
      try { cache[t[0]] = JSON.parse(v[t[0]] || 'null'); } catch (e) { cache[t[0]] = null; }
    }
    return { obj: cache[t[0]] || {}, key: t[1] };
  }
  Array.prototype.forEach.call(node.querySelectorAll('[data-liste]'), function (box) {
    var d = daten(box.getAttribute('data-liste'));
    var liste = d.obj[d.key] || [];
    var vorlage = null, alt = [];
    Array.prototype.forEach.call(box.children, function (c) {
      if (c.hasAttribute('data-gen')) alt.push(c);
      else if (!vorlage && c.hasAttribute('data-zeile')) vorlage = c;
    });
    if (!vorlage) return;
    if (!vorlage.hasAttribute('data-vorlage')) {
      vorlage.setAttribute('data-vorlage', '1');
      vorlage.setAttribute('data-display', vorlage.style.display || '');
    }
    vorlage.style.display = 'none';
    alt.forEach(function (c) { box.removeChild(c); });
    liste.forEach(function (item) {
      var r = vorlage.cloneNode(true);
      r.removeAttribute('data-vorlage');
      r.setAttribute('data-gen', '1');
      r.style.display = vorlage.getAttribute('data-display');
      Array.prototype.forEach.call(r.querySelectorAll('[data-wert]'), function (el) {
        var w = item[el.getAttribute('data-wert')];
        el.textContent = w == null ? '' : String(w);
      });
      (item.stil || []).forEach(function (s) {
        var a = 'data-stil-' + s;
        [r].concat(Array.prototype.slice.call(r.querySelectorAll('[' + a + ']'))).forEach(function (el) {
          if (el.hasAttribute(a)) el.style.cssText += ';' + el.getAttribute(a);
        });
      });
      box.appendChild(r);
    });
    var fluss = Number(box.getAttribute('data-spalten-fluss')) || 0;
    if (fluss) box.style.gridTemplateRows = 'repeat(' + Math.max(1, Math.ceil(liste.length / fluss)) + ', auto)';
  });
  Array.prototype.forEach.call(node.querySelectorAll('[data-liste-leer]'), function (el) {
    var d = daten(el.getAttribute('data-liste-leer'));
    el.style.display = (d.obj[d.key] || []).length ? 'none' : '';
  });
  Array.prototype.forEach.call(node.querySelectorAll('[data-spalte]'), function (el) {
    var d = daten(el.getAttribute('data-spalte'));
    el.style.display = d.obj.aus && d.obj.aus[d.key] ? 'none' : '';
  });
}
/* data-schrumpf-box: Passt der Inhalt nicht aufs Blatt, werden Schrift und
   Zeilenabstand der Teile mit data-schrumpf gleichmäßig kleiner, höchstens
   bis auf gut die Hälfte. */
function layoutSchrumpf(node) {
  var box = node.querySelector('[data-schrumpf-box]');
  if (!box) return;
  var teile = node.querySelectorAll('[data-schrumpf]');
  function apply(f) {
    Array.prototype.forEach.call(teile, function (t) {
      Array.prototype.forEach.call(t.querySelectorAll('*'), function (el) {
        if (el.style.fontSize) {
          if (!el.hasAttribute('data-bfs')) el.setAttribute('data-bfs', String(parseFloat(el.style.fontSize)));
          el.style.fontSize = (Number(el.getAttribute('data-bfs')) * f).toFixed(1) + 'px';
        }
        if (!el.hasAttribute('data-bpad')) {
          var pt = parseFloat(el.style.paddingTop) || 0, pb = parseFloat(el.style.paddingBottom) || 0;
          el.setAttribute('data-bpad', pt + ' ' + pb);
        }
        var p = el.getAttribute('data-bpad').split(' ');
        if (Number(p[0]) || Number(p[1])) {
          el.style.paddingTop = (Number(p[0]) * f).toFixed(1) + 'px';
          el.style.paddingBottom = (Number(p[1]) * f).toFixed(1) + 'px';
        }
      });
    });
  }
  var f = 1;
  apply(f);
  if (!box.isConnected || !box.clientHeight) return;
  /* Etwas Luft lassen (data-luft: Platzhalter, der mindestens so hoch
     bleiben soll): beim Rendern fällt die Schrift minimal anders aus. */
  var luft = box.querySelector('[data-luft]'), guard = 0;
  function zuViel() {
    return box.scrollHeight > box.clientHeight + 1 || (!!luft && luft.offsetHeight < Number(luft.getAttribute('data-luft')));
  }
  while (zuViel() && f > 0.52 && guard++ < 20) { f -= 0.03; apply(f); }
  fitLines(node);
}

/* ---------- Bilanzen einfügen ----------
   Aus click-TT (Mannschaftsportrait, Tabelle „Spielerbilanzen“) kopiert.
   Mit Tabulatoren (Chrome, Safari, Firefox kopieren Tabellen so) stehen die
   Positionen in ihren Spalten; ohne sie kommt nur die Gesamtbilanz mit. */
function bilanzLesen(text) {
  var zeilen = String(text || '').replace(/\r/g, '').replace(/ /g, ' ').split('\n');
  var n = 0, spieler = [], doppel = [], summe = {};
  zeilen.forEach(function (z) {
    if (/Einsätze/.test(z) && /gesamt/i.test(z)) {
      n = z.split('\t').filter(function (c) { return /^\s*\d\s*$/.test(c); }).length || n;
    }
  });
  zeilen.forEach(function (z) {
    var flach = z.replace(/\s+/g, ' ').trim();
    if (!flach) return;
    var m = /^(Einzel|Doppel|gesamt)\s+(\d+:\d+)$/i.exec(flach);
    if (m) { summe[m[1].toLowerCase()] = m[2]; return; }
    var c = z.split('\t').map(function (x) { return x.trim(); });
    if (/^\d+\.\d+\s/.test(flach)) {
      var name = String(c[1] || '').replace(/\s*\([^)]*\)\s*$/, '');
      if (c.length >= 6 && n && /^\d+\.\d+$/.test(c[0])) {
        spieler.push({ rang: c[0], name: name, einsaetze: Number(c[3]) || 0, einzel: Number(c[4]) || 0,
          pos: c.slice(5, 5 + n), gesamt: c[5 + n] || '' });
        return;
      }
      var f = /^(\d+\.\d+)\s+(.+?)\s+(\d+)(?:\s+\d+)?((?:\s+\d+:\d+)*)$/.exec(flach);
      if (!f) return;
      var b = f[4].trim() ? f[4].trim().split(' ') : [];
      spieler.push({ rang: f[1], name: f[2].replace(/\s*\([^)]*\)\s*$/, ''), einsaetze: Number(f[3]) || 0,
        einzel: 0, pos: [], gesamt: b.length ? b[b.length - 1] : '' });
      return;
    }
    var d = /^(.+? \/ .+?)\s+(\d+)\s+(\d+:\d+)$/.exec(flach);
    if (d) doppel.push({ paar: d[1].trim(), anzahl: Number(d[2]), bilanz: d[3] });
  });
  if (!spieler.length) return null;
  return { positionen: n || 6, spieler: spieler, doppel: doppel, summe: summe, stand: new Date().toISOString() };
}

/* Schritt 3: Mannschaft, Zeitraum, Tabelle dazu, Quelle und Einfügen. */
function bilanzBlock(box, fertig) {
  var occ = 'bilanz';
  bzTabelleAbgleichen();
  box.firstChild.textContent = 'Spielerbilanzen aus click-TT';
  var team = valueOf(fieldById('bzTeam'), occ), wahl = valueOf(fieldById('bzRunde'), occ);
  function zeile(titel) {
    var z = document.createElement('div');
    z.className = 'a4-datei bz-wahl';
    var l = document.createElement('span');
    l.className = 'a4-datei-l';
    l.textContent = titel;
    z.appendChild(l);
    box.appendChild(z);
    return z;
  }
  function knopf(z, text, an, fn, titel) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'a4-datei-b';
    b.textContent = text;
    if (titel) b.title = titel;
    b.setAttribute('aria-pressed', String(an));
    b.addEventListener('click', fn);
    z.appendChild(b);
  }
  var zt = zeile('Mannschaft');
  zt.classList.add('bz-teams');
  TB_REIHENFOLGE.forEach(function (t) {
    knopf(zt, tbKurz(t), t === team, function () {
      setValue(fieldById('bzTeam'), occ, t);
      bzTabelleAbgleichen();
      fertig('');
    });
  });
  var zr = zeile('Zeitraum');
  var auto = bzRundeAuto(team);
  BZ_RUNDEN.forEach(function (r) {
    var an = wahl ? wahl === r : r === auto;
    knopf(zr, r, an, function () {
      setValue(fieldById('bzRunde'), occ, r === auto ? '' : r);
      fertig('');
    }, r === auto ? 'Laufende Halbrunde' : '');
  });
  var m = bzModell(team, wahl);
  var hinweis = document.createElement('div');
  hinweis.className = 'f-note sp-msg';
  hinweis.textContent = m.runde === 'Saison' ? 'Saison: Hin- und Rückrunde zusammengezählt.'
    : (!wahl ? 'Ohne Wahl gilt die laufende Halbrunde.' : '');
  if (!m.spieler.length) hinweis.textContent = bzLeerText({ bzTeam: team, bzRunde: wahl });
  box.appendChild(hinweis);

  var lab = document.createElement('label');
  lab.className = 'bz-check';
  var cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = valueOf(fieldById('bzMitTabelle'), occ) === '1';
  var da = bzTabelleDa(team);
  cb.disabled = !da;
  cb.addEventListener('change', function () {
    setValue(fieldById('bzMitTabelle'), occ, cb.checked ? '1' : '');
    bzTabelleAbgleichen();
    fertig('');
  });
  lab.appendChild(cb);
  lab.appendChild(document.createTextNode(' Tabelle der Gruppe mit aufs Blatt'
    + (da ? ' (aktueller Stand)' : ' – für diese Mannschaft gerade keine Tabelle da')));
  box.appendChild(lab);

  var eig = (bzEingefuegt()[team] || {});
  var quelle = document.createElement('div');
  quelle.className = 'f-note sp-quelle';
  if (eig.vorrunde || eig.rueckrunde) {
    quelle.textContent = 'Für ' + tbKurz(team) + ' gilt die eingefügte Bilanz ('
      + [eig.vorrunde ? 'Hinrunde' : '', eig.rueckrunde ? 'Rückrunde' : ''].filter(Boolean).join(' und ') + '). ';
    var weg = document.createElement('button');
    weg.type = 'button';
    weg.className = 'tb-reset';
    weg.textContent = 'Eingefügte Bilanz verwerfen';
    weg.addEventListener('click', function () {
      var e = bzEingefuegt();
      delete e[team];
      state.values.bzEingefuegt = e;
      fertig('Eingefügte Bilanz von ' + tbKurz(team) + ' verworfen.');
    });
    quelle.appendChild(weg);
  } else if (bzAuto().length) {
    var beta = document.createElement('span');
    beta.className = 'beta';
    beta.textContent = 'Beta';
    quelle.appendChild(beta);
    quelle.appendChild(document.createTextNode(' Automatisch aus click-TT geladen'
      + (spielplanAuto.tabStand ? ', Stand ' + spStandText(spielplanAuto.tabStand) : '') + '. Bitte vor dem Ausdrucken kurz prüfen.'));
  } else {
    quelle.textContent = spielplanAutoFehler || spielplanAuto
      ? 'Die automatischen Bilanzen (Beta) sind gerade nicht da. Du kannst sie unten aus click-TT einfügen.'
      : 'Die Bilanzen laden gerade aus click-TT …';
  }
  box.appendChild(quelle);

  var det = document.createElement('details');
  det.className = 'sp-ein';
  det.open = !m.roh && !!(spielplanAutoFehler || spielplanAuto);
  var sum = document.createElement('summary');
  sum.textContent = 'Bilanz selbst einfügen';
  det.appendChild(sum);
  var hilfe = document.createElement('div');
  hilfe.className = 'f-note';
  hilfe.textContent = 'In click-TT das Mannschaftsportrait von ' + tbKurz(team)
    + ' öffnen, die Tabelle „Spielerbilanzen“ von der Kopfzeile bis „gesamt“ markieren, kopieren und hier einfügen. Gilt für die Halbrunde oben.';
  var ta = document.createElement('textarea');
  ta.className = 'sp-ta';
  ta.rows = 4;
  ta.placeholder = 'Hier einfügen …';
  var ok = document.createElement('button');
  ok.type = 'button';
  ok.className = 'ghost sp-b';
  ok.textContent = 'Bilanz übernehmen';
  var info = document.createElement('div');
  info.className = 'f-check';
  ok.addEventListener('click', function () {
    var r = bzRunde(team, wahl);
    if (r === 'Saison') {
      info.className = 'f-check warn';
      info.textContent = 'Bitte oben Hinrunde oder Rückrunde wählen – click-TT zeigt jede Halbrunde einzeln.';
      return;
    }
    var b = bilanzLesen(ta.value);
    if (!b) {
      info.className = 'f-check warn';
      info.textContent = 'Darin habe ich keine Spielerbilanz gefunden. Bitte die ganze Tabelle mit Rang und Namen kopieren.';
      return;
    }
    var auto = bzAuto().filter(function (x) { return tbTeamName(x.mannschaft) === team; })[0];
    if (auto) b.liga = auto.liga;
    var e = bzEingefuegt();
    e[team] = e[team] || {};
    e[team][BZ_HR[r]] = b;
    state.values.bzEingefuegt = e;
    fertig(b.spieler.length + ' Spieler und ' + b.doppel.length + ' Doppel für ' + tbKurz(team) + ' (' + r + ') übernommen.'
      + (b.spieler.some(function (s) { return s.pos.length; }) ? '' : ' Die Positionen kamen nicht mit, nur die Gesamtbilanz.'));
  });
  det.appendChild(hilfe); det.appendChild(ta); det.appendChild(ok); det.appendChild(info);
  box.appendChild(det);
}

/* Schritt 4: „Alle 5 Mannschaften als A4“ als Hauptknopf. */
function bzKnopf() {
  var btns = document.getElementById('btns');
  var one = document.getElementById('save-one');
  if (!btns || !one) return;
  var btn = document.getElementById('save-bilanzen');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'save-bilanzen';
    btn.className = 'primary xb';
    btn.innerHTML = '<span class="xb-t"></span><span class="xb-s"></span>';
    btns.insertBefore(btn, btns.firstChild);
    btn.addEventListener('click', bzAlleErstellen);
  }
  var an = state.occasion === 'bilanz';
  btn.hidden = !an;
  if (!an) return;
  var teams = bzExportTeams();
  one.classList.remove('primary');
  one.classList.add('ghost');
  btn.querySelector('.xb-t').textContent = 'Alle ' + teams.length + ' Mannschaften als A4';
  btn.querySelector('.xb-s').textContent = (a4Datei() === 'pdf' ? 'Ein PDF mit ' + teams.length + ' Seiten' : 'Ein A4-Blatt je Mannschaft')
    + ', ' + (valueOf(fieldById('bzRunde'), 'bilanz') || 'laufende Halbrunde') + ' – zum Ausdrucken';
  one.querySelector('.xb-t').textContent = 'Nur dieses Blatt';
  one.querySelector('.xb-s').textContent = tbKurz(valueOf(fieldById('bzTeam'), 'bilanz')) + ' als A4';
}
/* Mannschaften mit Einsätzen im gewählten Zeitraum (sonst alle fünf). */
function bzExportTeams() {
  var wahl = valueOf(fieldById('bzRunde'), 'bilanz');
  var mit = TB_REIHENFOLGE.filter(function (t) { return bzModell(t, wahl).spieler.length; });
  return mit.length ? mit : TB_REIHENFOLGE.slice();
}
function bzAlleErstellen() {
  var btn = document.getElementById('save-bilanzen');
  var occ = 'bilanz', fmt = state.format, design = state.design;
  var teams = bzExportTeams();
  var f = fieldById('bzTeam'), zurueck = valueOf(f, occ);
  if (valueOf(fieldById('bzMitTabelle'), occ) === '1') tbFolieSichern();
  busy(btn, true, 'Erzeuge …');
  if (typeof layoutSperren === 'function') layoutSperren();
  var p = progress(teams.length, null, btn);
  var files = [];
  teams.reduce(function (prev, t, i) {
    return prev.then(function () {
      p.step(i + 1, tbKurz(t));
      setValue(f, occ, t);
      bzTabelleAbgleichen();
      paintAll();
      return renderFile(occ, fmt, design).then(function (file) {
        if (file) files.push(new File([file], 'SVH-Spielerbilanzen-' + fmt + '-' + (i + 1) + '-' + slug(tbKurz(t)) + '.png', { type: file.type }));
        p.doneStep(i + 1);
      });
    });
  }, Promise.resolve())
    .then(function () { p.end(); return deliver(files); })
    .catch(fail)
    .then(function () {
      p.end();
      setValue(f, occ, zurueck);
      bzTabelleAbgleichen();
      persist();
      paintAll();
      if (typeof layoutFreigeben === 'function') layoutFreigeben();
      busy(btn, false);
      bzKnopf();
    });
}

function spielplanBlock(occ) {
  var art = SP_ANLAESSE[occ];
  if (!art || deptOf(occ) !== 'tt') return null;
  var box = document.createElement('div');
  box.className = 'sp';
  var head = document.createElement('div');
  head.className = 'sect';
  head.textContent = 'Aus dem Spielplan';
  box.appendChild(head);
  var msg = document.createElement('div');
  msg.className = 'f-note';

  function fertig(text) {
    persist();
    paintNow();
    buildFields();
    var neu = document.querySelector('.sp .sp-msg');
    if (neu && text) neu.textContent = text;
  }

  if (art === 'tabelle') {
    tabelleBlock(box, fertig);
    return box;
  }
  if (art === 'bilanz') {
    bilanzBlock(box, fertig);
    return box;
  }

  var aktiv = spAktiv();
  /* Woher der Spielplan kommt: automatisch (mit Beta-Marke) oder von Hand. */
  var quelle = document.createElement('div');
  quelle.className = 'f-note sp-quelle';
  if (aktiv && aktiv.quelle === 'auto') {
    var beta = document.createElement('span');
    beta.className = 'beta';
    beta.textContent = 'Beta';
    quelle.appendChild(beta);
    quelle.appendChild(document.createTextNode(' Automatisch aus ' + spielplanAuto.herkunft + ' geladen, ' + aktiv.spiele.length + ' Spiele'
      + (spielplanAuto.stand ? ', Stand ' + spStandText(spielplanAuto.stand) : '') + '. Bitte vor dem Posten kurz prüfen.'));
  } else if (aktiv) {
    quelle.textContent = 'Von Hand eingefügt: ' + aktiv.spiele.length + ' Spiele, Stand ' + fmtTag(parseIsoDate(spielplan.stand)).slice(4);
  } else {
    quelle.textContent = spielplanAutoFehler
      ? 'Der automatische Spielplan (Beta) ist gerade nicht erreichbar. Du kannst ihn unten von Hand einfügen – oder alles direkt eintragen.'
      : 'Spielplan einfügen, dann füllen sich Gegner, Datum und Uhrzeit von selbst. Eintragen von Hand geht natürlich weiterhin.';
  }

  if (aktiv && art === 'weiter') {
    var wn = wnErsteSpiele(aktiv.spiele, new Date());
    var wi = document.createElement('div');
    wi.className = 'f-check';
    wi.textContent = wn.length ? 'Das erste Spiel jeder Mannschaft im neuen Jahr ist unten eingetragen (' + wn.length + (wn.length === 1 ? ' Mannschaft' : ' Mannschaften') + ').'
      : 'Im Spielplan steht noch kein Spiel im neuen Jahr – die Zeilen unten bitte von Hand füllen.';
    box.appendChild(wi);
    if (wn.length) {
      var wb = document.createElement('button');
      wb.type = 'button';
      wb.className = 'ghost sp-b sp-b2';
      wb.textContent = 'Änderungen verwerfen, neu aus dem Spielplan';
      wb.addEventListener('click', function () {
        wnVorbereiten(occ, true);
        fertig('Neu aus dem Spielplan übernommen.');
      });
      box.appendChild(wb);
    }
  } else if (aktiv && art === 'woche') {
    /* Die Woche füllt sich von selbst (beim Wählen des Anlasses und beim
       Wechsel der Woche). Der Knopf holt nur den Spielplan-Stand zurück,
       falls man unten etwas verändert hat. */
    var wf = fieldById(occ === 'wochenvorschau' ? 'wvZeitraum' : 'weZeitraum');
    var kw = fmtPicker(wf, valueOf(wf, occ)).split(' · ')[0] || 'dieser Woche';
    var wd = parseIsoDate(valueOf(wf, occ));
    var anzahl = wd ? spWocheSpiele(aktiv.spiele, mondayOf(wd), false).length : 0;
    /* Hinweis passend zur Füllung: gab es nur schon gespielte Spiele? */
    var auto = document.createElement('div');
    auto.className = 'f-check';
    auto.textContent = anzahl ? 'Spiele aus ' + kw + ' sind eingetragen – die Woche unten wechseln, um eine andere zu laden.'
      : 'In ' + kw + ' steht kein Spiel im Spielplan. Unten bei „Woche“ eine andere wählen.';
    box.appendChild(auto);
    if (anzahl) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ghost sp-b sp-b2';
      b.textContent = 'Änderungen verwerfen, neu aus dem Spielplan';
      b.addEventListener('click', function () {
        var n = spWocheUebernehmen(occ, aktiv.spiele);
        fertig(n + (n === 1 ? ' Spiel' : ' Spiele') + ' neu übernommen.');
      });
      box.appendChild(b);
    }
  } else if (aktiv) {
    var heute = isoDate(new Date());
    var liste = aktiv.spiele.filter(function (s) {
      return art === 'heim' ? s.heimspiel && s.d >= heute : s.h !== '';
    });
    if (art === 'ergebnis') liste = liste.slice().reverse();
    var sel = document.createElement('select');
    sel.className = 'sp-sel';
    var o0 = document.createElement('option');
    o0.value = '';
    o0.textContent = liste.length ? (art === 'heim' ? 'Heimspiel auswählen …' : 'Ergebnis auswählen …')
      : (art === 'heim' ? 'Keine kommenden Heimspiele im Spielplan' : 'Noch keine Ergebnisse im Spielplan');
    sel.appendChild(o0);
    liste.forEach(function (s, i) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = spLabel(s);
      sel.appendChild(o);
    });
    sel.disabled = !liste.length;
    sel.addEventListener('change', function () {
      if (sel.value === '') return;
      var s = liste[Number(sel.value)];
      spUebernehmen(s, occ);
      fertig('Übernommen – ' + (s.halle ? 'unten kurz prüfen.' : 'Halle bitte unten prüfen.'));
    });
    box.appendChild(sel);
  }
  msg.className = 'f-note sp-msg';
  box.appendChild(msg);
  box.appendChild(quelle);

  /* Von Hand einfügen / ersetzen. Eingeklappt, sobald ein Spielplan da ist. */
  var det = document.createElement('details');
  det.className = 'sp-ein';
  det.open = !aktiv;
  var sum = document.createElement('summary');
  sum.textContent = aktiv && aktiv.quelle === 'hand' ? 'Spielplan ersetzen' : 'Spielplan selbst einfügen';
  det.appendChild(sum);
  var hilfe = document.createElement('div');
  hilfe.className = 'f-note';
  hilfe.textContent = 'In click-TT oder myTischtennis den Spielplan des Vereins öffnen, die Tabelle von der ersten bis zur letzten Zeile markieren, kopieren und hier einfügen.'
    + (spielplanAuto ? ' Das hat Vorrang vor dem automatischen Spielplan.' : '');
  var ta = document.createElement('textarea');
  ta.className = 'sp-ta';
  ta.rows = 4;
  ta.placeholder = 'Hier einfügen …';
  var ok = document.createElement('button');
  ok.type = 'button';
  ok.className = 'ghost sp-b';
  ok.textContent = 'Spielplan übernehmen';
  var info = document.createElement('div');
  info.className = 'f-check';
  ok.addEventListener('click', function () {
    var spiele = spielplanLesen(ta.value);
    if (!spiele.length) {
      info.className = 'f-check warn';
      info.textContent = 'Darin habe ich keine Spiele vom SV Hohentengen gefunden. Bitte die ganze Tabelle kopieren, mit Datum und Uhrzeit.';
      return;
    }
    spSpeichern(spiele);
    renderAnstehend();
    var heim = spiele.filter(function (s) { return s.heimspiel; }).length;
    fertig(spiele.length + ' Spiele erkannt (' + heim + ' daheim, ' + (spiele.length - heim) + ' auswärts).');
  });
  det.appendChild(hilfe); det.appendChild(ta); det.appendChild(ok); det.appendChild(info);
  if (aktiv && aktiv.quelle === 'hand' && spielplanAuto) {
    var zurueck = document.createElement('button');
    zurueck.type = 'button';
    zurueck.className = 'ghost sp-b';
    zurueck.textContent = 'Wieder den automatischen Spielplan nutzen';
    zurueck.addEventListener('click', function () { spLoeschen(); renderAnstehend(); fertig(''); });
    det.appendChild(zurueck);
  }
  box.appendChild(det);
  return box;
}

var tbAnpassenOffen = false;
function buildFields() {
  fieldsBox.innerHTML = '';
  var node = nodes[key(state.design, state.occasion, state.format)];
  if (!node) return;
  var occ = state.occasion;

  if (node.querySelector('[data-photo]')) fieldsBox.appendChild(photoBlocks(occ, node));
  var spBox = spielplanBlock(occ);
  if (spBox) fieldsBox.appendChild(spBox);
  /* Spielerbilanzen: alles kommt aus click-TT, Felder gibt es keine. */
  if (occ === 'bilanz') return;

  var present = {};
  Array.prototype.forEach.call(node.querySelectorAll('[data-field]'), function (el) {
    present[el.getAttribute('data-field')] = true;
  });
  /* Felder, die nur steuern (z. B. welche Tabellenzeile hervorgehoben wird). */
  Array.prototype.forEach.call(node.querySelectorAll('[data-mark-if]'), function (el) {
    present[el.getAttribute('data-mark-if').split('=')[0]] = true;
  });
  FIELDS.forEach(function (f) {
    if (!f.computed || !present[f.id]) return;
    var probe = {};
    FIELDS.forEach(function (g) { if (!g.computed) probe[g.id] = '\u0001' + g.id + '\u0001'; });
    var out = f.computed(probe);
    FIELDS.forEach(function (g) {
      if (!g.computed && out.indexOf('\u0001' + g.id + '\u0001') > -1) present[g.id] = true;
    });
  });

  /* Karussell: die Felder gehören zum gerade gezeigten Bild und sind nur
     zum Korrigieren da – eingeklappt, das Fazit steht schon in der Liste. */
  var ziel = fieldsBox, kar = occ === 'tabelle' && tbKarussellModus();
  if (kar) {
    var tabs = tbKarussellTabellen(), i = tbFolieIndex();
    ziel = document.createElement('details');
    ziel.className = 'sp-ein tb-anp';
    ziel.open = tbAnpassenOffen;
    ziel.addEventListener('toggle', function () { tbAnpassenOffen = ziel.open; });
    var sm = document.createElement('summary');
    sm.textContent = 'Bild ' + (i + 1) + ' (' + tbKurz(tabs[i].team) + ') von Hand anpassen';
    ziel.appendChild(sm);
    fieldsBox.appendChild(ziel);
  } else {
    var head = document.createElement('div');
    head.className = 'sect';
    head.textContent = 'Texte';
    fieldsBox.appendChild(head);
  }

  var pending = null, group = null;
  FIELDS.forEach(function (f) {
    if (f.computed || f.fixed || f.hidden || !present[f.id]) return;
    if (kar && f.id === 'tbFazit') return;
    if (f.dependsOn) {
      var dep = FIELDS.filter(function (g) { return g.id === f.dependsOn; })[0];
      if (dep && !String(valueOf(dep, occ) || '').trim()) return;
    }
    if (f.upTo && !(parseInt(valueOf(fieldById(f.upTo[0]), occ), 10) >= f.upTo[1])) return;
    if (f.group && f.group !== group) {
      group = f.group; pending = null;
      var gh = document.createElement('div');
      gh.className = 'grp';
      gh.textContent = f.group;
      ziel.appendChild(gh);
    } else if (!f.group && group) { group = null; pending = null; }
    var block = fieldBlock(f, occ);
    if (f.short) {
      if (pending) { pending.appendChild(block); pending = null; return; }
      pending = document.createElement('div');
      pending.className = 'row2';
      pending.appendChild(block);
      ziel.appendChild(pending);
      return;
    }
    pending = null;
    ziel.appendChild(block);
  });
}

function fieldBlock(f, occ) {
  var wrap = document.createElement('div');
  wrap.className = 'f';
  var head = document.createElement('div');
  head.className = 'f-head';
  var lab = document.createElement('label');
  lab.textContent = f.label;
  lab.setAttribute('for', 'in-' + f.id);
  head.appendChild(lab);
  var cnt = null;
  /* Zeichengrenze: maxByOcc erlaubt einem Anlass mehr (Einladung: längerer Text). */
  var maxZ = (f.maxByOcc && f.maxByOcc[occ]) || f.max;
  if (maxZ && !f.picker) {
    cnt = document.createElement('span');
    cnt.className = 'cnt';
    head.appendChild(cnt);
  }
  var input;
  var opts = optionsOf(f, occ);
  if (opts) {
    input = document.createElement('select');
    opts.forEach(function (o) {
      var opt = document.createElement('option');
      opt.value = o; opt.textContent = o || f.emptyLabel || '— kein Spiel —';
      input.appendChild(opt);
    });
  } else if (f.picker) {
    input = document.createElement('input');
    input.type = { date: 'date', time: 'time', datetime: 'datetime-local', week: 'date' }[f.picker];
  } else if (f.textarea) {
    input = document.createElement('textarea');
  } else {
    input = document.createElement('input');
    input.type = 'text';
  }
  input.id = 'in-' + f.id;
  input.value = valueOf(f, occ);
  function grow() {
    if (!f.textarea) return;
    input.style.height = 'auto';
    input.style.height = (input.scrollHeight + 4) + 'px';
  }
  if (f.textarea) requestAnimationFrame(grow);
  function showCount() {
    if (!cnt) return;
    var left = maxZ - input.value.length;
    if (left < 0) {
      cnt.textContent = Math.abs(left) + ' zu viel';
      cnt.className = 'cnt over';
      input.classList.add('over');
    } else {
      input.classList.remove('over');
      if (left <= Math.ceil(maxZ * 0.15)) {
        cnt.textContent = 'noch ' + left;
        cnt.className = 'cnt warn';
      } else {
        cnt.textContent = '';
        cnt.className = 'cnt';
      }
    }
  }
  showCount();
  /* Kontrollzeile unter Datums-/Zeitfeldern: so steht es im Bild. Bei den
     Spielen der Wochenvorschau zusätzlich ein Hinweis, wenn der Termin nicht
     in der gewählten Woche liegt. */
  var check = null;
  function showCheck() {
    if (!check) return;
    var txt = fmtPicker(f, input.value);
    var warn = '';
    if (f.inWeek && input.value) {
      var wf = fieldById(f.inWeek), wd = parseIsoDate(valueOf(wf, occ)), gd = parseIsoDate(input.value);
      if (wd && gd && isoDate(mondayOf(wd)) !== isoDate(mondayOf(gd))) warn = 'Liegt nicht in ' + fmtPicker(wf, valueOf(wf, occ)).split(' · ')[0];
    }
    if (!input.value && !f.optional) warn = 'Bitte auswählen';
    check.textContent = warn || (txt ? 'Im Bild: ' + txt + (f.picker === 'time' ? ' Uhr' : '') : '');
    check.className = 'f-check' + (warn ? ' warn' : '');
  }
  if (f.picker) {
    check = document.createElement('div');
    check.className = 'f-check';
  }
  var typing = !opts && !f.picker;
  input.addEventListener(opts ? 'change' : 'input', function () {
    setValue(f, occ, input.value);
    /* Neue Woche gewählt: Spiele dieser Woche gleich aus dem Spielplan. */
    if (f.spielplanWoche && spAktiv()) spWocheUebernehmen(occ, spAktiv().spiele);
    showCount();
    showCheck();
    grow();
    if (typing) schedulePaint(); else paintNow();
    if (f.rebuild) buildFields();
  });
  if (typing) input.addEventListener('blur', function () { if (paintTimer) paintNow(); });
  if (f.picker) input.addEventListener('change', function () { if (f.rebuild) buildFields(); });
  wrap.appendChild(head); wrap.appendChild(input);
  /* Vorschläge aus dem Verlauf (Gegner, Halle, Liga). */
  var art = typing && verlaufArt(f);
  var vorschlaege = art ? verlaufListe(art, occ) : [];
  if (vorschlaege.length) {
    var dl = document.createElement('datalist');
    dl.id = 'dl-' + f.id;
    vorschlaege.forEach(function (t) {
      var o = document.createElement('option');
      o.value = t;
      dl.appendChild(o);
    });
    input.setAttribute('list', dl.id);
    input.setAttribute('autocomplete', 'off');
    wrap.appendChild(dl);
  }
  if (check) { wrap.appendChild(check); showCheck(); }
  if (f.subtitle) {
    var note = document.createElement('div');
    note.className = 'f-note';
    note.textContent = f.subtitle;
    wrap.appendChild(note);
  }
  return wrap;
}

/* Ein Abschnitt pro Bildplatz des gewählten Layouts. */
function photoBlocks(occ, node) {
  var box = document.createElement('div');
  box.style.cssText = 'display:flex;flex-direction:column;gap:18px';
  slotsIn(node).forEach(function (slot) { box.appendChild(slotBlock(occ, slot)); });
  return box;
}

function slotBlock(occ, slot) {
  var meta = slotMeta(slot);
  var isLogo = meta.kind === 'logo';
  var pk = pkey(occ, slot);
  if (!isLogo) zoomUI = null;
  var wrap = document.createElement('div');
  wrap.className = 'f';
  var lab = document.createElement('label');
  lab.textContent = meta.label;
  wrap.appendChild(lab);

  var entries = isLogo ? logoEntries() : galleryEntries();
  if (entries.length) {
    var grid = document.createElement('div');
    grid.className = 'gallery';
    var none = document.createElement('button');
    none.type = 'button';
    none.className = 'ph ph-none';
    none.textContent = isLogo ? 'kein Logo' : 'kein Foto';
    none.setAttribute('aria-pressed', String(!state.photos[pk]));
    none.addEventListener('click', function () {
      delete state.photos[pk]; delete state.photoNames[pk]; resetCrop(pk);
      persist(); paintAll(); buildFields();
    });
    grid.appendChild(none);
    entries.forEach(function (p) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ph';
      btn.title = p.name;
      btn.setAttribute('aria-pressed', String(state.photos[pk] === p.ref));
      var img = document.createElement('img');
      img.src = p.thumb || BLANK;
      img.alt = p.name;
      btn.appendChild(img);
      btn.addEventListener('click', function () {
        state.photos[pk] = p.ref;
        state.photoNames[pk] = p.name;
        resetCrop(pk);
        persist();
        usePhoto(p.ref).then(function () { paintAll(); buildFields(); });
      });
      grid.appendChild(btn);
    });
    wrap.appendChild(grid);
  }

  if (!isLogo && pack && !packKey) wrap.appendChild(unlockBlock());

  var pick = document.createElement('button');
  pick.type = 'button';
  pick.className = 'pick';
  pick.innerHTML = (isLogo ? 'Logo vom Gerät … <em>' : 'Eigenes Foto vom Gerät … <em>') +
    (state.photoNames[pk] || (isLogo ? 'kein Logo gewählt' : 'kein Foto gewählt')) + '</em>';
  var file = document.createElement('input');
  file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
  pick.addEventListener('click', function () { file.click(); });
  file.addEventListener('change', function () {
    var f = file.files && file.files[0];
    if (!f) return;
    pick.classList.add('busy');
    shrinkPhoto(f, isLogo ? 1200 : 2600).then(function (url) {
      pick.classList.remove('busy');
      state.photos[pk] = url;
      state.photoNames[pk] = f.name;
      resetCrop(pk);
      persist();
      usePhoto(url).then(function () { paintAll(); buildFields(); });
    });
  });
  wrap.appendChild(pick); wrap.appendChild(file);
  if (!isLogo && state.photos[pk]) wrap.appendChild(cropBlock(pk));
  return wrap;
}

function cropBlock(occ) {
  var touch = matchMedia('(hover:none) and (pointer:coarse)').matches;
  var box = document.createElement('div');
  box.className = 'crop';

  var hint = document.createElement('div');
  hint.className = 'crop-t';
  hint.textContent = touch
    ? 'Ausschnitt: im Vorschaubild mit einem Finger schieben, mit zwei Fingern zoomen.'
    : 'Ausschnitt: im Vorschaubild ziehen. Bei 100 % füllt das Foto eine Richtung genau aus — quer dazu zoomt es beim Ziehen automatisch ein Stück mit.';
  box.appendChild(hint);

  var row = document.createElement('div');
  row.className = 'crop-row';

  var out = document.createElement('span');
  out.className = 'crop-v';

  if (touch) {
    /* Am Handy ersetzt die Zwei-Finger-Geste den Regler. */
    zoomUI = { input: null, out: out };
    out.style.textAlign = 'left';
    row.appendChild(out);
  } else {
    var input = document.createElement('input');
    input.type = 'range';
    input.min = '100'; input.max = '260'; input.step = '2';
    input.setAttribute('aria-label', 'Zoom');
    zoomUI = { input: input, out: out };
    input.addEventListener('input', function () { setZoom(occ, Number(input.value) / 100); });
    row.appendChild(input); row.appendChild(out);
  }

  var reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'mini';
  reset.textContent = 'zentrieren';
  reset.addEventListener('click', function () {
    resetCrop(occ); persist(); paintAll(); syncZoomUI(occ);
  });

  row.appendChild(reset);
  box.appendChild(row);
  syncZoomUI(occ);
  return box;
}

function unlockBlock() {
  var box = document.createElement('div');
  box.className = 'unlock';
  var txt = document.createElement('div');
  txt.className = 'unlock-t';
  txt.innerHTML = 'Vereinsfotos sind geschützt. Passwort eingeben, dann erscheint die Galerie.' +
    '<span class="unlock-sub">Das Passwort steht im WhatsApp-Chat der Abteilung. ' +
    'Es bleibt auf diesem Gerät gespeichert — du musst es nur einmal eingeben.</span>';
  var row = document.createElement('div');
  row.className = 'unlock-row';
  var input = document.createElement('input');
  input.type = 'password';
  input.placeholder = 'Vereinspasswort';
  input.autocomplete = 'current-password';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ghost';
  btn.textContent = 'Entsperren';
  var msg = document.createElement('div');
  msg.className = 'unlock-msg';
  function go() {
    btn.disabled = true;
    msg.textContent = 'Prüfe …';
    unlockPack(input.value)
      .then(function () { msg.textContent = ''; paintAll(); buildFields(); })
      .catch(function () { msg.textContent = 'Passwort stimmt nicht.'; btn.disabled = false; });
  }
  btn.addEventListener('click', go);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  row.appendChild(input); row.appendChild(btn);
  box.appendChild(txt); box.appendChild(row); box.appendChild(msg);
  return box;
}

/* ---------- Geführter Ablauf ----------
   1 Anlass → 2 Format & Design → 3 Inhalte → 4 Speichern & Teilen.
   Offen ist immer nur state.step; Erledigtes steht als Zeile mit „ändern“
   darüber, Kommendes gestrichelt darunter. */
var STEP_NAMEN = ['Anlass', 'Format & Design', 'Inhalte', 'Speichern & Teilen'];

function goStep(n) {
  state.step = n;
  sync();
  /* Zum Anfang des offenen Schritts, damit man nicht in der Mitte der
     vorigen Liste hängen bleibt. */
  var ziel = n <= 1 ? null : (n >= 3 ? editor : document.getElementById('st' + n));
  var y = ziel ? ziel.getBoundingClientRect().top + window.pageYOffset - 8 : 0;
  if (n >= 3) {
    var sum = document.getElementById('st' + (n - 1));
    if (sum) y = sum.getBoundingClientRect().top + window.pageYOffset - 8;
  }
  try { window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); } catch (e) { window.scrollTo(0, Math.max(0, y)); }
}

function stepView(node) {
  /* Zurückstufen, wenn ein Schritt noch nicht möglich ist. */
  if (!state.occasion) state.step = 1;
  else if (!node && state.step > 2) state.step = 2;
  var step = state.step;

  for (var i = 1; i <= 4; i++) {
    var sec = document.getElementById('st' + i);
    sec.classList.toggle('is-open', i === step);
    sec.classList.toggle('is-done', i < step);
    sec.classList.toggle('is-next', i > step);
    sec.querySelector('.step-sum').disabled = i > step;
  }
  Array.prototype.forEach.call(document.querySelectorAll('#dots span'), function (d, j) {
    d.classList.toggle('on', j < step);
  });
  document.getElementById('dots-l').textContent = 'Schritt ' + step + ' von 4 · ' + STEP_NAMEN[step - 1];

  var frei = DEPTS.filter(function (d) { return !d.disabled; });
  deptsBox.hidden = frei.length < 2;
  var occ = state.occasion ? occasionById(state.occasion).label : '';
  if (occ && frei.length > 1) occ = (DEPTS.filter(function (d) { return d.id === state.dept; })[0] || {}).label + ' · ' + occ;
  document.querySelector('#st1 .sum-v').textContent = occ;
  var d = designs.filter(function (x) { return x.id === state.design; })[0];
  document.querySelector('#st2 .sum-v').textContent = state.format ? formatById(state.format).label + (d ? ' · ' + d.name : '') : '';
  document.querySelector('#st3 .sum-v').textContent = 'Foto & Texte';

  editor.hidden = !node || step < 3;
  editor.classList.toggle('at3', step === 3);
  editor.classList.toggle('at4', step === 4);
}

document.addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('[data-goto]') : null;
  if (!b || b.disabled) return;
  var n = parseInt(b.getAttribute('data-goto'), 10);
  if (n !== state.step) goStep(n);
});


/* ---------- Was steht an? ----------
   Aus dem Spielplan (automatisch oder von Hand) schlägt Schritt 1 die
   Beiträge vor, die gerade dran sind. Ein Tipp füllt die Felder und springt
   wie ein Tipp auf den Anlass weiter.

   Welche Woche passt? Wochenvorschau: Mo–Sa die laufende Woche, sonntags
   schon die nächste. Ergebnisse der Woche: Mo–Mi die vergangene, ab
   Donnerstag die laufende Woche. */
function spWocheFuer(occ, heute) {
  var tag = heute.getDay(); /* 0 = So */
  var mo = mondayOf(heute);
  if (occ === 'wochenvorschau') return tag === 0 ? plusDays(mo, 7) : mo;
  return tag >= 1 && tag <= 3 ? plusDays(mo, -7) : mo;
}
function spWocheSpiele(spiele, mo, nurMitErgebnis) {
  var von = isoDate(mo), bis = isoDate(plusDays(mo, 6));
  return spiele.filter(function (s) { return s.d >= von && s.d <= bis && (!nurMitErgebnis || s.h !== ''); });
}
/* Beim Wählen von Wochenvorschau / Ergebnisse der Woche: passende Woche
   einstellen und füllen – aber nur, wenn diese Woche nicht schon aus dem
   Spielplan kam. Wer dort danach etwas geändert hat, behält es. */
/* Weihnachten & Neujahr: erstes Spiel jeder Mannschaft nach der
   Winterpause. Im Dezember zählt erst das neue Jahr, sonst ab heute.
   Reihenfolge nach Datum, bei gleichem Tag Herren vor Jugend. */
function wnErsteSpiele(spiele, jetzt) {
  var ab = isoDate(jetzt);
  if (jetzt.getMonth() === 11) ab = (jetzt.getFullYear() + 1) + '-01-01';
  var erste = {};
  spiele.forEach(function (s) {
    if (s.d < ab || s.h !== '') return;
    if (!erste[s.team] || (s.d + s.t) < (erste[s.team].d + erste[s.team].t)) erste[s.team] = s;
  });
  return Object.keys(erste).map(function (k) { return erste[k]; }).sort(function (a, b) {
    if (a.d !== b.d) return a.d < b.d ? -1 : 1;
    return tbKurz(a.team) < tbKurz(b.team) ? -1 : 1;
  }).slice(0, 5);
}
function wnSpielText(s) {
  return fmtTag(parseIsoDate(s.d)) + ' · ' + (s.heimspiel ? 'daheim gegen ' : 'bei ') + s.gegner;
}
/* Füllt die Zeilen aus dem Spielplan – beim Wählen des Anlasses nur, wenn
   sich der Spielplan seit dem letzten Mal geändert hat (sonst blieben
   eigene Änderungen nicht stehen), mit neu = true immer. */
function wnVorbereiten(occ, neu) {
  if (occ !== 'feiertage') return false;
  var aktiv = spAktiv();
  if (!aktiv) return false;
  var liste = wnErsteSpiele(aktiv.spiele, new Date());
  if (!liste.length) return false;
  var sig = liste.map(function (s) { return s.team + s.d + s.gegner; }).join('|');
  if (!neu && state.values['wnSpielplan'] === sig) return false;
  state.values['wnSpielplan'] = sig;
  for (var i = 1; i <= 5; i++) {
    var s = liste[i - 1];
    spSetze('wnTeam' + i, occ, s ? tbKurz(s.team) : '');
    spSetze('wnSpiel' + i, occ, s ? wnSpielText(s) : '');
  }
  return true;
}

function spWocheVorbereiten(occ) {
  if (occ !== 'wochenvorschau' && occ !== 'ergebnisse') return;
  var aktiv = spAktiv();
  if (!aktiv) return;
  var f = fieldById(occ === 'wochenvorschau' ? 'wvZeitraum' : 'weZeitraum');
  var ziel = spWocheFuer(occ, new Date());
  if (state.values['spWoche:' + occ] === isoDate(ziel)) return;
  setValue(f, occ, isoDate(ziel));
  spWocheUebernehmen(occ, aktiv.spiele);
}

function anstehendeVorschlaege(spiele, jetzt) {
  var heute = isoDate(jetzt);
  var zeit = pad2(jetzt.getHours()) + ':' + pad2(jetzt.getMinutes());
  var vor3 = isoDate(plusDays(jetzt, -3)), in7 = isoDate(plusDays(jetzt, 7));
  var out = [];
  function paar(s) { return s.heimspiel ? s.team + ' – ' + s.gegner : s.gegner + ' – ' + s.team; }

  /* Heute daheim, noch nicht vorbei: Erinnerung. */
  spiele.filter(function (s) { return s.heimspiel && s.d === heute && s.h === '' && s.t >= zeit; }).slice(0, 2)
    .forEach(function (s) {
      out.push({ occ: 'erinnerung', was: 'Erinnerung', wann: 'Heute ' + s.t + ' Uhr', text: paar(s), spiel: s });
    });
  /* Die letzten drei Tage mit Ergebnis: Ergebnis posten, neuestes zuerst. */
  spiele.filter(function (s) { return s.h !== '' && s.d >= vor3 && s.d <= heute; }).reverse().slice(0, 3)
    .forEach(function (s) {
      var stand = s.heimspiel ? s.h + ':' + s.g : s.g + ':' + s.h;
      out.push({ occ: 'ergebnis', was: 'Ergebnis', wann: s.d === heute ? 'Heute' : s.d === isoDate(plusDays(jetzt, -1)) ? 'Gestern' : fmtTag(parseIsoDate(s.d)), text: paar(s) + ' ' + stand, spiel: s });
    });
  /* Halbrunde gerade fertig geworden (letztes Spiel der Mannschaft in den
     vergangenen sieben Tagen): Tabelle posten. Vorher nie – gepostet wird
     sie nur am Ende einer Halbrunde. */
  var vor7 = isoDate(plusDays(jetzt, -7));
  var tbAlle = tbKarussellTabellen();
  (tbKarussellOffen(tbAlle).length ? [] : tbAlle).forEach(function (t) {
    var letzte = spiele.filter(function (s) { return s.team === t.team && s.h !== '' && s.d <= heute; }).pop();
    if (!letzte || letzte.d < vor7) return;
    if (out.filter(function (x) { return x.occ === 'tabelle'; }).length >= 1) return;
    out.push({ occ: 'tabelle', was: 'Tabelle · ' + t.halbrunde.runde + ' fertig', wann: t.team,
      text: t.liga + (t.eigen ? ' · Platz ' + t.eigen : ''), tabelle: t });
  });
  /* Wochenbeiträge. */
  var weMo = spWocheFuer('ergebnisse', jetzt), weN = spWocheSpiele(spiele, weMo, true).length;
  if (weN >= 2) out.push({ occ: 'ergebnisse', was: 'Ergebnisse der Woche', wann: 'KW ' + isoWeek(weMo), text: weN + ' Spiele mit Ergebnis' });
  var wvMo = spWocheFuer('wochenvorschau', jetzt), wvN = spWocheSpiele(spiele, wvMo, false).filter(function (s) { return s.d >= heute; }).length;
  if (wvN) out.push({ occ: 'wochenvorschau', was: 'Wochenvorschau', wann: 'KW ' + isoWeek(wvMo), text: wvN + (wvN === 1 ? ' Spiel' : ' Spiele') });
  /* Nächste Heimspiele (morgen bis in 7 Tagen): ankündigen. */
  spiele.filter(function (s) { return s.heimspiel && s.d > heute && s.d <= in7; }).slice(0, 2)
    .forEach(function (s) {
      out.push({ occ: 'ankuendigung', was: 'Heimspiel ankündigen', wann: fmtTag(parseIsoDate(s.d)) + ' ' + s.t + ' Uhr', text: paar(s), spiel: s });
    });
  /* Vom 10. Dezember bis Dreikönig: Weihnachts- und Neujahrsgruß. */
  var md = (jetzt.getMonth() + 1) * 100 + jetzt.getDate();
  if (md >= 1210 || md <= 106) {
    out.unshift({ occ: 'feiertage', was: 'Weihnachten & Neujahr', wann: md >= 1210 ? 'Frohe Feste' : 'Gutes neues Jahr',
      text: 'Gruß und wann es weitergeht', gruss: true });
  }
  return out.slice(0, 4);
}

function anstehendWaehlen(v) {
  if (v.gruss) {
    wnVorbereiten(v.occ, false);
  } else if (v.tabelle) {
    tbUebernehmen(v.occ, v.tabelle);
  } else if (v.spiel) {
    spUebernehmen(v.spiel, v.occ);
  } else {
    /* Wochenbeitrag: Woche setzen und füllen, auch wenn sie schon drinsteht. */
    var f = fieldById(v.occ === 'wochenvorschau' ? 'wvZeitraum' : 'weZeitraum');
    setValue(f, v.occ, isoDate(spWocheFuer(v.occ, new Date())));
    spWocheUebernehmen(v.occ, spAktiv().spiele);
  }
  persist();
  paintAll();
  pickOccasion(v.occ);
}

function renderAnstehend() {
  var box = document.getElementById('anstehend');
  if (!box) return;
  box.innerHTML = '';
  var aktiv = spAktiv();
  var liste = aktiv && state.dept !== 'fb' ? anstehendeVorschlaege(aktiv.spiele, new Date()) : [];
  box.hidden = !liste.length;
  if (!liste.length) return;
  var h = document.createElement('div');
  h.className = 'an-h';
  h.textContent = 'Steht gerade an';
  if (aktiv.quelle === 'auto') {
    var beta = document.createElement('span');
    beta.className = 'beta';
    beta.textContent = 'Beta';
    h.appendChild(document.createTextNode(' '));
    h.appendChild(beta);
  }
  box.appendChild(h);
  liste.forEach(function (v) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'an-b';
    var k = document.createElement('span');
    k.className = 'an-k';
    k.textContent = v.was + ' · ' + v.wann;
    var t = document.createElement('span');
    t.className = 'an-t';
    t.textContent = v.text;
    b.appendChild(k); b.appendChild(t);
    b.addEventListener('click', function () { anstehendWaehlen(v); });
    box.appendChild(b);
  });
  var n = document.createElement('div');
  n.className = 'an-n';
  n.textContent = 'Ein Tipp füllt alles aus dem Spielplan aus – oder unten selbst einen Anlass wählen.';
  box.appendChild(n);
}

/* ---------- Ansicht ---------- */
function sync() {
  Array.prototype.forEach.call(deptsBox.children, function (b) {
    b.setAttribute('aria-pressed', String(b.getAttribute('data-dept') === state.dept));
  });
  if (!state.dept) { occsBox.innerHTML = ''; fmtsBox.innerHTML = ''; designsBox.innerHTML = ''; editor.hidden = true; stepView(null); return; }
  buildOccasions();
  Array.prototype.forEach.call(occsBox.children, function (b) {
    b.setAttribute('aria-pressed', String(b.getAttribute('data-occasion') === state.occasion));
  });
  if (!state.occasion) { fmtsBox.innerHTML = ''; designsBox.innerHTML = ''; editor.hidden = true; stepView(null); return; }
  buildFormats();
  buildDesigns();

  var node = state.design && state.format ? nodes[key(state.design, state.occasion, state.format)] : null;
  if (!node) { editor.hidden = true; stepView(null); return; }
  /* Schritt-Ansicht vor dem Einhängen setzen: applyDecor misst das Layout
     und braucht einen sichtbaren Rahmen. */
  stepView(node);

  var fmt = formatById(state.format);
  /* Schritt 4 am Computer: das fertige Bild darf größer sein. */
  var fw = FRAME_W, fh = FRAME_H;
  if (state.step === 4 && window.innerWidth >= 900) {
    fh = Math.max(FRAME_H, Math.min(820, window.innerHeight - 120));
    fw = Math.round(fh * FRAME_W / FRAME_H);
  }
  var scale = Math.min(fw / fmt.w, fh / fmt.h);
  frame.style.width = Math.round(fmt.w * scale) + 'px';
  frame.style.height = Math.round(fmt.h * scale) + 'px';
  var holder = frame.firstElementChild;
  holder.style.width = fmt.w + 'px';
  holder.style.height = fmt.h + 'px';
  holder.style.transform = 'scale(' + scale + ')';
  while (holder.firstChild) holder.removeChild(holder.firstChild);
  holder.appendChild(node);

  var d = designs.filter(function (x) { return x.id === state.design; })[0] || { name: '' };
  stageTitle.textContent = occasionById(state.occasion).label + ' · ' + fmt.label + ' · ' + d.name;

  var others = formatsForDesign(state.occasion, state.design);
  var packBtn = document.getElementById('save-pack');
  packBtn.hidden = others.length < 2;
  document.getElementById('pack-h').hidden = packBtn.hidden;
  packBtn.querySelector('.xb-t').textContent = 'Alle ' + others.length + ' Formate auf einmal';
  packBtn.querySelector('.xb-s').textContent = others.map(function (f) { return f.label; }).join(', ') + ' – als einzelne Bilder';
  document.getElementById('save-one').querySelector('.xb-s').textContent = fmt.id === 'a4'
    ? 'Danach speichern, ausdrucken oder per Mail schicken'
    : 'Danach teilen (Instagram, WhatsApp) oder speichern';

  /* Video-Export und Live-Vorschau (video.js): nur wo das Layout
     Animationen mitbringt und nicht für A4. Layouts ohne [data-anim]
     verhalten sich wie bisher. */
  var animiert = fmt.id !== 'a4'
    && typeof videoAnimated === 'function'
    && videoAnimated(node);
  var vidBtn = document.getElementById('save-video');
  if (vidBtn) vidBtn.hidden = !animiert;
  var vorBtn = document.getElementById('preview-video');
  if (vorBtn) vorBtn.hidden = !animiert;
  document.getElementById('video-h').hidden = !animiert;
  /* Beim Wechsel von Anlass, Format oder Design zeigt eine offene
     Vorschau das falsche Layout; die vorbereiteten Ebenen passen dann
     auch nicht mehr. */
  if (typeof videoAufraeumen === 'function') videoAufraeumen();

  tbSperreAnwenden();
  bzKnopf();
  a4DateiWahl();
  hintEl.textContent = fmt.id === 'a4'
    ? 'A4 mit 300 dpi — zum Ausdrucken oder per Mail an die Druckerei.'
    : fmt.note + ' px, genau die Größe, die Instagram erwartet. Teilen bietet der Browser am Handy an, am Computer wird gespeichert.';

  buildFields();
  paintAll();
  /* Das Dekor braucht Maße: erst jetzt, wo das Layout im Dokument hängt. */
  applyDecor(node);
}

/* ---------- Layouts liegen losgelöst im Speicher ----------
   Sie kommen nur zum Anzeigen oder Rendern kurz ins Dokument — sonst würde
   die Seite mit 36 Layouts in voller Größe unbrauchbar schwer. */
function attached(node, fn) {
  var slot = document.getElementById('render-slot');
  var home = node.parentNode;
  if (!home) slot.appendChild(node);
  /* Jetzt hat das Layout Maße — Dekor passend zum aktuellen Inhalt setzen. */
  applyDecor(node);
  function back() { if (!home && node.parentNode === slot) slot.removeChild(node); }
  var out;
  try { out = fn(); } catch (e) { back(); throw e; }
  return Promise.resolve(out).then(function (v) { back(); return v; }, function (e) { back(); throw e; });
}

/* Hintergrundfarbe des Layouts selbst – sonst bekämen helle Designs
   beim Export den dunklen Standard untergelegt. */
function nodeBackground(node) {
  var m = /(?:^|;)\s*background(?:-color)?:\s*([^;"]+)/.exec(node.getAttribute('style') || '');
  if (m) return m[1].trim();
  var live = getComputedStyle(node).backgroundColor;
  if (live && live !== 'transparent' && live !== 'rgba(0, 0, 0, 0)') return live;
  return '#151515';
}

/* Vorschaubilder der Designs: einmal erzeugt, dann gecacht. */
var thumbCache = {};
function thumbFor(k, fmt) {
  if (thumbCache[k]) return thumbCache[k];
  var node = nodes[k];
  if (!node) return Promise.resolve(null);
  var bg = nodeBackground(node);
  ensurePainted(k);
  thumbCache[k] = FONTS_READY.then(buildFontCSS).then(function (css) {
    return attached(node, function () {
      return window.htmlToImage.toPng(node, {
        width: fmt.w, height: fmt.h, pixelRatio: 260 / fmt.h,
        backgroundColor: bg, fontEmbedCSS: css
      });
    });
  }).catch(function (e) { console.warn(e); return null; });
  return thumbCache[k];
}

/* ---------- Export ---------- */
function slug(t) {
  return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function fileName(occ, fmt) {
  var v = resolved(occ);
  var tail = occ === 'ankuendigung' || occ === 'erinnerung' || occ === 'ergebnis' ? slug(v.gegner)
    : occ === 'portrait' ? slug(v.spielerName) : occ === 'bilanz' ? slug(v.bzTitel) : slug(valueOf(FIELDS.filter(function (f) { return f.id === 'titel'; })[0], occ));
  return 'SVH-' + slug(occasionById(occ).label) + '-' + fmt.id + (tail ? '-' + tail : '') + '.png';
}
/* Wo sitzt das Foto im Layout? Als Anteil der Layoutkanten, damit die
   Angabe für jede Ausgabegröße gilt. */
function photoRectRatio(node, occ) {
  var img = null;
  Array.prototype.forEach.call(node.querySelectorAll('[data-photo]'), function (el) {
    var slot = slotId(el);
    if (!img && slotMeta(slot).kind === 'foto' && state.photos[pkey(occ, slot)]) img = el;
  });
  if (!img || !img.parentElement) return null;
  var b = img.parentElement.getBoundingClientRect(), n = node.getBoundingClientRect();
  if (!n.width || !n.height) return null;
  return { x: (b.left - n.left) / n.width, y: (b.top - n.top) / n.height, w: b.width / n.width, h: b.height / n.height };
}

/* Ist im Fotobereich wirklich ein Foto? Geprüft wird die Farbvielfalt in
   einer 300 px breiten Stichprobe: gemessen liegen echte Fotos bei >1000
   Farbtönen, ein fehlendes Foto (Hintergrund, auch mit Verlauf/Schleier)
   bei unter 200. Schwelle 450 trennt beides mit Abstand. */
function pngHasPhoto(url, rect) {
  if (!rect) return Promise.resolve(true);
  return new Promise(function (res) {
    var im = new Image();
    im.onload = function () {
      try {
        var w = 300, h = Math.max(2, Math.round(300 * im.height / im.width));
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var x = c.getContext('2d');
        x.drawImage(im, 0, 0, w, h);
        var rx = Math.max(0, Math.round(rect.x * w)), ry = Math.max(0, Math.round(rect.y * h));
        var rw = Math.max(2, Math.min(w - rx, Math.round(rect.w * w)));
        var rh = Math.max(2, Math.min(h - ry, Math.round(rect.h * h)));
        var d = x.getImageData(rx, ry, rw, rh).data;
        var seen = {}, n = 0;
        for (var i = 0; i < d.length; i += 4) {
          var kk = (d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3);
          if (!seen[kk]) { seen[kk] = 1; n++; if (n > 450) break; }
        }
        res(n > 450);
      } catch (e) { res(true); }
    };
    im.onerror = function () { res(true); };
    im.src = url;
  });
}

/* Wappen und andere feste Bilder (alles <img> ohne data-photo): Lage relativ
   zum Layout. Safari lässt sie im Export gelegentlich weg, obwohl die
   Vorschau stimmt – besonders beim ersten Bild eines Karussells. */
function imgRectsRatio(node) {
  var n = node.getBoundingClientRect();
  if (!n.width || !n.height) return [];
  var out = [];
  Array.prototype.forEach.call(node.querySelectorAll('img:not([data-photo])'), function (el) {
    if (!el.getAttribute('src')) return;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return;
    var b = el.getBoundingClientRect();
    if (b.width < 4 || b.height < 4) return;
    out.push({ x: (b.left - n.left) / n.width, y: (b.top - n.top) / n.height, w: b.width / n.width, h: b.height / n.height });
  });
  return out;
}

/* Sind alle festen Bilder im Ergebnis? Ein fehlendes Wappen hinterlässt
   eine einfarbige Fläche (Hintergrund, 1–2 Farbtöne); das echte Wappen
   bringt mit Kanten und Farben deutlich mehr als 12. */
function pngHasImgs(url, rects) {
  if (!rects || !rects.length) return Promise.resolve(true);
  return new Promise(function (res) {
    var im = new Image();
    im.onload = function () {
      try {
        var w = 600, h = Math.max(2, Math.round(600 * im.height / im.width));
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var x = c.getContext('2d');
        x.drawImage(im, 0, 0, w, h);
        res(rects.every(function (r) {
          var rx = Math.max(0, Math.round(r.x * w)), ry = Math.max(0, Math.round(r.y * h));
          var rw = Math.max(2, Math.min(w - rx, Math.round(r.w * w)));
          var rh = Math.max(2, Math.min(h - ry, Math.round(r.h * h)));
          if (rw < 2 || rh < 2) return true;
          var d = x.getImageData(rx, ry, rw, rh).data;
          var seen = {}, n = 0;
          for (var i = 0; i < d.length; i += 4) {
            var kk = (d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3);
            if (!seen[kk]) { seen[kk] = 1; n++; if (n > 12) return true; }
          }
          return false;
        }));
      } catch (e) { res(true); }
    };
    im.onerror = function () { res(true); };
    im.src = url;
  });
}

function renderPng(node, occ, fmt, css, bg, rect, tries, imgs) {
  return window.htmlToImage.toPng(node, {
    width: fmt.w, height: fmt.h, pixelRatio: fmt.ratio,
    backgroundColor: bg, fontEmbedCSS: css
  }).then(function (url) {
    if (tries >= 3) return url;
    return pngHasPhoto(url, rect).then(function (ok) {
      return ok ? pngHasImgs(url, imgs) : false;
    }).then(function (ok) {
      return ok ? url : renderPng(node, occ, fmt, css, bg, rect, tries + 1, imgs);
    });
  });
}

/* Auf Ausgabegröße verkleinern (fmt.out × Layoutgröße). Bei genau halber
   Größe mittelt die bilineare Glättung je 2 × 2 Pixel – ein sauberer
   Boxfilter, auf allen Browsern gleich. Formate ohne out bleiben unberührt. */
function shrinkPng(url, fmt) {
  if (!fmt.out || fmt.out >= fmt.ratio) return url;
  return new Promise(function (res) {
    var im = new Image();
    im.onload = function () {
      try {
        var c = document.createElement('canvas');
        c.width = Math.round(fmt.w * fmt.out); c.height = Math.round(fmt.h * fmt.out);
        var x = c.getContext('2d');
        x.imageSmoothingEnabled = true;
        x.imageSmoothingQuality = 'high';
        x.drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL('image/png'));
      } catch (e) { res(url); }
    };
    im.onerror = function () { res(url); };
    im.src = url;
  });
}

/* Erster Render einer Sitzung: einmal wegwerfen. Beim allerersten Durchlauf
   sind eingebettete Schriften und das Wappen noch nicht dekodiert und fehlen
   im Ergebnis. Kostet einmalig ~0,1 s. */
var rendererReady = null;
function primeRenderer(node, bg) {
  if (!rendererReady) {
    rendererReady = window.htmlToImage.toPng(node, { pixelRatio: 0.04, backgroundColor: bg })
      .then(function () {}, function () {});
  }
  return rendererReady;
}

function renderFile(occ, fmtId, designId) {
  flushPaint();
  var k = key(designId, occ, fmtId);
  ensurePainted(k);
  var node = nodes[k];
  var fmt = formatById(fmtId);
  if (!node) return Promise.resolve(null);
  var bg = nodeBackground(node);
  return FONTS_READY.then(buildFontCSS).then(function (css) {
    return attached(node, function () {
      var rect = photoRectRatio(node, occ);
      var imgs = imgRectsRatio(node);
      return primeRenderer(node, bg).then(function () {
        return renderPng(node, occ, fmt, css, bg, rect, 0, imgs);
      }).then(function (url) { return shrinkPng(url, fmt); });
    });
  })
    .then(function (url) { return fetch(url); })
    .then(function (r) { return r.blob(); })
    .then(function (blob) { return new File([blob], fileName(occ, fmt), { type: 'image/png' }); });
}
function downloadAll(files) {
  return files.reduce(function (p, f) {
    return p.then(function () {
      var url = URL.createObjectURL(f);
      var a = document.createElement('a');
      a.href = url; a.download = f.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 6000);
      return new Promise(function (r) { setTimeout(r, 450); });
    });
  }, Promise.resolve());
}

/* ---------- Beitragstext ----------
   Instagram übernimmt beim Teilen keinen Text, nur die Datei. Darum bietet
   das Fenster nach dem Export einen fertigen Beitragstext an (änderbar) und
   legt ihn beim Teilen in die Zwischenablage — in Instagram nur noch
   „Einfügen“. Die Hashtags hängen immer unten dran. */
function captionFor(occ) {
  var v = resolved(occ);
  var z = [];
  function add(s) { if (s != null) z.push(s); }
  function zeile() {
    var teile = Array.prototype.slice.call(arguments).filter(function (t) { return String(t || '').trim(); });
    return teile.join(' · ');
  }
  function spiele(pre, fn) {
    var out = [];
    for (var i = 1; i <= 6; i++) {
      if (!String(v[pre + 'Team' + i] || '').trim()) continue;
      out.push(fn(i));
    }
    return out;
  }
  switch (occ) {
    case 'ankuendigung':
      add('Heimspiel! 🏓');
      add(v.heim + ' gegen ' + v.gegner);
      add(zeile(v.liga));
      add('');
      add('📅 ' + zeile(v.datum, v.uhrzeit ? v.uhrzeit + ' Uhr' : ''));
      add('📍 ' + v.halle);
      add('');
      add(zeile(v.zusatz));
      add(zeile(v.verpflegung));
      break;
    case 'erinnerung':
      add('Heute Abend ist Heimspiel! 🏓');
      add(v.paarung + (v.uhrzeit ? ', ' + v.uhrzeit + ' Uhr' : ''));
      add('📍 ' + v.halle);
      add('');
      add(zeile(v.zusatz));
      add(zeile(v.verpflegung));
      break;
    case 'ergebnis':
      add((v.ausgang ? v.ausgang + '! ' : '') + v.heim + ' ' + v.punkteHeim + ':' + v.punkteGast + ' gegen ' + v.gegner);
      add(zeile(v.liga, v.datum));
      add('');
      add(zeile(v.zusatz));
      break;
    case 'wochenvorschau':
      add('Unsere Spiele diese Woche (' + v.wvZeitraum + '):');
      add('');
      spiele('wv', function (i) {
        var ort = v['wvOrt' + i] === 'Auswärts' ? 'auswärts' : 'zu Hause';
        return '🏓 ' + zeile(v['wvTermin' + i] ? v['wvTermin' + i] + ' Uhr' : '') + (v['wvTermin' + i] ? ': ' : '') +
          v['wvTeam' + i] + ' gegen ' + v['wvGegner' + i] + ' (' + ort + ')';
      }).forEach(add);
      add('');
      add(zeile(v.zusatz));
      break;
    case 'ergebnisse':
      add('Unsere Ergebnisse der Woche (' + v.weZeitraum + '):');
      add('');
      spiele('we', function (i) {
        var h = v['weHeim' + i], g = v['weGast' + i];
        var stand = h !== '' && g !== '' ? ' ' + h + ':' + g + ' ' : ' – ';
        return '🏓 ' + v['weTeam' + i] + stand + v['weGegner' + i];
      }).forEach(add);
      add('');
      add(zeile(v.zusatz));
      break;
    case 'tabelle':
      var eigen = String(v['tbName' + v.tbEigen] || '').trim() ? Number(v.tbEigen) : null;
      add('Tabelle ' + zeile(v.tbLiga) + ' (' + v.tbKopf + '):');
      if (eigen) add(v['tbName' + eigen] + ' steht auf Platz ' + v['tbPl' + eigen] + ' mit ' + v['tbPkt' + eigen] + ' Punkten.');
      add(zeile(v.tbFazitText));
      add('');
      for (var r = 1; r <= TB_MAX; r++) {
        if (!String(v['tbName' + r] || '').trim()) continue;
        add((r === eigen ? '👉 ' : '') + v['tbPl' + r] + '. ' + v['tbName' + r] + ' · ' + v['tbPkt' + r]);
      }
      break;
    case 'portrait':
      add('Aus der Mannschaft: ' + v.spielerName);
      add(zeile(v.spielerRolle));
      add('');
      add(zeile(v.text));
      break;
    case 'werbung':
      add(zeile(v.titel));
      add('');
      add(zeile(v.text));
      add('');
      add('🕖 Training: ' + v.zeiten);
      add('✉️ ' + v.kontakt);
      break;
    case 'nachricht':
      add(zeile(v.titel));
      add('');
      add(zeile(v.text));
      break;
    case 'einladung':
      add('Einladung: ' + [v.titel, v.evUntertitel].join(' ').trim() + ' 🏓');
      add('');
      add(zeile(v.text));
      add('');
      add('📅 ' + zeile(v.evDatum, v.evUhrzeitText));
      add('📍 ' + v.halle);
      var prog = [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return String(v['evZeile' + i] || '').trim(); }).filter(Boolean);
      if (prog.length) { add(''); add('Programm:'); prog.forEach(function (p) { add('▪️ ' + p); }); }
      if (String(v.evAnmeldung || '').trim()) { add(''); add('✍️ Anmeldung: ' + v.evAnmeldung); }
      add('');
      add(zeile(v.zusatz));
      break;
    case 'feiertage':
      add('🎄 ' + [v.titel, v.wnZeile2].join(' ').trim() + ' 🏓');
      add('');
      add(zeile(v.text));
      var weiter = [];
      [1, 2, 3, 4, 5].forEach(function (i) {
        var sp = String(v['wnSpiel' + i] || '').trim();
        if (sp) weiter.push('▪️ ' + (String(v['wnTeam' + i] || '').trim() ? v['wnTeam' + i] + ': ' : '') + sp);
      });
      if (weiter.length) { add(''); add('So geht’s weiter:'); weiter.forEach(add); }
      add('');
      add(zeile(v.zusatz));
      break;
    case 'fbSpieltag':
      add('Spieltag! ⚽');
      add(v.heim + ' gegen ' + v.gegner);
      add(zeile(v.liga, v.spieltag));
      add('');
      add('📅 ' + zeile(v.datum, v.anstoss ? v.anstoss + ' Uhr' : ''));
      add('📍 ' + v.sportplatz);
      add('');
      add(zeile(v.zusatz));
      break;
    case 'fbErinnerung':
      add('Heute ist Spieltag! ⚽');
      add(v.heim + ' gegen ' + v.gegner + (v.anstoss ? ', Anstoß ' + v.anstoss + ' Uhr' : ''));
      add('📍 ' + v.sportplatz);
      add('');
      add(zeile(v.zusatz));
      add(zeile(v.verpflegung));
      break;
    case 'fbErgebnis':
      add((v.ausgang ? v.ausgang + '! ' : '') + v.heim + ' ' + v.toreHeim + ':' + v.toreGast + ' gegen ' + v.gegner);
      add(zeile(v.liga, v.halbzeit ? 'Halbzeit ' + v.halbzeit : ''));
      add('');
      add(zeile(v.zusatz));
      break;
  }
  var tags = String(v.hashtags || '').split('|').map(function (t) { return t.trim(); }).filter(Boolean).join(' ');
  if (tags) { add(''); add(tags); }
  /* Leerzeilen zusammenfassen, leere Zeilen am Anfang/Ende weg. */
  return z.join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\s+|\s+$/g, '');
}

/* In die Zwischenablage. Muss im selben Tipp wie das Teilen passieren,
   sonst verweigern Safari und Chrome den Zugriff. Fallback für alte Browser
   über ein verstecktes Textfeld. */
function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return copyTextAlt(text); });
    }
  } catch (e) {}
  return Promise.resolve(copyTextAlt(text));
}
function copyTextAlt(text) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  var ok = false;
  try { ok = document.execCommand('copy'); } catch (e) {}
  ta.remove();
  return ok;
}

/* Fertige Dateien: teilen (geht direkt nach Instagram/WhatsApp) oder speichern.
   Die Auswahl kommt immer — Teilen ist nur dort möglich, wo der Browser es
   anbietet (Handy ja; Desktop und eingebettete Vorschau meist nicht). */
/* ---------- A4 wahlweise als PNG oder PDF ----------
   Jans Wunsch: Beim A4-Aushang lässt sich wählen, ob ein PNG oder ein PDF
   herauskommt. Mehrere A4-Blätter (z. B. alle Tabellen) werden ein PDF mit
   mehreren Seiten. Das PDF wird hier selbst geschrieben (je Seite ein
   JPEG-Bild in voller A4-Größe), ohne zusätzliche Bibliothek. */
var A4_DATEI_STORE = 'svh-media-generator-a4-datei';
function a4Datei() {
  try { return localStorage.getItem(A4_DATEI_STORE) === 'pdf' ? 'pdf' : 'png'; } catch (e) { return 'png'; }
}
function a4DateiSetzen(art) {
  try { localStorage.setItem(A4_DATEI_STORE, art); } catch (e) {}
  a4DateiWahl();
  if (typeof tbKarussellKnopf === 'function') tbKarussellKnopf();
  if (typeof bzKnopf === 'function') bzKnopf();
}
/* Umschalter oben in den Export-Knöpfen, nur im A4-Format. */
function a4DateiWahl() {
  var btns = document.getElementById('btns');
  if (!btns) return;
  var box = document.getElementById('a4-datei');
  if (!box) {
    box = document.createElement('div');
    box.id = 'a4-datei';
    box.className = 'a4-datei';
    var lab = document.createElement('span');
    lab.className = 'a4-datei-l';
    lab.textContent = 'Datei';
    box.appendChild(lab);
    [['png', 'PNG-Bild'], ['pdf', 'PDF']].forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'a4-datei-b';
      b.setAttribute('data-art', o[0]);
      b.textContent = o[1];
      b.addEventListener('click', function () { a4DateiSetzen(o[0]); });
      box.appendChild(b);
    });
    btns.insertBefore(box, btns.firstChild);
  }
  box.hidden = state.format !== 'a4';
  var art = a4Datei();
  Array.prototype.forEach.call(box.querySelectorAll('.a4-datei-b'), function (b) {
    b.setAttribute('aria-pressed', String(b.getAttribute('data-art') === art));
  });
}
function a4AlsJpeg(file) {
  return new Promise(function (res, rej) {
    var url = URL.createObjectURL(file);
    var im = new Image();
    im.onload = function () {
      var c = document.createElement('canvas');
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      var x = c.getContext('2d');
      x.fillStyle = '#ffffff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(im, 0, 0);
      URL.revokeObjectURL(url);
      c.toBlob(function (b) {
        if (!b) { rej(new Error('JPEG nicht erzeugt')); return; }
        b.arrayBuffer().then(function (buf) { res({ w: c.width, h: c.height, daten: new Uint8Array(buf) }); }, rej);
      }, 'image/jpeg', 0.92);
    };
    im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Bild nicht lesbar')); };
    im.src = url;
  });
}
/* Minimales PDF: Katalog, Seitenbaum, je Seite Seite + Inhalt + Bild. */
function a4PdfBauen(bilder) {
  var teile = [], laenge = 0, offsets = [];
  function add(x) {
    var b = typeof x === 'string' ? new TextEncoder().encode(x) : x;
    teile.push(b); laenge += b.length;
  }
  function obj(nr, kopf, strom) {
    offsets[nr] = laenge;
    add(nr + ' 0 obj\n' + kopf + '\n');
    if (strom) { add('stream\n'); add(strom); add('\nendstream\n'); }
    add('endobj\n');
  }
  var W = 595.28, H = 841.89;
  var n = bilder.length, kids = [];
  for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
  add('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
  bilder.forEach(function (b, i) {
    var seite = 3 + i * 3, inhalt = seite + 1, bild = seite + 2;
    var cmd = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
    obj(seite, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 '
      + bild + ' 0 R >> >> /Contents ' + inhalt + ' 0 R >>');
    obj(inhalt, '<< /Length ' + cmd.length + ' >>', new TextEncoder().encode(cmd));
    obj(bild, '<< /Type /XObject /Subtype /Image /Width ' + b.w + ' /Height ' + b.h
      + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + b.daten.length + ' >>', b.daten);
  });
  var anzahl = 3 + n * 3, xref = laenge;
  var x = 'xref\n0 ' + anzahl + '\n0000000000 65535 f \n';
  for (var k = 1; k < anzahl; k++) x += String(offsets[k]).padStart(10, '0') + ' 00000 n \n';
  add(x + 'trailer\n<< /Size ' + anzahl + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(teile, { type: 'application/pdf' });
}
/* PNG-Dateien eines A4-Exports → ein PDF (Name vom ersten Blatt). */
function a4Pdf(files) {
  return files.reduce(function (p, f) {
    return p.then(function (liste) { return a4AlsJpeg(f).then(function (b) { liste.push(b); return liste; }); });
  }, Promise.resolve([])).then(function (bilder) {
    var name = files[0].name.replace(/-1-[^.]*\.png$/, '').replace(/\.png$/, '') + '.pdf';
    return new File([a4PdfBauen(bilder)], name, { type: 'application/pdf' });
  });
}

function deliver(files, eigenerText) {
  files = (files || []).filter(Boolean);
  var nurA4 = files.length && files.every(function (f) { return /-a4(-|\.)/.test(f.name) && f.type === 'image/png'; });
  if (nurA4 && a4Datei() === 'pdf') {
    return a4Pdf(files).then(function (pdf) { return deliverBlatt([pdf], eigenerText); });
  }
  return deliverBlatt(files, eigenerText);
}
function deliverBlatt(files, eigenerText) {
  files = files.filter(Boolean);
  if (!files.length) return Promise.resolve();
  merkeVerlauf(state.occasion);
  var canShare = !!(navigator.share && navigator.canShare && navigator.canShare({ files: files }));

  return new Promise(function (done) {
    var back = document.createElement('div');
    back.className = 'sheet-back';
    var sheet = document.createElement('div');
    sheet.className = 'sheet';

    var h = document.createElement('div');
    h.className = 'sheet-h';
    /* Überschrift aus dem Dateityp: Video oder Bild (video.js liefert MP4). */
    var istVideo = files.length === 1 && /^video\//.test(files[0].type || '');
    var istPdf = files.length === 1 && files[0].type === 'application/pdf';
    h.textContent = istVideo ? 'Video fertig' : istPdf ? 'PDF fertig'
      : files.length > 1 ? files.length + ' Bilder fertig' : 'Bild fertig';
    var sub = document.createElement('div');
    sub.className = 'sheet-sub';
    sub.textContent = files.map(function (f) { return f.name; }).join(', ');

    function close(run) {
      back.remove();
      document.removeEventListener('keydown', onKey);
      Promise.resolve(run ? run() : null).catch(function () {}).then(done);
    }
    function onKey(e) { if (e.key === 'Escape') close(null); }

    sheet.appendChild(h); sheet.appendChild(sub);

    /* Beitragstext: nicht beim reinen A4-Aushang, der wird gedruckt. */
    var nurA4 = files.every(function (f) { return /-a4(-|\.)/.test(f.name); });
    var capText = nurA4 ? '' : (eigenerText || captionFor(state.occasion));
    var capBox = null, capMsg = null;
    if (capText) {
      var capHead = document.createElement('div');
      capHead.className = 'sheet-cap-h';
      var capLab = document.createElement('label');
      capLab.textContent = 'Beitragstext';
      capLab.setAttribute('for', 'sheet-cap');
      var capBtn = document.createElement('button');
      capBtn.type = 'button';
      capBtn.className = 'sheet-cap-b';
      capBtn.textContent = 'Text kopieren';
      capHead.appendChild(capLab); capHead.appendChild(capBtn);
      capBox = document.createElement('textarea');
      capBox.id = 'sheet-cap';
      capBox.className = 'sheet-cap';
      capBox.value = capText;
      capBox.rows = 7;
      capBox.spellcheck = false;
      capMsg = document.createElement('div');
      capMsg.className = 'sheet-note';
      capMsg.textContent = canShare
        ? 'Beim Teilen landet der Text in der Zwischenablage — in Instagram nur noch einfügen.'
        : 'Kann hier noch angepasst werden.';
      capBtn.addEventListener('click', function () {
        copyText(capBox.value).then(function (ok) {
          capMsg.textContent = ok ? 'Kopiert ✓ — in Instagram oder WhatsApp einfügen.' : 'Kopieren ging nicht — Text markieren und von Hand kopieren.';
        });
      });
      sheet.appendChild(capHead); sheet.appendChild(capBox); sheet.appendChild(capMsg);
    }

    var save = document.createElement('button');
    save.type = 'button';
    save.className = 'sheet-b' + (canShare ? '' : ' primary');
    save.textContent = files.length > 1 ? 'Alle speichern' : 'Speichern';
    save.addEventListener('click', function () { close(function () { return downloadAll(files); }); });

    if (canShare) {
      var share = document.createElement('button');
      share.type = 'button';
      share.className = 'sheet-b primary';
      share.textContent = 'Teilen → Instagram, WhatsApp …';
      share.addEventListener('click', function () {
        /* Kopieren und Teilen im selben Tipp starten, nicht nacheinander
           abwarten: beide brauchen die frische Nutzeraktion. */
        if (capBox) copyText(capBox.value);
        close(function () { return navigator.share({ files: files, title: 'SVH Media' }); });
      });
      sheet.appendChild(share);
      sheet.appendChild(save);
    } else {
      sheet.appendChild(save);
      var note = document.createElement('div');
      note.className = 'sheet-note';
      note.textContent = 'Direkt teilen kann dieser Browser nicht — am Handy erscheint hier zusätzlich „Teilen“.';
      sheet.appendChild(note);
    }

    var cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'sheet-b ghost';
    cancel.textContent = 'Abbrechen';
    cancel.addEventListener('click', function () { close(null); });
    sheet.appendChild(cancel);

    back.addEventListener('click', function (e) { if (e.target === back) close(null); });
    document.addEventListener('keydown', onKey);

    back.appendChild(sheet);
    document.body.appendChild(back);
    (canShare ? sheet.querySelector('.primary') : save).focus();
  });
}
function busy(btn, on, label) {
  btn.disabled = on;
  /* Export-Knöpfe mit Erklärzeile: nur die Hauptzeile tauschen. */
  var t = btn.querySelector('.xb-t') || btn;
  if (on) { btn.dataset.old = t.textContent; t.textContent = label || 'Moment …'; }
  else if (btn.dataset.old) { t.textContent = btn.dataset.old; }
}
function fail(e) {
  console.error(e);
  alert('Das Bild konnte nicht erzeugt werden. Bitte Seite neu laden und erneut versuchen.');
}

var oneBtn = document.getElementById('save-one');
oneBtn.addEventListener('click', function () {
  busy(oneBtn, true);
  /* Sperre aus video.js: während ein Export läuft, darf kein zweiter an
     dasselbe Layout — sonst erwischt einer von beiden ein halb
     ausgeblendetes Layout. Ohne video.js passiert hier nichts. */
  if (typeof layoutSperren === 'function') layoutSperren();
  renderFile(state.occasion, state.format, state.design)
    .then(function (f) { return deliver([f]); })
    .catch(fail)
    .then(function () {
      if (typeof layoutFreigeben === 'function') layoutFreigeben();
      busy(oneBtn, false);
    });
});

/* Fortschrittsbalken mit Zähler: vier Formate brauchen zusammen einige
   Sekunden — ohne Anzeige wirkt das wie ein Hänger.
   labelFn und anchor sind für video.js nachgerüstet: ohne beide verhält
   sich progress() genau wie vorher (Text „Bild n von m“, hinter #save-pack). */
function progress(total, labelFn, anchor) {
  var box = document.createElement('div');
  box.className = 'prog';
  var lab = document.createElement('div');
  lab.className = 'prog-l';
  var track = document.createElement('div');
  track.className = 'prog-t';
  var bar = document.createElement('div');
  bar.className = 'prog-b';
  track.appendChild(bar);
  box.appendChild(lab); box.appendChild(track);
  var host = anchor || packBtn;
  host.parentNode.insertBefore(box, host.nextSibling);
  return {
    step: function (n, name) {
      lab.textContent = labelFn ? labelFn(n, total, name)
        : 'Bild ' + n + ' von ' + total + (name ? ' · ' + name : '');
      bar.style.width = Math.round((n - 1) / total * 100) + '%';
    },
    doneStep: function (n) { bar.style.width = Math.round(n / total * 100) + '%'; },
    /* Freie Beschriftung mit Anteil 0…1 — für Phasen ohne Stückzahl. */
    note: function (text, frac) {
      lab.textContent = text;
      bar.style.width = Math.round(Math.max(0, Math.min(1, frac || 0)) * 100) + '%';
    },
    end: function () { box.remove(); }
  };
}

var packBtn = document.getElementById('save-pack');
packBtn.addEventListener('click', function () {
  var list = formatsForDesign(state.occasion, state.design);
  busy(packBtn, true, 'Erzeuge …');
  /* Sperre aus video.js, siehe „Bild speichern“. */
  if (typeof layoutSperren === 'function') layoutSperren();
  var p = progress(list.length);
  var files = [];
  list.reduce(function (prev, f, i) {
    return prev.then(function () {
      p.step(i + 1, f.label || f.id);
      return renderFile(state.occasion, f.id, state.design).then(function (file) {
        files.push(file);
        p.doneStep(i + 1);
      });
    });
  }, Promise.resolve())
    .then(function () { p.end(); return deliver(files); })
    .catch(fail)
    .then(function () {
      p.end();
      if (typeof layoutFreigeben === 'function') layoutFreigeben();
      busy(packBtn, false);
    });
});

boot();
FONTS_READY.then(buildFontCSS);
spielplanLaden();
renderAnstehend();
