#!/usr/bin/env bash
set -euo pipefail

root_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
frames="$root_dir/docs/evidence/video-frames"
output="$root_dir/docs/evidence/fifth-pick-demo.mp4"
font="/usr/share/fonts/google-noto-vf/NotoSans[wght].ttf"

ffmpeg -y \
  -loop 1 -t 8 -i "$frames/00-title.png" \
  -loop 1 -t 14 -i "$frames/01-overview.png" \
  -loop 1 -t 13 -i "$frames/02-recorded.png" \
  -loop 1 -t 11 -i "$frames/03-search.png" \
  -loop 1 -t 12 -i "$frames/04-notes.png" \
  -loop 1 -t 12 -i "$frames/05-compositions.png" \
  -loop 1 -t 12 -i "$frames/07-mobile.png" \
  -loop 1 -t 10 -i "$frames/08-mobile-decision.png" \
  -loop 1 -t 10 -i "$frames/06-outro.png" \
  -filter_complex "\
[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x102b2d,setsar=1[v0];\
[1:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xedf1ed,drawbox=x=0:y=968:w=1920:h=112:color=0x102b2d@0.94:t=fill,drawtext=fontfile='$font':text='Game 2 begins with ten champions already exhausted.':fontcolor=white:fontsize=34:x=70:y=1006,setsar=1[v1];\
[2:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xedf1ed,drawbox=x=0:y=968:w=1920:h=112:color=0x102b2d@0.94:t=fill,drawtext=fontfile='$font':text='Every recommendation states the role and trait evidence behind it.':fontcolor=white:fontsize=34:x=70:y=1006,setsar=1[v2];\
[3:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xf8f7f2,drawbox=x=0:y=968:w=1920:h=112:color=0x102b2d@0.94:t=fill,drawtext=fontfile='$font':text='Search stays constrained to the legal Fearless pool.':fontcolor=white:fontsize=34:x=70:y=1006,setsar=1[v3];\
[4:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xf8f7f2,drawbox=x=0:y=968:w=1920:h=112:color=0x102b2d@0.94:t=fill,drawtext=fontfile='$font':text='Coach notes remain private to this browser.':fontcolor=white:fontsize=34:x=70:y=1006,setsar=1[v4];\
[5:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xf8f7f2,drawbox=x=0:y=968:w=1920:h=112:color=0x102b2d@0.94:t=fill,drawtext=fontfile='$font':text='Both compositions stay visible beside the decision.':fontcolor=white:fontsize=34:x=70:y=1006,setsar=1[v5];\
[6:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xedf1ed,drawbox=x=0:y=968:w=1920:h=112:color=0x102b2d@0.94:t=fill,drawtext=fontfile='$font':text='The console reflows for the coach working at the table.':fontcolor=white:fontsize=34:x=70:y=1006,setsar=1[v6];\
[7:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xf8f7f2,drawbox=x=0:y=968:w=1920:h=112:color=0x102b2d@0.94:t=fill,drawtext=fontfile='$font':text='Recommendations remain readable on mobile.':fontcolor=white:fontsize=34:x=70:y=1006,setsar=1[v7];\
[8:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x102b2d,setsar=1[v8];\
[v0][v1]xfade=transition=fade:duration=0.8:offset=7.2[x1];\
[x1][v2]xfade=transition=wipeleft:duration=0.8:offset=20.4[x2];\
[x2][v3]xfade=transition=fade:duration=0.8:offset=32.6[x3];\
[x3][v4]xfade=transition=wipeup:duration=0.8:offset=42.8[x4];\
[x4][v5]xfade=transition=fade:duration=0.8:offset=53[x5];\
[x5][v6]xfade=transition=wipeleft:duration=0.8:offset=64.2[x6];\
[x6][v7]xfade=transition=fade:duration=0.8:offset=75.4[x7];\
[x7][v8]xfade=transition=fadeblack:duration=0.8:offset=84.6,format=yuv420p[v]" \
  -map "[v]" -r 30 -c:v libopenh264 -b:v 5M -pix_fmt yuv420p -movflags +faststart -t 94.8 "$output"

printf 'Wrote %s\n' "$output"
