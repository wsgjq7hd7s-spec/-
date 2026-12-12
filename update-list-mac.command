#!/bin/bash
# =============================================================
#  画像リストを作り直すスクリプト（Mac 用）
#  photos/family・photos/opanchu・photos/gohan に写真や動画を入れたら、
#  このファイルをダブルクリックしてください。
#  photos/list.js が作り直されて、サイトに表示されるようになります。
#  ※ 開けないときは、右クリック →「開く」を選んでください。
# =============================================================
cd "$(dirname "$0")" || exit 1
exec 3>&1

FOLDERS="family opanchu gohan"
OUT="photos/list.js"
mkdir -p photos

lower() { printf '%s' "$1" | LC_ALL=C tr 'A-Z' 'a-z'; }
json_escape() { printf '%s' "$1" | LC_ALL=C sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'; }

# 同じ名前の JPG があるか（HEIC の重複を避ける）
has_jpg_sibling() {
  for p in "$1/$2".*; do
    [ -f "$p" ] || continue
    case "$(lower "${p##*.}")" in jpg|jpeg) return 0 ;; esac
  done
  return 1
}

# フォルダの中の画像・動画のファイル名を1行ずつ出す
list_folder() {
  dir="photos/$1"
  [ -d "$dir" ] || return 0
  for path in "$dir"/*; do
    [ -f "$path" ] || continue
    name=${path##*/}
    case "$name" in .*) continue ;; esac
    case "$name" in *[[:cntrl:]]*) continue ;; esac
    case "$name" in *.*) ;; *) continue ;; esac
    ext=$(lower "${name##*.}")
    case "$ext" in
      jpg|jpeg|png|gif|webp|avif|mp4|mov|m4v|webm)
        printf '%s\n' "$name"
        ;;
      heic|heif)
        base=${name%.*}
        if has_jpg_sibling "$dir" "$base"; then continue; fi
        if command -v sips >/dev/null 2>&1; then
          if sips -s format jpeg "$path" --out "$dir/$base.jpg" >/dev/null 2>&1; then
            echo "HEIC を JPG に変換しました: $1/$base.jpg" >&3
            printf '%s\n' "$base.jpg"
            continue
          fi
        fi
        echo "【注意】HEIC形式の写真があります（$1/$name）。iPhone 以外では表示されないことがあるので、JPEG にするのがおすすめです。" >&3
        printf '%s\n' "$name"
        ;;
    esac
  done
}

# 並び順：英字の大文字小文字は区別しない・数字は数として比べる（2 → 10 の順）
sort_natural() {
  LC_ALL=C awk '{
    orig = $0; s = tolower($0); key = "";
    while (match(s, /[0-9]+/)) {
      d = substr(s, RSTART, RLENGTH);
      if (length(d) < 10) { while (length(d) < 10) d = "0" d; }
      key = key substr(s, 1, RSTART - 1) d;
      s = substr(s, RSTART + RLENGTH);
    }
    print key s "\t" orig;
  }' | LC_ALL=C sort | cut -f2-
}

TMP="$OUT.tmp"
{
  echo '// 自動で作られるファイルです（update-list を実行すると作り直されます）。手で書きかえなくてOK。'
  echo 'window.PHOTO_LIST = {'
  i=0
  for f in $FOLDERS; do
    i=$((i + 1))
    comma=","
    [ "$i" -eq 3 ] && comma=""
    items=$(list_folder "$f" | sort_natural)
    if [ -z "$items" ]; then
      echo "  \"$f\": []$comma"
    else
      echo "  \"$f\": ["
      count=$(printf '%s\n' "$items" | wc -l | tr -d ' ')
      j=0
      printf '%s\n' "$items" | while IFS= read -r name; do
        j=$((j + 1))
        c=","
        [ "$j" -eq "$count" ] && c=""
        printf '    "%s"%s\n' "$(json_escape "$name")" "$c"
      done
      echo "  ]$comma"
    fi
  done
  echo '};'
} > "$TMP" && mv "$TMP" "$OUT"

for f in $FOLDERS; do
  n=$(list_folder "$f" 3>/dev/null | wc -l | tr -d ' ')
  echo "$f: $n 件"
done
echo "できました！ photos/list.js を作り直しました。"
echo "（このウィンドウは閉じてOKです）"
