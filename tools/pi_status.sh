#!/bin/sh
# Läuft per cron auf Jans Raspberry Pi: fasst den Lagebericht für das
# Home-Widget zusammen (tools/pi_status.py) und schiebt status.json in den
# Branch „status“. Der Branch hat immer genau einen Commit (Force-Push), damit
# kein Verlauf wächst. Wird die Datei älter als eine Stunde, zeigt das Widget
# „Pi stumm“ (nach 1 Std.): dann läuft dieses Skript nicht mehr, also ist der Pi aus oder
# ohne Netz.
#
# Einrichten (einmalig):  crontab -e
#   */5 * * * * $HOME/bin/pi_status.sh >> $HOME/svh-status.log 2>&1
#
# Nach einem erfolgreichen Lauf ersetzt sich das Skript selbst durch die
# Fassung aus main.
set -eu
REPO_URL="${SVH_REPO:-https://github.com/janvollmuth/sv-hohentengen-tt-media-generator.git}"
ORDNER="${SVH_STATUS_ORDNER:-$HOME/svh-status}"
TICKER="${SVH_TICKER:-$HOME/myTTTickerBot-env/data}"
SPIELPLAN_STATUS="${SVH_SPIELPLAN_STATUS:-$HOME/svh-spielplan-status.json}"
DIENST="${SVH_DIENST:-myTTTickerBot}"
SKRIPT_REF="${SVH_SKRIPT_REF:-main}"
SELBST="$(readlink -f "$0")"

mkdir -p "$ORDNER"
cd "$ORDNER"
if [ ! -d .git ]; then
  git init -q
  git remote add origin "$REPO_URL"
fi
git fetch -q --depth 1 origin "+$SKRIPT_REF:refs/remotes/origin/skript"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
git show origin/skript:tools/pi_status.py > "$TMP/lagebericht.py"

DIENST_STATUS=$(systemctl is-active "$DIENST" 2>/dev/null || true)
python3 -I "$TMP/lagebericht.py" --ticker "$TICKER" --spielplan-status "$SPIELPLAN_STATUS" \
  --dienst "${DIENST_STATUS:-unbekannt}" status.json

# Ein Commit ohne Vorgänger, jedes Mal neu: der Branch bleibt winzig.
git add status.json
BAUM=$(git write-tree)
COMMIT=$(git -c user.name='SVH-Pi' -c user.email='github-actions@users.noreply.github.com' \
  commit-tree "$BAUM" -m 'Lagebericht vom Pi')
git push -q -f origin "$COMMIT:refs/heads/status"
git prune --expire=now 2>/dev/null || true

if git show origin/skript:tools/pi_status.sh > "$SELBST.neu" 2>/dev/null \
   && ! cmp -s "$SELBST.neu" "$SELBST"; then
  chmod +x "$SELBST.neu" && mv "$SELBST.neu" "$SELBST" && echo "$(date '+%F %T') Skript erneuert."
fi
rm -f "$SELBST.neu"
