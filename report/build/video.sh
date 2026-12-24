#!/usr/bin/env bash
# Нағыз демо-скриншоттардан қазақша жазулы слайд-видео құрастырады.
set -euo pipefail
cd "$(dirname "$0")/../.."
ROOT="$PWD"
SHOTS="$ROOT/demo-out"
OUT="$ROOT/report/demo-video.mp4"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

W=1280; H=720
BG="#EEF1F5"; DARK="#1C2430"; INK="#1C2430"; RED="#E1251B"; MUTE="#6E7A88"; GREEN="#1F9D57"
F="DejaVu Sans"

say() { printf '%s\n' "$*"; }

# ---- ортақ элементтер ----
redsq() { magick -size 38x38 xc:none -fill "$RED" -draw 'roundrectangle 0,0,37,37,8,8' \
  -fill white -font "DejaVu-Sans-Bold" -pointsize 22 -gravity center -annotate +0+0 'С' "$1"; }
pango_png() { magick -background none pango:"$1" "$2"; }

redsq "$WORK/sq.png"
pango_png "<span font=\"$F Bold 15\" foreground=\"$INK\">САПАР </span><span font=\"$F Bold 15\" foreground=\"$RED\">ЛОГИСТИКА</span>" "$WORK/wm.png"
pango_png "<span font=\"$F Bold 15\" foreground=\"#FFFFFF\">САПАР </span><span font=\"$F Bold 15\" foreground=\"$RED\">ЛОГИСТИКА</span>" "$WORK/wm_w.png"
pango_png "<span font=\"$F 13\" foreground=\"$MUTE\">Оқу стенді · ойдан шығарылған ұйым · нақты деректер жоқ</span>" "$WORK/foot.png"

# ---- сценарий слайды (скриншот + жазу) ----
scene() {
  local out="$1" num="$2" title="$3" sub="$4" shot="$5"
  pango_png "<span font=\"$F Bold 28\" foreground=\"$RED\">$num</span><span font=\"$F Bold 28\" foreground=\"$INK\">   $title</span>" "$WORK/t.png"
  pango_png "<span font=\"$F 18\" foreground=\"$MUTE\">$sub</span>" "$WORK/s.png"
  magick "$SHOTS/$shot" -resize 650x -bordercolor '#E2E7ED' -border 1 \
    \( +clone -background '#8D99A8' -shadow 55x12+0+10 \) +swap -background none -layers merge +repage "$WORK/card.png"
  local cw cx; cw=$(magick identify -format '%w' "$WORK/card.png"); cx=$(( (W - cw) / 2 ))
  magick -size ${W}x${H} xc:"$BG" \
    "$WORK/sq.png"  -geometry +50+30 -composite \
    "$WORK/wm.png"  -geometry +98+38 -composite \
    "$WORK/t.png"   -geometry +52+80 -composite \
    "$WORK/s.png"   -geometry +54+130 -composite \
    "$WORK/card.png" -geometry +${cx}+166 -composite \
    "$WORK/foot.png" -geometry +52+690 -composite \
    "$out"
}

# ---- титул (қою фон) ----
title_slide() {
  pango_png "<span font=\"$F Bold 14\" foreground=\"$RED\">СТЕНД ДЕМОНСТРАЦИЯСЫ · ЕМТИХАНДЫҚ ЖОБА</span>" "$WORK/ti_k.png"
  pango_png "<span font=\"$F Bold 42\" foreground=\"#FFFFFF\">Фишингке төзімді аутентификация:</span>\n<span font=\"$F Bold 42\" foreground=\"#FFFFFF\">FIDO2/WebAuthn және TOTP</span>" "$WORK/ti_t.png"
  pango_png "<span font=\"$F 20\" foreground=\"#C7D0DB\">«Сапар Логистика» ЖШС қызметкерлер порталы</span>" "$WORK/ti_s.png"
  pango_png "<span font=\"$F 16\" foreground=\"#8E9AA8\">[Аты-жөні] · МНИС-26 · Есенов университеті · Ақтау, 2026</span>" "$WORK/ti_a.png"
  magick -size ${W}x${H} xc:"$DARK" \
    "$WORK/sq.png"   -geometry +80+70 -composite \
    "$WORK/wm_w.png" -geometry +128+78 -composite \
    "$WORK/ti_k.png" -geometry +82+210 -composite \
    "$WORK/ti_t.png" -geometry +80+245 -composite \
    "$WORK/ti_s.png" -geometry +82+390 -composite \
    "$WORK/ti_a.png" -geometry +82+470 -composite \
    "$1"
}

