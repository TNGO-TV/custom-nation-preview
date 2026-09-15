#!/bin/bash
# Brand photos: keep them sharp and colourful.
# Do not strip ICC. Do not resize under 2400 on the long edge.
# Quality 90. Slight saturation, no muddy 78 quality web crush.
set -euo pipefail

in="${1:?usage: optimize-brand-photos.sh input.jpg output.jpg}"
out="${2:?usage: optimize-brand-photos.sh input.jpg output.jpg}"

magick "$in" \
  -resize '2400x2400>' \
  -colorspace sRGB \
  -modulate 100,108,100 \
  -quality 90 \
  "$out"

echo "$in -> $out"
ls -lh "$in" "$out"
