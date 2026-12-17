# SVH Media Generator

Läuft als statische Seite auf GitHub Pages:
**https://janvollmuth.github.io/sv-hohentengen-tt-media-generator/**

Ablauf für die Kollegen, in vier Schritten: Anlass → Format & Design →
Foto und Texte → Speichern & Teilen. Am Layout kann nichts verrutschen.

### Geführter Ablauf

Es ist immer nur ein Schritt offen (`goStep()` / `stepView()` in `app.js`,
Abschnitte `#st1`–`#st4` in `index.html`). Erledigte Schritte schrumpfen zu
einer Zeile mit „ändern“, kommende stehen gestrichelt darunter, oben zeigt
ein Balken „Schritt n von 4“.

- **1 · Anlass:** Ein Tipp auf den Anlass führt direkt weiter. Die Zeile
  „Abteilung“ erscheint erst, wenn mehr als eine Abteilung freigeschaltet ist.
- **2 · Format & Design**, dann „Weiter zu den Inhalten“.
- **3 · Foto und Texte:** Am Computer steht die Vorschau schon daneben, am
  Handy (unter 900 px Breite) erst im nächsten Schritt.
- **4 · Speichern & Teilen:** Bild und alle Export-Knöpfe, jeweils mit einer
  Zeile, was der Knopf tut.

Wer die Seite erneut öffnet und schon etwas gebaut hat, landet direkt in
Schritt 3. Der Schritt selbst wird nicht gespeichert.

## Aufbau

```
index.html              App-Hülle (ändert sich selten)
app.css / app.js        Oberfläche und Logik
video.js                Video-Export (animierte Stories und Beiträge)
fotos-verwalten.html    Fotos verschlüsseln und ins Paket legen
admin.js                Logik dazu
dev/handy-test.py       Testserver per HTTPS, um am Handy zu probieren
designs/manifest.json   Liste der Design-Vorlagen
designs/saison-2026-27-dunkel.html  Saison-Design 2026/27, dunkel: alle Anlässe, alle Formate
designs/saison-2026-27-hell.html    Saison-Design 2026/27, hell: alle Anlässe, alle Formate
designs/saison-2026-27-druck.html   Saison-Design 2026/27, Druck: nur A4, tintensparend (auch Spielerbilanzen)
designs/archiv/                     frühere Designs (H, A–F), weiter anwählbar unter „Archiv“
designs/R.html          Rasen: Fußball-Abteilung, Spielfeldlinien statt Foto
logos/manifest.json     Gegner-Wappen (offen, ohne Passwort)
photos/pack.json        verschlüsseltes Fotopaket
photos/manifest.json    optional: unverschlüsselte, unkritische Fotos
fonts/                  Archivo Black + Barlow Condensed (selbst gehostet)
assets/svh-logo.png     Vereinswappen
```

Der Generator lädt beim Start die Manifeste. Neue Vorlagen und Fotos brauchen
**keine** Änderung an `index.html`, `app.css` oder `app.js`.

Die Schriften liegen im Repo, nicht bei Google – dadurch sieht der Export überall
gleich aus und ist schnell. Lizenz: SIL Open Font License, siehe `fonts/OFL.txt`.

## Anlässe und Formate

Jeder Anlass hat in jedem Format mindestens drei Designs (Standard, Hell,
Vollbild); die Spieltags-Anlässe haben zusätzlich Duell (mit Gegner-Wappen)
und in der Story Wappen, Foto & Rot und Anzeigetafel.

| Anlass | Kennung | Formate |
| --- | --- | --- |
| Heimspiel | `ankuendigung` | Story, 4:5, 1:1, A4 |
| Erinnerung | `erinnerung` | Story, 4:5, 1:1 |
| Ergebnis | `ergebnis` | Story, 4:5, 1:1 |
| Spielerporträt | `portrait` | Story, 4:5, 1:1 |
| Mitglieder werben | `werbung` | Story, 4:5, 1:1, A4 |
| Vereinsnachricht | `nachricht` | Story, 4:5, 1:1, A4 |
| Tabellen | `tabelle` | Story, 4:5, 1:1 (als Karussell), A4 |
| Spielerbilanzen | `bilanz` | nur A4 |
| Einladung | `einladung` | Story, A4 |
| Weihnachten & Neujahr | `feiertage` | Story, 4:5 |

Die Fußballabteilung hat eigene Anlässe (Abteilung **Fußball** ganz oben).
**Derzeit deaktiviert:** der Button ist sichtbar, aber nicht anwählbar. Zum
Freischalten in `app.js` bei `DEPTS` das `disabled: true` entfernen.

| Anlass | Kennung | Formate |
| --- | --- | --- |
| Spieltag | `fbSpieltag` | Story, 4:5, 1:1 |
| Erinnerung | `fbErinnerung` | Story, 4:5, 1:1 |
| Ergebnis | `fbErgebnis` | Story, 4:5, 1:1 |

Dafür gibt es das Design **Rasen** (`designs/R.html`): Spielfeldlinien als
Hintergrund, beide Wappen mit VS, Tore statt Punkte. Fotos sind dort bewusst
nicht vorgesehen – die Layouts leben von Typografie und Spielfeld.

| Format | Kennung | Ausgabe |
| --- | --- | --- |
| Story & WhatsApp | `story` | 1080 × 1920 |
| Beitrag 4:5 | `post45` | 1080 × 1350 |
| Beitrag 1:1 | `post11` | 1080 × 1080 |
| A4-Aushang | `a4` | 2480 × 3508 (300 dpi) |

Ein Design muss nicht alles können: Der Generator zeigt pro Anlass nur die
Formate an, für die es mindestens ein Design gibt, und dazu nur die passenden
Designs. `designs/A–E.html` decken zum Beispiel nur Story ab.

## Fotos – verschlüsselt im öffentlichen Repo

Das Repo ist öffentlich, die Vereinsfotos sind es nicht. Fotos werden im Browser
mit einem Vereinspasswort verschlüsselt (AES-256-GCM, Schlüssel aus dem Passwort
über PBKDF2) und liegen nur als unlesbare Dateien im Repo. Im Generator erscheint
die Galerie erst nach Eingabe des Passworts; es wird pro Gerät gespeichert.

### Foto hinzufügen

1. Im Generator unten auf **Fotos verwalten** (oder `fotos-verwalten.html` öffnen).
2. Vereinspasswort eingeben. Beim ersten Mal wird es hier festgelegt – gut merken,
   es steht nirgends im Repo und kann nicht zurückgesetzt werden.
3. Fotos hineinziehen, Beschreibung eintippen, **Verschlüsseln & herunterladen**.
   Die Seite verkleinert auf 1600 px, verschlüsselt und lädt die fertigen Dateien
   herunter (mehrere Downloads muss der Browser einmal erlauben).
