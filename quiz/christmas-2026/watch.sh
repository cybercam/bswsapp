#!/usr/bin/env bash
# The verse show's watcher and phone buttons (cloud server).
#   watch.sh watch    every 2 minutes from the timer bsws-studio-watch: phone alert (ntfy) when something breaks and when it is fine again
#   watch.sh status | end | on    used by kit/cloud/phone-gate.sh (the iPhone's Status and End buttons)
set -uo pipefail
UNIT=${STUDIO_UNIT:-bsws-studio-1224}; UNTIL=${STUDIO_UNTIL:-2026-12-24T20:57}
HERE=$HOME/stream/christmas-studio; CFG=$HOME/.config/bsws; LOG=$HOME/stream/logs/studio.log; ST=$HOME/stream/logs/studio-watch
export XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-/run/user/$(id -u)}
mkdir -p "$ST"; ID=$(cat "$CFG/studio-live-id" 2>/dev/null); LINK="https://youtube.com/live/$ID"
on() { systemctl --user is-active -q "$UNIT"; }
before_end() { (( $(date +%s) < $(TZ=Asia/Kolkata date -d "${UNTIL/T/ }" +%s) )); }
push() { # title, text, priority
  [[ -n ${DRY:-} ]] && { echo "ALERT [$3] $1: $2"; return; }
  local t; t=$(cat "$CFG/ntfy-topic" 2>/dev/null); [[ -n $t ]] || return 0
  curl -s -m 15 -H "Title: $1" -H "Priority: $3" -H "Click: https://studio.youtube.com/video/$ID/livestreaming" -d "$2" "https://ntfy.sh/$t" >/dev/null || true; }
start() { systemd-run --user --unit="$UNIT" -p Restart=on-failure -p RestartSec=5 -p KillMode=mixed -p TimeoutStopSec=25 -p MemoryMax=4G -p WorkingDirectory="$HERE" -p StandardOutput=append:"$LOG" -p StandardError=append:"$LOG" /usr/bin/node "$HERE/stream.mjs" --party --until "$UNTIL" >/dev/null 2>&1; }
sent() { ss -tinp 2>/dev/null | grep -A1 '"ffmpeg"' | grep -o 'bytes_sent:[0-9]*' | cut -d: -f2 | sort -n | tail -1; } # bytes sent on ffmpeg's connection
problems() {
  curl -sf -m 8 http://127.0.0.1:8787/api/state >/dev/null || echo "the cards are not answering"
  local a b; a=$(sent); sleep 6; b=$(sent)
  # sound alone is about 96 kB in 6 seconds
  if [[ -z $a || -z $b ]]; then echo "nothing is being sent to YouTube"; elif (( b > a && b - a < 60000 )); then echo "the connection to YouTube is very slow"; elif (( b == a )); then echo "sending to YouTube has stopped"; fi
  pgrep -f yt-comments.mjs >/dev/null || echo "the comment reader is down"
  local page; page=$(curl -s -m 15 -A 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0 Safari/537.36' -H 'Accept-Language: en' -H 'Cookie: CONSENT=YES+1' "https://www.youtube.com/live_chat?is_popout=1&v=$ID")
  # an empty or odd page is YouTube's hiccup, not ours: only a proper page without an open chat counts
  [[ ${#page} -gt 20000 ]] && ! grep -qE '"(invalidation|timed|reload)ContinuationData"' <<<"$page" && echo "YouTube says the live chat is closed (has the live ended?)"
  (( $(df --output=avail -k "$HOME" | tail -1) > 2000000 )) || echo "the disk is almost full"
}
case ${1:-status} in
 on) on ;;
 watch)
  [[ -f $ST/stopped ]] && exit 0
  if ! before_end; then [[ -f $ST/finished ]] || { touch "$ST/finished"; push "Verse show finished" "$(bash "$0" scores)" default; }; exit 0; fi
  if ! on; then start; sleep 20; on && push "Verse show restarted" "It had stopped and I started it again. $LINK" high || push "Verse show is DOWN" "It stopped and did not start again. Open the cloud server." urgent; exit 0; fi
  now=$(problems); was=$(cat "$ST/now" 2>/dev/null); echo "$now" > "$ST/now"   # twice in a row before an alert: the show repairs small things itself
  if [[ -n $now && -n $was && ! -f $ST/alerted ]]; then touch "$ST/alerted"; push "Verse show: problem" "$now" urgent
  elif [[ -z $now && -f $ST/alerted ]]; then rm -f "$ST/alerted"; push "Verse show is fine again" "$LINK" default; fi
  [[ -n $now ]] && echo "$(date '+%F %T') $(tr '\n' ';' <<<"$now")" >> "$ST/log"; exit 0 ;;
 scores) python3 -I - "$HERE/christmas-scores.json" <<'P'
import json,sys
try:p=[x for x in json.load(open(sys.argv[1])).values() if not x.get('hidden') and x['pts']>0]
except Exception:p=[]
p.sort(key=lambda x:(-x['pts'],x['at']))
print(f"{len(p)} people have points"+(': ' if p else ''),', '.join(f"{x['name']} {x['pts']}" for x in p[:5]),sep='')
P
 ;;
 status)
  on && echo "ON: verse show, until ${UNTIL#*T}" || { echo "OFF: verse show is not running"; exit 0; }
  p=$(problems); echo "${p:-Everything is working}"; bash "$0" scores
  echo "Comments today: $(tail -n +"$(grep -n 'Full day armed' "$LOG" | tail -1 | cut -d: -f1)" "$LOG" | grep -c ' → ')"; echo "$LINK" ;;
 end) touch "$ST/stopped"; systemctl --user stop "$UNIT"; echo "Verse show stopped. YouTube ends the live a little later."; bash "$0" scores ;;
esac
