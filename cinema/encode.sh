#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
D=/tmp/ntfilm
ffmpeg -v error -y -framerate 24 -i "$D/graded/%04d.jpg" -i "$D/score.wav" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset fast -crf 21 -maxrate 10500k -bufsize 15M -threads 9 -g 24 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t 35 "$D/film.mp4"
cp "$D/film.mp4" trailer/notrack.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration,r_frame_rate -of compact trailer/notrack.mp4