4. Die Dateien im Repo nach `photos/` hochladen und `photos/pack.json` überschreiben.

### Foto entfernen

Gleicher Weg: in **Fotos verwalten** das Foto in der Liste „Bereits im Paket" mit
× markieren und neu herunterladen – die alte `p<id>.json` kann man dann im Repo löschen.

### Passwort ändern

In **Fotos verwalten** unten: bisheriges und neues Passwort eingeben, dann
**Alle Fotos neu verschlüsseln**. Die Seite holt jedes Foto aus dem Repo,
entschlüsselt es mit dem alten und verschlüsselt es mit dem neuen Passwort.
Alle heruntergeladenen Dateien zusammen nach `photos/` hochladen (`pack.json`
überschreiben) — bis dahin gilt im Live-Generator noch das alte Passwort.

### Unverschlüsselte Fotos

Für unkritische Bilder (leere Halle, Tisch, Logo-Motive) reicht `photos/manifest.json`:

```json
[ { "file": "photos/halle.jpg", "name": "Unsere Halle" } ]
```

Wer keine Fotos in der Galerie will, nimmt im Generator einfach
„Eigenes Foto vom Gerät" – das Bild verlässt das Gerät dann nie.

## Saison-Design

Pro Saison gibt es **ein** Design in zwei Varianten (Dunkel / Hell). Erkennungs-
zeichen ist die schmale Saisonleiste am rechten Rand: Ton in Ton, Schrift
„Saison 2026/27“ oben, von unten lesbar. Das Foto ist bei Heimspiel, Ergebnis
und Mitglieder werben optional: ohne Foto verschwindet der Bildkasten
(`data-photo-box`), beim Ergebnis rückt der Text nach unten
(`data-bottom-photo` / `data-bottom-nophoto`). Die Erinnerung bleibt in beiden
Varianten rot, sie ist das Signal-Motiv.

Dazu für den A4-Aushang die Variante **Druck** (`S27P`,
`saison-2026-27-druck.html`, Jans Wunsch: tintensparend): weißer Grund, das
Etikett und „Kommt vorbei“ nur als rote Kontur, Saisonleiste und Fußzeile als
Linie statt Fläche, die eigene Tabellenzeile zart rot. Die Datei wird aus den
A4-Blöcken der hellen Variante erzeugt (`python3 tools/druck_design.py`); nach Änderungen dort neu ableiten.
Mit `"druck": true` im Manifest wird sie beim Wechsel auf A4 vorgewählt
(`pickFormat()`), Dunkel und Hell bleiben wählbar. Deckung laut Messung etwa
5–8 % statt 13–19 % (Hell).

Im Generator stehen die Saison-Designs oben. Frühere Designs sind im Manifest
mit `"archiv": true` markiert und erscheinen eingeklappt unter
„Archiv: frühere Designs“. Beim ersten Öffnen nach einem Saisonwechsel stellt
der Generator einmalig auf das neue Saison-Design um.

Die Saison-Designs kommen ohne Dekor aus (kein Schläger, kein Wasserzeichen).
Schläger und Ball erscheinen nur noch in den Archiv-Designs (dort, wo ohne Foto Platz frei bleibt).

### Datum & Uhrzeit

Datum, Uhrzeit, Anstoß, die Woche der Wochenvorschau und die Spieltermine
werden über die Auswahl des Geräts gesetzt (Kalender / Uhr), nicht getippt.
Gespeichert wird der Rohwert, ins Bild kommt die deutsche Schreibweise
(„Sa, 24.10.“, „KW 43 · 19.–25.10.“). Unter jedem Feld steht zur Kontrolle,
wie es im Bild erscheint; ein Spiel außerhalb der gewählten Woche wird rot
markiert. Feld-Eigenschaft im Code: `picker: 'date' | 'time' | 'datetime' | 'week'`.

### Ergebnisse der Woche

Anlass `ergebnisse` (nur im Saison-Design, alle vier Formate): Woche plus bis
zu sechs Spiele mit Mannschaft, Gegner und Punkten. Die Punkte werden aus einer
Liste gewählt (0–10); Sieg / Remis / Niederlage bildet der Generator selbst.
„— kein Spiel —“ blendet die Zeile aus, ab fünf Spielen wird enger gesetzt.
Felder: `weZeitraum`, `weTeam1–6`, `weGegner1–6`, `weHeim1–6`, `weGast1–6`.

### Einladung

Anlass `einladung` (Knopf „Einladung“, nur im Saison-Design, Story & WhatsApp
und A4, Druck-Variante für den Aushang): für Vereinsmeisterschaft, Turnier,
Weihnachtsfeier. Stempel „Einladung“, Titel mit rotem Untertitel (z. B. Jahr),
Text, ein Kalenderblatt aus dem Datum (Wochentag · Tag · Monat), daneben Beginn,
Halle und Anmeldung, darunter 0–8 Programmpunkte (Anzahl wählbar) und ein rotes Banner
(`zusatz`). Kein Foto. Eigenes Datum und eigene Uhrzeit, damit der
Heimspiel-Termin unberührt bleibt. Felder: `titel`, `evUntertitel`, `text`,
`evDatum`, `evUhrzeit`, `halle`, `evAnmeldung`, `evProgAnzahl`, `evProg1–8`, `zusatz`
(Text bis 400 Zeichen, `maxByOcc`; Eingaben über der Anzahl blendet `upTo` aus);
berechnet: `evTitelText` (setzt in „…meisterschaft“ eine Trennstelle),
`evKalWochentag`, `evKalTag`, `evKalMonat`, `evUhrzeitText`, `evZeile1–8`.
Der Schrumpf-Rahmen endet oberhalb der Fußzeile (`bottom`, kein `padding-bottom`),
sonst zählt der Überstand nicht als zu voll.
Zu viel Text schrumpft gleichmäßig (`data-schrumpf-box`), ein zu langes Wort
im Titel wird kleiner statt zerrissen (`data-fit-line`).

### Weihnachten & Neujahr

Anlass `feiertage` (Knopf „Weihnachten & Neujahr“, nur im Saison-Design Hell
und Dunkel, Story und 4:5): Stempel „Winterpause“, ein Tannenbaum aus
Tischtennisbällen mit Stern, Titel mit roter zweiter Zeile, Text, darunter
„So geht's weiter“ mit Trainingsstart und dem ersten Spiel jeder Mannschaft im
neuen Jahr, rotes Banner (`zusatz`). Die Spielzeilen füllen sich aus dem
Spielplan (`wnVorbereiten`, im Dezember ab 1. Januar), Training startet
standardmäßig am ersten Di/Do ab dem 7. Januar. Vom 10.12. bis 6.1. steht der
Anlass oben unter „Steht gerade an“.
Felder: `titel`, `wnZeile2`, `text`, `wnTraining`, `wnTeam1–5`, `wnSpiel1–5`, `zusatz`.
Im Video fallen die Bälle nacheinander in den Baum und springen nach
(`data-anim="bounce"`), dahinter schneit es (`data-anim="schnee"`, läuft die
ganzen 15 s und steht im letzten Frame wie im Bild).

