#!/bin/sh
# Läuft per cron auf Jans Raspberry Pi: baut spielplan.json aus den Daten des
# Liveticker (tools/spielplan_vom_ticker.py) und schiebt sie in den Branch
# „spielplan-daten“, den der Generator beim Start lädt. Ruft selbst nichts bei
# click-TT oder myTischtennis ab. Push läuft über die gh-Anmeldung des Pi.
#
# Einrichten (einmalig):  crontab -e
#   15 7 * * *  $HOME/bin/pi_spielplan.sh >> $HOME/svh-spielplan.log 2>&1
#   45 22 * * * $HOME/bin/pi_spielplan.sh >> $HOME/svh-spielplan.log 2>&1
#
# Jeder Lauf hinterlässt ~/svh-spielplan-status.json (Zeit, ok, Exit-Code,
# hochgeladen). tools/pi_status.sh meldet das ans Home-Widget. Nach einem
# erfolgreichen Lauf ersetzt sich das Skript selbst durch die Fassung aus main.
set -eu
REPO_URL="${SVH_REPO:-https://github.com/janvollmuth/sv-hohentengen-tt-media-generator.git}"
ORDNER="${SVH_ORDNER:-$HOME/svh-spielplan}"
TICKER="${SVH_TICKER:-$HOME/myTTTickerBot-env/data}"
SKRIPT_REF="${SVH_SKRIPT_REF:-main}"   # Branch, aus dem das Umwandlungsskript kommt
STATUS_DATEI="${SVH_SPIELPLAN_STATUS:-$HOME/svh-spielplan-status.json}"
SELBST="$(readlink -f "$0")"
TMP=""
HOCHGELADEN=false

fertig() {
  code=$?
  [ -n "$TMP" ] && rm -rf "$TMP"
  if [ "$code" -eq 0 ]; then ok=true; else ok=false; fi
  printf '{"zeit": "%s", "ok": %s, "code": %s, "hochgeladen": %s}\n' \
    "$(date -Iseconds)" "$ok" "$code" "$HOCHGELADEN" > "$STATUS_DATEI.tmp" \
    && mv "$STATUS_DATEI.tmp" "$STATUS_DATEI"
}
trap fertig EXIT

selbst_erneuern() {
  # Neue Datei daneben und per mv tauschen: die laufende Shell liest weiter die alte.
  if git show origin/skript:tools/pi_spielplan.sh > "$SELBST.neu" 2>/dev/null \
     && ! cmp -s "$SELBST.neu" "$SELBST"; then
    chmod +x "$SELBST.neu" && mv "$SELBST.neu" "$SELBST" && echo 'Skript erneuert.'
  fi
  rm -f "$SELBST.neu"
}

date '+%F %T'
if [ ! -d "$ORDNER/.git" ]; then
  git clone -q --depth 1 --branch spielplan-daten "$REPO_URL" "$ORDNER"
fi
cd "$ORDNER"
git fetch -q --depth 1 origin "+spielplan-daten:refs/remotes/origin/spielplan-daten" \
  "+$SKRIPT_REF:refs/remotes/origin/skript"
git checkout -q -B spielplan-daten origin/spielplan-daten
TMP=$(mktemp -d)
git show origin/skript:tools/spielplan_vom_ticker.py > "$TMP/umwandeln.py"
python3 -I "$TMP/umwandeln.py" "$TICKER" spielplan.json
git add spielplan.json
if ! git diff --cached --quiet; then
  git -c user.name='SVH-Pi' -c user.email='github-actions@users.noreply.github.com' \
    commit -qm 'Spielplan aktualisiert (Liveticker)'
  git push -q origin HEAD:spielplan-daten
  HOCHGELADEN=true
  echo 'Hochgeladen.'
fi
selbst_erneuern
