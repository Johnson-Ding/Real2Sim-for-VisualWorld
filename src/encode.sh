set -eu
for pass in 1 2; do
 out=/dev/null
 if [ "$pass" = 2 ]; then out=site/media/intro.mp4; fi
 ffmpeg -y -v error -i logs/master.mp4 -i mix/arrival.wav -map 0:v -map 1:a -c:a aac -b:a 192k -c:v libx264 -b:v 6800k -pass "$pass" -passlogfile logs/intro -preset medium -movflags +faststart -f mp4 "$out"
done
ffmpeg -y -v error -i site/media/intro.mp4 -frames:v 1 -q:v 2 site/media/cover.jpg
ffmpeg -y -v error -i site/media/intro.mp4 -vf 'select=eq(n\,359)' -frames:v 1 -q:v 1 site/media/empty.jpg