### Tabellen

Anlass `tabelle` (Knopf „Tabellen“, nur im Saison-Design, Story, 4:5, 1:1 und A4 – kein „Alle Formate“): Liga, „Stand vom“
und bis zu zehn Plätze mit Mannschaft, Spielen und Punkten. Die eigene
Mannschaft wird rot hinterlegt (`tbEigen` = Zeile, im Layout
`data-mark-if="tbEigen=3"` mit `data-mark-bg` / `data-mark-color`). Lange
Vereinsnamen schrumpfen in ihrer Spalte (`data-fit-line`, nicht unter
`data-min-fs`). Felder: `tbLiga`, `tbStand`, `tbEigen`, `tbName1–10`,
`tbSp1–10`, `tbPkt1–10`, `tbZone1–10`; der Rang `tbPl1–10` steht nicht im Formular.

**Fazit.** Unten im Bild steht ein kurzes Fazit (`tbFazitText`): der eigene
Text aus „Fazit“ oder, wenn das Feld leer ist, automatisch aus der Tabelle
(`tbFazitAuto()`): Platz 1 → „Herbstmeister!“ / „Meister!“ (sonst
„Tabellenführer!“), Aufstieg / Relegation nach Zone, darunter der Abstand in
Pluspunkten („Platz 3 – 2 Punkte hinter der Relegation“, „Platz 8 – 2 Punkte
zur Relegation“), sonst „solides Mittelfeld“ bzw. der Punktestand. Der
Zusatztext entfällt bei der Tabelle.

**Karussell als normaler Weg.** Sobald die automatischen Tabellen da sind,
stehen in Schritt 3 alle Mannschaften untereinander (Reihenfolge Herren 1, 2,
3, U19 1, U19 2, `TB_REIHENFOLGE`), je mit Stand der Halbrunde, Platz und
Fazit-Feld (grau der automatische Vorschlag). Ein Tipp auf eine Mannschaft
zeigt ihr Bild in der Vorschau; darunter blättert „‹ Bild 2 von 5 ›“. Die
Felder des gezeigten Bilds liegen eingeklappt unter „Bild n von Hand
anpassen“. Eigene Änderungen merkt sich der Generator je Mannschaft
(`karussellAnpassungen`, nur die Abweichungen vom click-TT-Stand); mit einem
neuen click-TT-Stand gelten wieder die frischen Zahlen, „auf click-TT-Stand
zurücksetzen“ verwirft sie vorher. In Schritt 4 ist „Karussell erstellen“
der Hauptknopf (ein Bild je Mannschaft plus gemeinsamer Beitragstext);
„Nur dieses Bild“ und das Video beziehen sich auf das gezeigte Bild. Die
beiden U19 spielen in derselben Gruppe: gleiche Tabelle, jeweils die eigene
Zeile hervorgehoben. Ohne automatische Tabellen bleibt der alte Weg
(Einfügen oder von Hand, ein Bild).

Kopfzeile: `tbKopf` (berechnet) zeigt am Ende einer Halbrunde „Ende
Hinrunde · So, 06.12.“ bzw. „Ende Rückrunde · …“, solange sie läuft nur
„Stand So, 06.12.“.

Auf- und Abstiegsplätze: ein schmaler Farbstreifen vor dem Platz (grün
Aufstieg, gelb Relegation, grau Abstieg) und darunter eine Legende, die nur
die vorkommenden Zonen zeigt. Im Layout `data-zone="tbZone3"` am Streifen,
`data-zone-legend` / `data-zone-key` an der Legende; Farben in
`TB_ZONE_FARBEN` (`app.js`). click-TT liefert die Zonen als Symbol vor der
Zeile (bei der Relegation steckt die Richtung nur im Bildnamen
`up_grey`/`down_grey`); beim Einfügen kommen sie nicht mit und lassen sich je
Platz unter „Auf-/Abstieg“ wählen.

Woher die Daten kommen:

* **Automatisch (Beta):** `tools/spielplan_holen.py` holt neben dem Spielplan
  die Mannschaften des Vereins (`clubTeams?club=4264`) und je Mannschaft die
  Tabelle ihrer Gruppe (`groupPage`), Schlüssel `tabellen` in `spielplan.json`.
  Schlägt nur der Tabellen-Abruf fehl, bleibt der letzte Stand stehen. Je
  Tabelle kommen die offenen Begegnungen der laufenden Halbrunde dazu
  (`offen`: Datum, Heim, Gast; aus dem Gruppen-Spielplan
  `groupPage…&displayTyp=vorrunde|rueckrunde&displayDetail=meetings`). Hat eine Gruppe mehr als zehn
  Mannschaften, kommt der Ausschnitt um die eigene Mannschaft.
* **Einfügen:** Tabelle in click-TT oder myTischtennis markieren, kopieren und
  unter „Tabelle selbst einfügen“ einfügen (`tabelleLesen()`); „Hohentengen“
  wird hervorgehoben.
* **Von Hand:** alle Felder lassen sich direkt ändern.

**Nur am Ende einer Halbrunde.** Gepostet wird die Tabelle erst, wenn alle
Mannschaften der Gruppe alle Spiele der Halbrunde gespielt haben: jede hat
n−1 Begegnungen (Hinrunde) bzw. 2·(n−1) (Rückrunde), n = Mannschaften in der
Gruppe (`tbHalbrunde()`). Geprüft wird die Spalte „Spiele“ in den Feldern,
egal ob automatisch, eingefügt oder von Hand. Vorher stehen in Schritt 4
statt der Export-Knöpfe ein Hinweis, wie viele Spiele noch fehlen. Die
Liste in Schritt 3 zeigt je Mannschaft „Hinrunde fertig“ oder „noch n
Spiele“. „Steht gerade an“ schlägt eine Tabelle nur vor, wenn ihre Halbrunde
fertig ist und die Mannschaft in den letzten sieben Tagen gespielt hat.
Zusätzlich gilt (Jans Vorgabe): Solange laut click-TT auch nur eine der fünf
Mannschaften noch Spiele der Halbrunde offen hat, sind alle Tabellen
gesperrt, auch die schon fertigen – gepostet wird gemeinsam. Der Hinweis
nennt dann, welche Mannschaften noch wie viele Spiele haben, und – aus den
offenen Begegnungen – ab wann es voraussichtlich frei ist („Gesperrt bis
voraussichtlich So, 13.12.“ = Tag nach dem letzten offenen Spiel,
`tbFreiAb()`). Hat eine offene Begegnung keinen Termin, entfällt das Datum.
Ausnahme (Jans Wunsch): **A4 geht jederzeit** mit dem aktuellen Stand, etwa
für den Aushang. Dort heißt der Hauptknopf „Alle 5 Tabellen als A4“ (ein Blatt
je Mannschaft), die Kopfzeile zeigt bis zum Ende der Halbrunde „Stand …“.
Grenzfall: Zieht eine Mannschaft zurück und click-TT führt sie weiter mit
weniger Spielen, wird die Halbrunde nie „fertig“.

