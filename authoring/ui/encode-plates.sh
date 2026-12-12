#!/usr/bin/env bash
# Run from repository root after hillview-plates.cjs. ImageMagick 7.1.1-43 / libwebp.
set -eu
out=public/assets/ui
# Only the approved lettering. Transparent below the matte black point,
# opaque textured strokes, no reference landscape or tagline.
convert authoring/ui/title-screen/r2/title.png -crop 1064x280+310+272 +repage \
  \( +clone -colorspace Gray -level 14%,32% \) -alpha off -compose CopyOpacity -composite \
  -define webp:method=6 -quality 90 "$out/project-z-wordmark.webp"
encode(){
 convert "qa-artifacts/plates/$1.png" -filter Lanczos -resize 2048x1152 \
  -define webp:method=6 -quality "$3" "$out/$2.webp"
}
encode title project-z-title 85
encode main-menu main-menu-background 89
encode initial loading-initial 81
encode native-assets loading-native-assets 88
encode continue loading-continue 90
encode world-streaming loading-world-streaming 79