# ---- нәтиже слайды ----
results_slide() {
  pango_png "<span font=\"$F Bold 32\" foreground=\"$INK\">Эксперимент нәтижелері</span>" "$WORK/r_h.png"
  magick -size ${W}x${H} xc:"$BG" \
    "$WORK/sq.png" -geometry +50+30 -composite \
    "$WORK/wm.png" -geometry +98+38 -composite \
    "$WORK/r_h.png" -geometry +52+90 -composite "$1"
  # үш карта
  local y=200
  card_row() { # $1 big $2 color $3 text
    magick -size 1140x120 xc:white -fill "$3" -draw 'roundrectangle 0,0,1139,119,14,14' "$WORK/rc.png"
    pango_png "<span font=\"$F Bold 38\" foreground=\"$2\">$1</span>" "$WORK/rb.png"
    magick -background none -size 700x pango:"<span font=\"$F 19\" foreground=\"$INK\">$4</span>" "$WORK/rt.png"
    magick "$5" \
      "$WORK/rc.png" -geometry +70+${y} -composite \
      "$WORK/rb.png" -geometry +100+$((y+38)) -composite \
      "$WORK/rt.png" -geometry +480+$((y+40)) -composite \
      "$5"
    y=$((y+140))
  }
  card_row "0% · 100%" "$GREEN" "white" "Фишинг (E1): кілт — 0%, құпиясөз/TOTP — 100%" "$1"
  card_row "100%→0%" "$RED" "white" "TOTP replay (E3): күшейтілген режимде жабылды" "$1"
  card_row "118 мс" "$GREEN" "white" "Кіру уақыты (E6): passkey ең жылдам, 1 әрекет" "$1"
}

# ---- қорытынды (қою фон) ----
outro_slide() {
  pango_png "<span font=\"$F Bold 40\" foreground=\"#FFFFFF\">Қорытынды</span>" "$WORK/o_h.png"
  pango_png "<span font=\"$F 22\" foreground=\"#E6EAF0\">Фишингке төзімділік қолданушының ұқыптылығына емес,</span>\n<span font=\"$F 22\" foreground=\"#E6EAF0\">кілттің домен тексеруіне негізделуі керек.</span>" "$WORK/o_b.png"
  pango_png "<span font=\"$F Bold 30\" foreground=\"$RED\">Назарларыңызға рахмет!</span>" "$WORK/o_t.png"
  magick -size ${W}x${H} xc:"$DARK" \
    "$WORK/sq.png"   -geometry +80+70 -composite \
    "$WORK/wm_w.png" -geometry +128+78 -composite \
    "$WORK/o_h.png"  -geometry +82+210 -composite \
    "$WORK/o_b.png"  -geometry +82+300 -composite \
    "$WORK/o_t.png"  -geometry +82+440 -composite \
    "$1"
}

say "Кадрлар жасалуда..."
title_slide "$WORK/f00.png"
scene "$WORK/f01.png" "1" "Қауіпсіздік беті" "Кілт те, TOTP та осы жерде қосылады" "01-tirkelu-qauipsizdik-beti.png"
scene "$WORK/f02.png" "2" "Қауіпсіздік кілті қосылды" "FIDO2/WebAuthn кілті тіркелді" "02-kilt-qosyldy.png"
scene "$WORK/f03.png" "3" "Passkey арқылы кіру" "Құпиясөзсіз, тек кілтпен кірді" "03-passkey-arqyly-kirdi.png"
scene "$WORK/f04.png" "4" "Жалған (фишинг) сайт" "auth-sapar.test — бір әріппен алдайды" "04-zhalgan-sait-auth-sapar-test.png"
scene "$WORK/f05.png" "5" "Жалған сайтта кілт ЖҰМЫС ІСТЕМЕЙДІ" "Кілт домен сәйкессіздігін тауып, бас тартты" "05-zhalgan-saitta-kilt-zhumys-istemeydi.png"
scene "$WORK/f06.png" "6" "Ал TOTP алданды" "Құрбан жалған сайтта телефон кодымен кірді" "06-qurban-zhalgan-sait-arqyly-totp-pen-kirdi.png"
scene "$WORK/f07.png" "7" "Ұрының олжасы" "Құпиясөз + TOTP коды + cookie ұрланды" "07-shabuyldaushy-oljasy.png"
scene "$WORK/f08.png" "8" "Ұры құрбан атынан кірді" "Ұрланған cookie-мен нағыз сайтқа кірді" "08-shabuyldaushy-naqty-saitta-qurban-atymen.png"
results_slide "$WORK/f09.png"
outro_slide "$WORK/f10.png"

# ---- ұзақтықтар (сек) ----
declare -A DUR=( [f00]=7 [f01]=15 [f02]=11 [f03]=18 [f04]=13 [f05]=24 [f06]=18 [f07]=22 [f08]=17 [f09]=20 [f10]=12 )
ORDER=(f00 f01 f02 f03 f04 f05 f06 f07 f08 f09 f10)

LIST="$WORK/list.txt"; : > "$LIST"
for k in "${ORDER[@]}"; do
  echo "file '$WORK/$k.png'" >> "$LIST"
  echo "duration ${DUR[$k]}" >> "$LIST"
done
echo "file '$WORK/${ORDER[-1]}.png'" >> "$LIST"

say "Видео жинақталуда..."
ffmpeg -y -f concat -safe 0 -i "$LIST" \
  -vf "fps=30,format=yuv420p,fade=t=in:st=0:d=0.6" \
  -c:v libx264 -preset medium -crf 20 "$OUT" >/dev/null 2>&1

dur=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$OUT")
say "ДАЙЫН: $OUT  (${dur%.*} сек)"