### Spielerbilanzen

Anlass `bilanz` (Knopf „Spielerbilanzen“, nur A4 im Saison-Design Hell und
Druck, Druck vorgewählt): je Mannschaft ein Blatt mit den Bilanzen aus
click-TT. Je Spieler Rang (1.1 …), Name, Q-TTR, Einsätze, Bilanz je Position
(Herren 1–6, Jugend 1–4), Gesamtbilanz (positiv rot) und Siegquote; Spieler
ohne Einsatz fallen weg, Ersatzspieler (Rang aus einer anderen Mannschaft)
stehen grau unter einem Strich. Darunter alle Doppel-Paarungen (zweispaltig,
Namen kurz „A. Adams / P. Novotny“) und die Summe der Mannschaft
(Einzel · Doppel · Gesamt). Positionen ohne Wert fallen weg; fehlt in click-TT der Q-TTR
(neue Jugendspieler), steht „–“.

Schritt 3 hat keine Textfelder, nur Knöpfe: **Mannschaft** (Herren 1–3,
U19 1–2), **Zeitraum** (Hinrunde, Rückrunde, Saison = beide Halbrunden
zusammengezählt; ohne Wahl die laufende Halbrunde, d. h. Rückrunde, sobald
dort jemand gespielt hat) und **„Tabelle der Gruppe mit aufs Blatt“**: dann
steht oben die Tabelle (aktueller Stand, dieselben Werte wie im Anlass
„Tabellen“, eigene Änderungen dort gelten auch hier). In Schritt 4 ist
„Alle 5 Mannschaften als A4“ der Hauptknopf (mit PDF ein Dokument mit fünf
Seiten), „Nur dieses Blatt“ liefert die gezeigte Mannschaft. Mannschaften
ohne Einsatz im Zeitraum werden dabei übersprungen.

Passt nicht alles aufs Blatt (viele Spieler und Doppel, dazu die Tabelle),
werden Schrift und Zeilen gleichmäßig kleiner (`data-schrumpf-box`,
`data-schrumpf`, `data-luft`; `layoutSchrumpf()`).

Layout: Die Zeilen entstehen aus einer Vorlage (`data-liste="bzListe:spieler"`,
erste Zeile mit `data-zeile`, Zellen `data-wert="name"` usw.); Einträge können
Stile tragen (`data-stil-ersatz`, `data-stil-trenner`, `data-stil-plus`).
`data-spalte="bzListe:p5"` blendet eine Spalte aus, `data-spalten-fluss="2"`
lässt eine Liste spaltenweise in zwei Spalten laufen (`layoutListen()`).

Woher die Daten kommen:

* **Automatisch (Beta):** `tools/spielplan_holen.py` holt je eigene
  Mannschaft das Mannschaftsportrait (`teamPortrait`, Link von der
  Gruppenseite, `pageState=vorrunde|rueckrunde`; Jugendligen gibt es je
  Halbrunde als eigene Gruppe „… VR“ / „… RR“) und den Q-TTR aus der
  Mannschaftsmeldung (`clubPools?club=4264&contestType=Erwachsene|Jugend 19`).
  Schlüssel `bilanzen` in `spielplan.json`, je Mannschaft und Halbrunde.
  Kontaktdaten aus dem Mannschaftsportrait werden nicht übernommen. Scheitert
  nur der Bilanz-Abruf, bleibt der letzte Stand stehen.
* **Einfügen:** In click-TT das Mannschaftsportrait öffnen, die Tabelle
  „Spielerbilanzen“ kopieren und unter „Bilanz selbst einfügen“ einfügen
  (`bilanzLesen()`); gilt für die gewählte Mannschaft und Halbrunde und hat
  Vorrang vor dem automatischen Stand, bis man sie verwirft. Ohne
  Tabulatoren (manche Browser) kommt nur die Gesamtbilanz mit.

### Instagram-Account

Feld `insta` (Standard `@svhohentengen1948.tt`, pro Abteilung). Erscheint bei
**Mitglieder werben** als eigene Zeile unter Kontakt, im **Aushang A4**
(Heimspiel, Vereinsnachricht) und in der **Wochenvorschau** unten in der
Saisonleiste. In Instagram-Stories und Beiträgen zu Spielen bewusst nicht –
dort ist man schon auf dem Account.

Instagram-Account und Hashtags sind **fest** (`fixed: true`, kein Eingabefeld).
Ändern nur im Code bei `insta` bzw. `hashtags` in `app.js`.

### Beitragstext

Nach „Bild erstellen“, „Alle Formate auf einmal“ und „Video erstellen“ zeigt
das Fenster einen fertigen Beitragstext mit den Angaben aus dem Bild und den
Hashtags (`captionFor()` in `app.js`, ein Absatz je Anlass). Er lässt sich
dort noch ändern. „Teilen“ legt ihn zugleich in die Zwischenablage, denn
Instagram übernimmt beim Teilen nur die Datei; „Text kopieren“ geht immer.
Beim reinen A4-Aushang gibt es keinen Beitragstext.

### Spielplan aus click-TT

In Schritt 3 steht bei Heimspiel, Erinnerung, Ergebnis, Wochenvorschau und
Ergebnisse der Woche der Abschnitt **„Aus dem Spielplan“**:

* Heimspiel / Erinnerung: kommendes Heimspiel wählen → Mannschaft, Gegner,
  Datum, Uhrzeit, Liga und Halle sind gesetzt.
* Ergebnis: gespieltes Spiel wählen → zusätzlich Punkte und Ausgang.
* Wochenvorschau / Ergebnisse der Woche: „Spiele aus KW … übernehmen“ füllt
  bis zu sechs Spiele der gewählten Woche.

Alles bleibt danach von Hand änderbar, und ohne Spielplan läuft der Generator
wie bisher.

