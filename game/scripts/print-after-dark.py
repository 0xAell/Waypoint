"""Finish a paired gameplay film from node scripts/after-dark.mjs --frames.

Run in the game directory. This requires FFmpeg with libx264 and ffprobe.
Only silent video is written. Use an empty directory to check a new print.
"""
import argparse
import json
import subprocess
from pathlib import Path

CUTS = (("avenue", 222, 186), ("wheel", 264, 435), ("aisle", 204, 634),
        ("turn", 282, 699), ("tail", 228, 1002))


def convert(source, args, out):
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error", "-xerror",
                    "-filter_threads", "2", "-threads", "2", *source,
                    "-map", "0:v:0", "-map_metadata", "-1", "-an",
                    *args, str(out)], check=True)


def still(frames, frame, dest, filters="scale=1280:1440:flags=lanczos"):
    source = frames / f"{frame:04}.jpg"
    convert(["-i", str(source)], ["-frames:v", "1", "-vf", filters + ",format=yuvj420p",
                                  "-q:v", "2", "-threads", "1"], dest)


def print_film(frames, dest, paired):
    w, h = (1280, 1440) if paired else (1920, 1080)
    # Convert full-range JPEG samples to the same tagged 709 print in both sizes.
    # No interpolation between the two halves of the reduced frame.
    matrix = "flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709"
    scale = (f"split[lit][base];[lit]crop=1920:1080:0:0,scale=1280:720:{matrix}[a];"
             f"[base]crop=1920:1080:0:1080,scale=1280:720:{matrix}[b];"
             "[a][b]vstack" if paired else f"crop=1920:1080:0:0,scale=1920:1080:{matrix}")
    starts = [0]
    for _, length, _ in CUTS[:-1]:
        starts.append(starts[-1] + length)
    convert(["-framerate", "60", "-start_number", "0", "-i", str(frames / "%04d.jpg")],
            ["-frames:v", "1200", "-vf", scale + ",format=yuv420p", "-color_primaries", "bt709",
             "-color_trc", "bt709", "-colorspace", "bt709", "-c:v", "libx264", "-threads", "4",
             "-crf", "18" if paired else "16", "-preset", "slow", "-profile:v", "high", "-level:v", "4.2",
             "-g", "60", "-force_key_frames", ",".join(str(i / 60) for i in starts),
             "-video_track_timescale", "60000", "-movflags", "+faststart"], dest)
    info = subprocess.check_output(["ffprobe", "-v", "error", "-of", "json", "-show_streams", str(dest)])
    stream, = json.loads(info)["streams"]
    assert (stream["width"], stream["height"]) == (w, h)
    assert stream["pix_fmt"] == "yuv420p" and stream["color_space"] == "bt709"
    assert stream["avg_frame_rate"] == "60/1" and int(stream["nb_frames"]) == 1200
    assert float(stream["duration"]) == 20
    print(dest, "20 s, 1200 frames,", dest.stat().st_size, "bytes")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("take", type=Path)
    parser.add_argument("--web", type=Path, default=Path("public/after-dark"))
    parser.add_argument("--hd", type=Path, default=Path("captures/After-Dark.mp4"))
    parser.add_argument("--stills", action="store_true")
    args = parser.parse_args()
    data = json.loads((args.take / "take.json").read_text())
    assert data["width"] == 1920 and data["height"] == 1080
    assert [(s["name"], s["frames"]) for s in data["sequence"]] == [(a, b) for a, b, _ in CUTS]
    assert [row[0] for row in data["log"]] == list(range(1200))
    args.web.mkdir(exist_ok=True, parents=True)
    for name, _, n in CUTS:
        still(args.take, n, args.web / f"{name}.jpg")
    still(args.take, 186, args.web / "night.jpg", "crop=1920:1008:0:16,scale=1200:630:flags=lanczos")
    if not args.stills:
        args.hd.parent.mkdir(exist_ok=True, parents=True)
        print_film(args.take, args.web / "lamps.mp4", True)
        print_film(args.take, args.hd, False)


if __name__ == "__main__":
    main()
