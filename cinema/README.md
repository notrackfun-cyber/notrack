# Film production

All meshes, materials, render scripts, particle projections and sound synthesis were made for this trailer. The identity uses the project fingerprint, Notrack Display and IBM Plex Mono. The runtime needs only the site files, the poster and the web MP4.

## Rebuilding

The production directory is separate from the site. This build used Blender 4.3.2 for Linux x64 with NVIDIA OptiX, Python 3.10 and FFmpeg with libx264. To rebuild after temporary files are cleared, extract Blender under /tmp/ntfilm and install the Python dependencies there. Run from the project root.

```sh
python3 -m pip install --target /tmp/ntfilm/lib numpy==1.26.4 scipy==1.15.3 opencv-python-headless==4.11.0.86 fonttools brotli pillow
bash cinema/build.sh prep
SAMPLES=5 bash cinema/build.sh render city movie 1 120
SAMPLES=4 bash cinema/build.sh render room movie 121 505
POSTER=1 WIDTH=3840 SAMPLES=12 bash cinema/build.sh render room preview 380
ffmpeg -y -i /tmp/ntfilm/preview/0380.jpg -vf scale=2304:1296 -quality 91 trailer/poster.webp
bash cinema/build.sh finish 1 840
bash cinema/build.sh sound
bash cinema/encode.sh
```

The first 505 frames use Cycles. The screen transition overlaps a custom 3D point projection and software compositing pass. The film ends at frame 840. The after-film fingerprint is a separate interactive WebGL effect in the player. The high bitrate master and the original poster are saved outside the web root as ../notrack-master-1080p.mp4 and ../notrack-poster-4k.jpg.