**Steht gerade an.** Sobald ein Spielplan da ist, zeigt Schritt 1 bis zu
vier Vorschläge (`anstehendeVorschlaege()` in `app.js`): heute daheim und noch
nicht angepfiffen → Erinnerung, Ergebnisse der letzten drei Tage → Ergebnis,
dazu Ergebnisse der Woche (Mo–Mi die vergangene, ab Do die laufende Woche,
ab zwei Ergebnissen), Wochenvorschau (Mo–Sa laufende, So nächste Woche) und
Heimspiele der nächsten sieben Tage → Heimspiel. Ein Tipp füllt die Felder
und springt wie ein Anlass-Tipp weiter.

**Woche automatisch.** Wochenvorschau und Ergebnisse der Woche stellen beim
Wählen die passende Woche ein (gleiche Regel) und füllen sie aus dem
Spielplan, in der laufenden Woche bei der Vorschau nur die noch kommenden
Spiele. Wechselt man unten die Woche, kommen deren Spiele. Wurde die Woche
schon einmal gefüllt und danach von Hand geändert, bleibt das stehen; „Änderungen
verwerfen, neu aus dem Spielplan“ holt den Spielplan-Stand zurück.

**Automatisch (Beta).** Die GitHub-Action `.github/workflows/spielplan.yml`
ruft mit `tools/spielplan_holen.py` mehrmals täglich den Vereinsspielplan der
Saison bei click-TT ab (TTBW, Vereinskennung `4264`, dazu die Spiellokale von
der Vereinsseite) und legt `spielplan.json` in den Branch **`spielplan-daten`**
– nur wenn sich etwas geändert hat. `main` und damit die Live-Seite bleiben
unberührt. Der Generator lädt die Datei beim Start über
`raw.githubusercontent.com` (`SPIELPLAN_URL` in `app.js`); in der Oberfläche
steht dann „Beta · Automatisch aus click-TT geladen“.

**Seit dem 10.12.2026 sperrt click-TT diesen Abruf (403, auch von der
Heimleitung).** Den Spielplan liefert seitdem Jans Raspberry Pi: Der dortige
Liveticker hat die Spielpläne aller Mannschaften ohnehin täglich frisch.
`tools/pi_spielplan.sh` läuft dort per cron (7:15 und 22:45), baut mit
`tools/spielplan_vom_ticker.py` daraus `spielplan.json` und schiebt sie in
`spielplan-daten`. Termine, Halle, Liga, Ergebnis und Verlegt-Kennzeichen
stehen im Gruppenspielplan des Tickers (`data/schedule_<gruppe>.json`); fehlt
etwas, gilt der alte Stand. Die offenen Spiele je Gruppe (Entsperr-Datum der
Tabellen) rechnet das Skript ebenfalls daraus.

Tabellen, Spielerbilanzen und Q-TTR holt der Ticker seit Dezember 2026 selbst
(`liga_daten.py` im Ticker, Datei `data/liga_<gruppe>.json`): nur wenn der
morgendliche Spielplan neue Ergebnisse zeigt, je Gruppe 1 Abruf für die
Tabelle, 1 für die Bilanzen der betroffenen Halbrunde und einmal je Halbrunde
die Mannschaftsmeldung. Fehlt eine Gruppe, bleibt dort der letzte Stand
(`tabellen_stand` = ältester Stand aller Tabellen). Der Zeitplan der Action
ist abgeschaltet.

**Lagebericht für das Home-Widget.** `tools/pi_status.sh` läuft auf dem Pi alle
30 Minuten per cron und schiebt mit `tools/pi_status.py` eine `status.json` in
den Branch **`status`** (immer genau ein Commit, per Force-Push). Darin: Zeit
und Laufzeit des Pi, ob der Ticker-Dienst läuft, der Lagebericht des Tickers
(`data/widget_status.json`: myTischtennis-Abfragen und Sperren, WhatsApp-Versand,
Alter der Spielpläne) und der letzte Lauf von `pi_spielplan.sh`
(`~/svh-spielplan-status.json`). Nur Zeiten, Zähler und ok/Fehler, weil die
Datei öffentlich ist. Ist sie älter als eine Stunde, ist der Pi aus oder
offline. Beide Pi-Skripte ersetzen sich nach einem erfolgreichen Lauf selbst
durch die Fassung aus `main`.

* Von Hand starten: GitHub → Actions → Spielplan → „Run workflow“.
* Schlägt der Abruf fehl, bleibt im Generator der letzte Stand stehen.
* myTischtennis.de lässt sich so nicht abrufen (Verifizierungsseite gegen
  Bots); click-TT liefert dieselben Daten.
* Ligakürzel werden ausgeschrieben (`E BOL` → Bezirksoberliga,
  `J19 KLB` → Jugend 19 Kreisliga B); Mannschaften aus Jugendligen werden U19.

**Von Hand.** Die Tabelle aus click-TT oder myTischtennis markieren, kopieren
und unter „Spielplan selbst einfügen“ einfügen (`spielplanLesen()`). Das hat
auf diesem Gerät Vorrang vor dem automatischen Spielplan, bis man „Wieder den
automatischen Spielplan nutzen“ wählt. Der Leser ist tolerant gegenüber der
Art, wie Browser Tabellen kopieren (Tabs, Zeilenumbrüche, mehrere
Leerzeichen). Gespeichert wird nur auf dem Gerät (`localStorage`, Schlüssel
`svh-media-generator-spielplan`).

### Als App auf dem Homescreen

`manifest.webmanifest` und die Symbole in `assets/icons/` sorgen dafür, dass
„Zum Home-Bildschirm“ (iPhone, Teilen-Menü) bzw. „App installieren“
(Android) das Vereinswappen zeigt und der Generator ohne Browserleiste
öffnet.

### Vorschläge beim Tippen

Gegner (auch in Wochenvorschau und Ergebnissen der Woche), Halle, Liga und
Sportplatz merken sich, was zuletzt **exportiert** wurde – nicht jeden
Tippstand. Beim nächsten Tippen schlägt das Gerät die Einträge vor (bis zu 40
je Art und Abteilung, neueste zuerst, Beispielwerte wie „TTC Musterstadt“
ausgenommen). Gespeichert wird nur auf dem jeweiligen Gerät
(`localStorage`, Schlüssel `svh-media-generator-verlauf`).

### Wochenvorschau

Anlass `wochenvorschau` (nur im Saison-Design, alle vier Formate): Zeitraum
plus bis zu sechs Spiele mit Mannschaft, Gegner, Tag & Uhrzeit und Heim /
Auswärts. Steht bei einem Spiel „— kein Spiel —“, verschwindet die Zeile im Bild
und die übrigen Felder dieses Spiels werden ausgeblendet. Heim = rote Marke,
Auswärts = nur Rahmen. Felder: `wvZeitraum`, `wvTeam1–6`, `wvGegner1–6`,
`wvTermin1–6`, `wvOrt1–6`.

