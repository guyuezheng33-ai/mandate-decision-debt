"""Mix the narration take into the 80s demo.

Usage:
    python preview/video/mix-narration.py <full-take.wav> [out.mp4]

The picture track is NOT re-encoded: this script takes
`preview/video/handover-pack-80s-silent.mp4` (or the shipped file), copies its
video stream and attaches the narration as AAC.

<full-take.wav> is one continuous read of `preview/video/narration.txt` (all six
blocks in one take, ~4s pause between blocks). One take is deliberate: six
separate TTS calls can change timbre between blocks.

The six speech spans below are the ones measured with
`ffmpeg -af silencedetect=noise=-35dB:d=0.8` on the take used for the shipped
cut. A different take will have slightly different spans; re-measure them, then
update SPANS. Boundaries are placed so each block starts ~0.3s after its scene
cut (scene cuts: 0, 14, 28, 42, 56, 70 seconds) and ends before the next one.
"""
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SILENT = os.path.join(HERE, "handover-pack-80s-silent.mp4")
SHIPPED = os.path.join(HERE, "handover-pack-80s.mp4")
TMP = os.path.join(HERE, "vo")

# (speech_start, speech_end, scene_start) in seconds
SPANS = [
    (2.031, 10.286, 0.0),
    (14.247, 25.449, 14.0),
    (29.739, 36.705, 28.0),
    (40.149, 49.088, 42.0),
    (54.306, 64.584, 56.0),
    (68.860, 75.746, 70.0),
]
LEAD = 0.2   # silence kept before speech inside each cut
PAD = 0.3    # gap between scene cut and first word
TOTAL = 80.0


def ffmpeg():
    if shutil.which("ffmpeg"):
        return "ffmpeg"
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        sys.exit("ffmpeg not found: install it or `pip install imageio-ffmpeg`")


def run(*args):
    subprocess.run([ffmpeg(), "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    take = sys.argv[1]
    src = SILENT if os.path.exists(SILENT) else SHIPPED
    out = sys.argv[2] if len(sys.argv) > 2 else SHIPPED
    os.makedirs(TMP, exist_ok=True)

    inputs, delays = [], []
    for i, (start, end, scene) in enumerate(SPANS, 1):
        path = os.path.join(TMP, "n%d.wav" % i)
        run("-ss", "%.2f" % (start - LEAD), "-to", "%.2f" % (end + 0.05),
            "-i", take, "-ac", "1", "-ar", "48000", path)
        inputs += ["-i", path]
        delays.append((scene + PAD - LEAD) * 1000)

    fc = ";".join("[%d:a]adelay=%d:all=1[a%d]" % (i, d, i + 1) for i, d in enumerate(delays))
    fc += ";" + "".join("[a%d]" % (i + 1) for i in range(6))
    fc += "amix=inputs=6:normalize=0:duration=longest[mix];"
    fc += "[mix]apad=whole_dur=%d,loudnorm=I=-16:TP=-1.5:LRA=11[aout]" % TOTAL

    run(*inputs, "-filter_complex", fc, "-map", "[aout]", "-t", str(TOTAL),
        "-ar", "48000", os.path.join(TMP, "narration.wav"))
    run("-i", src, "-i", os.path.join(TMP, "narration.wav"),
        "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac",
        "-b:a", "160k", "-movflags", "+faststart", "-shortest", out)
    print("wrote", out)


if __name__ == "__main__":
    main()