### Neue Saison anlegen (z. B. 2027/28)

1. Neue Dateien `designs/saison-2027-28-dunkel.html` / `-hell.html` anlegen.
2. Im Manifest die bisherigen Saison-Einträge auf `"archiv": true` setzen und
   ihre Dateien nach `designs/archiv/` verschieben (Pfad anpassen).
3. Neue Einträge mit `"season": "2027/28"` **oben** ins Manifest.

## Neue Design-Vorlage

1. Neue Datei `designs/F.html` anlegen (am einfachsten `designs/H.html` kopieren).
   Sie enthält pro Anlass **und** Format einen Block:

```html
<div data-occasion="ankuendigung" data-format="post45"
     style="position:relative; width:1080px; height:1350px; …">…</div>
```

   `data-occasion` und `data-format` müssen den Kennungen aus den Tabellen oben
   entsprechen. Alles ist mit Inline-Styles gebaut, jeder Block exakt so groß wie
   sein Format.

2. Jeden veränderbaren Text in ein `<span data-field="…">` setzen:

| Feld | erscheint als Eingabe |
| --- | --- |
| `gegner` | Gegner |
| `liga` | Liga / Mannschaft |
| `datum` | Datum |
| `uhrzeit` | Uhrzeit |
| `halle` | Halle |
| `heim` | Eigene Mannschaft (Auswahl) |
| `punkteHeim` / `punkteGast` | Punkte eigene Mannschaft / Punkte Gegner |
| `toreHeim` / `toreGast` | Tore eigene Mannschaft / Tore Gegner (Fußball) |
| `halbzeit` | Halbzeitstand |
| `tor1` … `tor10` | Torschützen, eine Zeile je Tor |
| `ausgang` | Sieg / Niederlage / Unentschieden |
| `spielerName` / `spielerRolle` | Name / Mannschaft / Position |
| `titel` | Titel (pro Anlass) |
| `text` | Text (pro Anlass) |
| `zeiten` / `kontakt` | Trainingszeiten / Kontakt |
| `zusatz` | Zusätzlicher Text (pro Anlass) |
| `termin` | berechnet: Datum · Uhrzeit Uhr |
| `paarung` | berechnet: eigene Mannschaft – Gegner |
| `gegnerKuerzel` | berechnet: Monogramm für das Ersatzwappen |

   Feste Beschriftungen (HEIMSPIEL, LIGA, TERMIN, ENDSTAND …) bleiben normaler
   Text – dann sind sie nicht editierbar.

3. Bildplätze: `<img data-photo="haupt" …>` innerhalb eines Containers mit
   fester Größe. Ein Layout kann mehrere Plätze haben – jeder bekommt im
   Generator eine eigene Auswahl mit eigenem Ausschnitt:

| Platz | Bedeutung |
| --- | --- |
| `haupt` | Hauptfoto (`data-photo="1"` gilt als dasselbe) |
| `zweit` | zweites Foto |
| `gegner` | Gegner-Wappen: wird ganz gezeigt, nicht zugeschnitten |

   Zum Gegner-Wappen gehört ein Ersatzwappen, das der Generator ausblendet,
   sobald ein Logo gewählt ist:

```html
<div data-logo-fallback="gegner" style="…"><span data-field="gegnerKuerzel">TTC</span></div>
<img data-photo="gegner" alt="" style="…">
```
4. Farbfläche, die vom Ausgang abhängt: `data-outcome-bg="1"` am Element.
5. In `designs/manifest.json` ergänzen:

```json
{ "id": "F", "name": "Name der Vorlage", "description": "Kurzbeschreibung", "file": "designs/F.html" }
```

## Tischtennis-Objekt im Hintergrund

Layouts mit freier Fläche bekommen eine sehr blasse Schläger-Silhouette in den
Hintergrund. Sie wird groß gesetzt (bis 760 px) und von der freien Fläche
beschnitten, statt auf deren Höhe zu schrumpfen – ein angeschnittenes Blatt
ist als Schläger lesbar, ein kleines Objekt wäre nur ein Fleck.

Gemessen wird pro Layout, wo Fotos, Fußband und Textzeilen sitzen; geprüft
werden die ganze Breite sowie linke und rechte Hälfte einzeln, weil in dichten
Layouts oft nur eine Seite frei ist. Der Beschnitt umfasst genau die gemessene
Spalte, deshalb berührt die Silhouette nie Text.

Abdeckung (82 Layouts, nachgemessen):

| Design | Mit Schläger | Grund für den Rest |
| --- | --- | --- |
| Hell (D) | 20 von 21 | – |
| Standard (H) | 15 von 21 | sechs dichte Layouts ohne freie Fläche |
| Foto & Rot (B) | 1 von 3 | fast vollflächig belegt |
| Wappen (A), Anzeigetafel (C) | 0 von 3 | randlos aufgebaut, keine freie Fläche |
| Vollbild (E), Duell (F) | 0 von 31 | Foto füllt die Seite – zwei Bilder würden konkurrieren |

Insgesamt also 36 Layouts mit Schläger, 31 bewusst ohne (Foto füllt), 15 ohne
freie Fläche. In A, C und den dichten H-Layouts gäbe es kein Objekt ohne
Überdeckung von Text – wer dort eins will, muss im Layout Luft schaffen, nicht
die Schwelle in `applyDecor()` senken.

Die Schläger-Silhouette stammt aus **Game Icons** (Delapouite),
Lizenz **CC BY 3.0** – https://game-icons.net. Die Namensnennung erfüllt
dieser Abschnitt; auf den Bildern selbst ist kein Hinweis nötig.
Der Ball ist eigene Geometrie.

Steuern lässt sich das in `app.js` in `applyDecor()`: Deckkraft über `ink`
und `strong`, Mindestgröße über die Schwelle `200 * s`.

## Gegner-Wappen

Fremde Vereinswappen sind nicht privat, deshalb liegen sie offen in `logos/` –
kein Passwort. Neues Wappen: Datei nach `logos/` hochladen und eine Zeile
in `logos/manifest.json` ergänzen:

```json
[ { "file": "logos/ttc-musterstadt.png", "name": "TTC Musterstadt" } ]
```

PNG mit transparentem Hintergrund ist am besten – der Generator lässt die
Transparenz unangetastet. Wer nichts hochlädt, nimmt im Generator „Logo vom
Gerät"; ohne Logo zeigt das Layout das Ersatzwappen mit dem Monogramm des
Gegners (aus dem Namen gebildet, z. B. TTC Musterstadt → TTCM).

## Eigene Mannschaft

`FIELDS` enthält das Feld `heim` mit der Liste der Mannschaften
(SV Hohentengen, 2, 3, U19, U19 2). Neue Mannschaft = eine Zeile mehr in
`options`; die Layouts brauchen keine Änderung.

## Neuer Anlass oder neues Feld

Beides steht oben in `app.js`: `OCCASIONS` (Anlässe), `FORMATS` (Formate),
`FIELDS` (Eingabefelder). Ein Feld mit `scope: 'occasion'` hat je Anlass einen
eigenen Wert, `computed` baut sich aus anderen Feldern. Danach den Anlass in
mindestens einem Design als Block anlegen — sonst taucht er nicht auf.

## Torschützen im Fußball-Ergebnis

Bis zu zehn Tore lassen sich eintragen, eine Zeile je Tor, Format
`12' Max Mustermann`. Der Generator macht daraus die fertige Liste:

* **Mehrfachtorschützen** stehen einmal da, die Minuten dahinter
  (`Max Mustermann 4' 39' 79'`).
* **Gegentore** markiert man mit einem `G` am Zeilenanfang – sie erscheinen grau.
* Ab **sieben Zeilen** läuft die Liste zweispaltig, die Schrift wird kleiner;
  ein 8:2 passt damit noch in die Kachel.
* Leere Zeilen verschwinden, ein 1:0 sieht also genauso sauber aus.

Endstand (`toreHeim`/`toreGast`), Halbzeitstand und Ausgang bleiben eigene
Felder – die Liste darf auch unvollständig sein.

Im Layout braucht es dafür nur einen Rahmen mit `data-goals="1"` (plus
`data-goal-name`, `data-goal-min`, `data-goal-gap` als Grundgrößen) und darin
zehn Zeilen mit `data-goal-row="1"`, `data-hide-empty="torN"` und
`<span data-field="torN">`. Spaltenzahl, Schriftgrade und Minutenfarbe setzt
`app.js` beim Zeichnen.

## Quelle der Story-Designs A–C

Sie stammen aus dem Design-Board `Instagram Story Template.dc.html` im
Omelette-Projekt. Änderungen dort werden nach `designs/` übertragen.
Das Fußball-Design `designs/R.html` kommt genauso aus `Fussball-Design.dc.html`.

## Video-Export

Neben „Bild erstellen“ gibt es bei animierten Layouts **„Video erstellen“**: das
Layout baut sich in rund acht Sekunden auf und bleibt dann stehen, insgesamt
15 Sekunden. Heraus kommt ein MP4 (H.264), das sich direkt nach Instagram oder
WhatsApp teilen lässt. Ton hat das Video keinen – Musik legt man in Instagram
selbst darauf.

Der Knopf erscheint nur, wenn das Layout mindestens ein `data-anim` enthält und
das Format nicht A4 ist. Der PNG-Export ist davon unberührt.

Animiert sind in den Saison-Designs (dunkel und hell) alle neun Anlässe, jeweils
als Story, 4:5 und 1:1:

| Anlass | Der Aufbau in Stichworten |
| --- | --- |
| Heimspiel | Foto zoomt, Wappen, Etikett „Heimspiel“ stempelt auf, eigene Mannschaft, „gegen“, Gegner, Netzlinie, Liga / Termin / Halle, roter Kasten, Hinweiszeile |
| Ergebnis | Foto zoomt, Kopfzeile, beide Mannschaftszeilen, Punkte zählen hoch, Ausgang-Plakette, Liga, Zusatztext |
| Wochenvorschau | Wappen, Etikett, Zeitraum, Überschrift, dann Spielzeile für Spielzeile mit Heim/Auswärts-Marke, zuletzt der Zusatztext |
| Ergebnisse der Woche | wie Wochenvorschau, dazu zählen je Zeile die Punkte hoch und der Ausgang ploppt auf |
| Tabelle | Wappen, Etikett, Stand, Liga, Spaltenköpfe, dann Platz für Platz von oben |
| Erinnerung | Wappen, „Heute Abend“, Uhrzeit ploppt auf, roter Kasten, Zusatztext, Verpflegungszeile |
| Spielerporträt | Foto zoomt, Wappen, „Aus der Mannschaft“, Name, Rolle, Netzlinie, Text |
| Mitglieder werben | Foto zoomt, Wappen, „Tischtennis beim SVH“, Titel, Text, Netzlinie, Training / Kontakt / Instagram |
| Vereinsnachricht | Wappen, „Abteilung Tischtennis“, Titel, Text, Fußzeile mit Strich, der sich aufzieht |

Die genauen Zeiten stehen in `docs/PLAN-video-export.md`, Abschnitte 4 und 4a.

**Der letzte Frame entspricht dem PNG-Export.** Alle Effekte enden im
Ruhezustand des Layouts. Wer das Video anhält, sieht also das Bild.

Eine Ausnahme: `kenburns`. Das Foto zoomt bewusst über die ganzen 15 Sekunden
weiter und steht am Ende auf 1.12 — so wirkt das Standbild nach dem Aufbau
nicht eingefroren. Außerhalb des Fotokastens stimmt der letzte Frame mit dem
PNG überein, im Fotokasten ist er näher herangezoomt.

| | |
| --- | --- |
| Auflösung | 1× Layoutgröße: Story 1080 × 1920, 4:5 1080 × 1350, 1:1 1080 × 1080 |
| Bildrate | 30 fps |
| Dauer | 15 s, je Layout über `data-anim-duration` am Wurzelknoten änderbar |
| Codec | H.264, 8 Mbit/s, Keyframe alle 2 s, MP4 mit `moov` vorne |

Anders als beim Bild wird **nicht** in doppelter Auflösung gerendert: 4K-Video
zu kodieren scheitert auf vielen Handys.

**Voraussetzung ist WebCodecs:** Chrome, Edge und Safari ab iOS 17. Ältere
Browser zeigen beim Klick einen Hinweis, der Generator läuft normal weiter.
Die Video-Bibliothek (mediabunny) wird erst beim ersten Klick nachgeladen.

### Vorschau ohne Export

Neben „Video erstellen" steht **„▶ Bewegung ansehen"**. Sie spielt die Animation
direkt im Vorschaurahmen ab, ohne zu kodieren – gut, um Tempo und Reihenfolge
zu prüfen, bevor man eine Datei erzeugt. Darunter erscheinen ein Zeitbalken
sowie „Nochmal" und „Schließen".

Die Vorschau nutzt dieselben Ebenen und dasselbe Compositing wie der Export,
zeigt also genau das, was später im Video steht. Sie schließt sich von selbst,
sobald sich Text, Format, Anlass oder Design ändern – sonst liefe eine
veraltete Fassung weiter.

Die vorbereiteten Ebenen werden gemerkt: „Nochmal" startet sofort, und ein
anschließendes „Video erstellen" spart sich das erneute Rendern.

### Am Handy ausprobieren

WebCodecs und `navigator.share` laufen nur in einem „secure context", also
über HTTPS oder `localhost`. Ein einfaches `python3 -m http.server` reicht
dafür nicht: über `http://192.168.x.x` bleibt „Video erstellen" wirkungslos,
während der Bild-Export dort normal funktioniert.

```bash
python3 dev/handy-test.py
```

Das Skript nennt die Adresse, unter der das Handy im selben WLAN den Rechner
erreicht (z. B. `https://192.168.178.45:8443/`). Das Zertifikat ist
selbstsigniert, der Browser warnt also beim ersten Aufruf — iOS „Details
einblenden" → „Diese Website besuchen", Android „Erweitert" → „Weiter zu …".
Das Zertifikat liegt in `dev/.zertifikat/` (nicht im Repo) und wird
wiederverwendet, solange der Rechner dieselbe IP hat.

### Wie ein Layout animiert wird

Das Verhalten steht in `data-`Attributen am Layout, nicht in `video.js`.
Layouts ohne diese Attribute bleiben, wie sie sind.

| Attribut | Werte | Bedeutung |
| --- | --- | --- |
| `data-anim` | siehe Tabelle unten | Effekt |
| `data-anim-delay` | Sekunden, Standard `0` | Start |
| `data-anim-dur` | Sekunden, Standard `1.2` (`count`: `1.5`) | Länge |
| `data-anim-dist` | Pixel, Standard `120` | Weg bei `slide-*` |
| `data-anim-origin` | `mitte` (Standard), `links`, `rechts` | Ursprung beim Skalieren |

Effekte:

| Effekt | Was passiert |
| --- | --- |
| `fade` | Deckkraft 0 → 1 |
| `slide-up` / `slide-down` / `slide-left` / `slide-right` | fährt um `dist` Pixel ein, dabei einblendend |
| `scale-in` | Skalierung 0.85 → 1, einblendend |
| `pop` | Skalierung 0 → 1 mit Überschwinger |
| `stamp` | Skalierung 1.7 → 1 mit Überschwinger, für die schrägen roten Etiketten |
| `wipe-right` | wird von links nach rechts aufgedeckt |
| `kenburns` | Foto zoomt über die ganze Videodauer von 1.0 auf 1.12 |
| `count` | Zahl zählt von 0 auf den Endwert hoch |
| `static` | immer voll sichtbar; nur damit die Ebene über einer animierten Ebene liegt (z. B. der Verlauf über dem zoomenden Foto) |

`count` gilt nur für ganze Zahlen von 0 bis 20; bei allem anderen wird
automatisch `fade` daraus. Eine im Layout gesetzte Drehung (`rotate(-2.5deg)`)
bleibt bei allen Skalierungs-Effekten erhalten.

**Listen mit wechselnd vielen Zeilen** (Wochenvorschau, Ergebnisse der Woche)
bekommen am Listen-Container:

| Attribut | Bedeutung |
| --- | --- |
| `data-anim-stagger` | Abstand der Zeilenstarts in Sekunden |
| `data-anim-stagger-start` | wann die erste Zeile startet |

Ausgeblendete Zeilen (`data-hide-empty`) werden übersprungen. Delays von
Elementen **innerhalb** einer Zeile gelten relativ zum Start dieser Zeile.
Ein Element nach der Liste bekommt `data-anim-after="list"`: es startet,
nachdem die letzte Zeile begonnen hat, plus seinem eigenen Delay.

Verschachtelung ist erlaubt: ein `data-anim` in einem anderen `data-anim` wird
in der Eltern-Ebene ausgeblendet und separat gezeichnet, seine Bewegung addiert
sich zur Eltern-Ebene. So zählt der Punktestand hoch, während seine Zeile noch
einfährt.

### Wie es technisch läuft

**Immer nur ein Export auf einmal.** Beim Vorbereiten der Ebenen werden Teile
des Layouts kurz ausgeblendet und danach wieder eingeblendet. Liefe ein
zweiter Export gleichzeitig, würde er diesen Zwischenzustand als Normalzustand
missverstehen und am Ende wiederherstellen — der Bild-Export lieferte dann ein
fast leeres Bild, ohne jede Fehlermeldung. Darum sperren „Bild erstellen",
„Alle Formate auf einmal", „Video erstellen" und „▶ Bewegung ansehen" einander, solange
einer von ihnen arbeitet.

Wie beim PNG-Export wird jede Ebene geprüft und notfalls neu gerendert:
html-to-image lässt ein frisch gesetztes, großes Foto gelegentlich aus. Bleibt
eine Ebene vollständig durchsichtig, obwohl ihr Element sichtbar ist, wird bis
zu viermal neu gerendert — sonst fehlte das Foto im Video, während es im Bild
zu sehen ist.

Nicht jeder Frame wird per html-to-image gerendert – das wäre am Handy zu
langsam. Stattdessen wird das Layout einmal ohne die animierten Elemente
gerendert (Grundebene) und dann je animiertem Element einmal mit transparentem
Grund, zugeschnitten auf dessen Rechteck. Pro Frame zeichnet `video.js` diese
Bitmaps mit Verschiebung, Skalierung und Deckkraft auf ein Canvas; kodiert wird
per WebCodecs, gemuxt per mediabunny.

Ein Story-Video mit 450 Frames entsteht am Rechner in rund drei Sekunden.

## Nach dem Hochladen: Versionsnummer

In `index.html` hängen `app.js`, `app.css` und `video.js` mit `?v=…` (Datum) an.
Bei jeder Änderung an einer dieser Dateien das Datum erhöhen – sonst zeigen
Browser und Handys bis zu einigen Stunden noch die alte, zwischengespeicherte
Version.

## Exportgröße

Story, 4:5 und 1:1 werden in doppelter Auflösung gerendert (2160 px breit) und
dann sauber auf genau 1080 px Breite halbiert (`out: 1` in `FORMATS`,
`shrinkPng`). So muss Instagram nichts mehr umrechnen – größere Bilder
verkleinert es selbst, mit gröberem Filter, und kleine Schrift wirkt weich.
Der A4-Aushang in 2480 × 3508 (300 dpi), wahlweise als PNG oder PDF
(Umschalter „Datei“ über den Knöpfen, gemerkt im Gerät). Das PDF schreibt
`a4PdfBauen()` ohne Bibliothek selbst: je Seite das Blatt als JPEG (Qualität
0,92) in voller A4-Größe; mehrere A4-Blätter (z. B. „Alle 5 Tabellen als A4“)
werden ein PDF mit mehreren Seiten. Fotos werden intern mit bis zu
2600 px Kantenlänge gehalten (`PHOTO_MAX`).
