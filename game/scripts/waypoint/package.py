"""Pack just the public game. Run after npm run portable, from game/."""
from base64 import b64decode
from hashlib import sha256
from json import loads
from mmap import ACCESS_READ, mmap
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import re
import shutil


def require(ok, what):
    if not ok:
        raise ValueError(what)


def record_files():
    tracks = loads(Path("src/waypoint/performances.json").read_text())["tracks"]
    require(len(tracks) == len({t["number"] for t in tracks}) == 89, "Check the release programme")
    for track in tracks:
        number = f"{track['number']:03d}"
        require(re.fullmatch(r"\d{3}", number), "Check song number")
        rel = "pressings/" + number + ".mp3"
        member = "Records/" + number + ".js"
        source = Path("offline") / member
        require(not source.is_symlink() and not source.parent.is_symlink(), member)
        data = source.read_bytes()
        match = re.fullmatch(rb'document\.currentScript\.bytes="([a-zA-Z0-9+/=]+)";\n', data)
        require(match and sha256(b64decode(match[1], validate=True)).hexdigest() == track["checksum"], member)
        for root in (Path("public"), Path("dist")):
            require(sha256((root / rel).read_bytes()).hexdigest() == track["checksum"], rel)
        yield rel, (source, member), sha256(data).hexdigest()


def approved_media(records):
    # Keep the recordings for named roles separate from the original score.
    # Each identifier also occurs on exactly one data element in Waypoint.html.
    voices = loads(Path("scripts/waypoint/public-audio.json").read_text())
    music = loads(Path("src/waypoint/score.json").read_text())
    allowed = {}
    for filename, digest in voices.items():
        require(re.fullmatch(r"[a-z]+\.mp3", filename), filename)
        allowed["mp3-" + filename[:-4]] = ("sound/" + filename, digest)
    for item in music:
        name = item["name"]
        require(re.fullmatch(r"[a-z]+", name), name)
        allowed["music-" + name] = ("orchestra/" + name + ".mp3", item["sha256"])
    approved = {name for name, _ in allowed.values()} | {rel for rel, _, _ in records}
    for root in (Path("public"), Path("dist")):
        actual = {p.relative_to(root).as_posix() for p in root.rglob("*")
                  if p.suffix.lower() in (".mp3", ".aiff", ".m4a", ".flac", ".wav", ".opus", ".ogg")}
        require(approved == actual, f"Check audio in {root} against the released sound list")
    for route in loads(Path("src/waypoint/routes.json").read_text()):
        number = f"{route['number']:03d}"
        areas = ["Views", "Street"] + (["Visitors", "Keepsakes"] if route["visitor"] else [])
        for area in areas:
            allowed[area + "-" + number] = (area + "/" + number + ".webp", None)
    return allowed


def verify(page, expected):
    for tag in (b'waypoint-programme', b'waypoint-gallery'):
        require(page.find(b'id="' + tag + b'"') == -1, "Use the public standalone build")
    start = re.compile(rb'<script type="application/octet-stream" id="waypoint-([a-zA-Z0-9-]+)">')
    seen = set()
    for match in start.finditer(page):
        key = match[1].decode("ascii")
        require(key in expected and key not in seen, f"Unexpected embedded item {key}")
        seen.add(key)
        rel, digest = expected[key]
        end = page.find(b"</script>", match.end())
        require(end > match.end(), f"Missing end of {key}")
        payload = b64decode(page[match.end():end], validate=True)
        require(payload == (Path("public") / rel).read_bytes() == (Path("dist") / rel).read_bytes(),
                f"The release, source and offline copy disagree at {rel}")
        if digest:
            require(sha256(payload).hexdigest() == digest, f"Review the new audio for {rel} before release")
    require(seen == expected.keys(), f"Missing {len(expected) - len(seen)} embedded items")


def pack():
    html = Path("offline/Waypoint.html")
    require(html.is_file() and not html.is_symlink(), "Build the public offline game first")
    records = list(record_files())
    media = approved_media(records)
    with html.open("rb") as f, mmap(f.fileno(), 0, access=ACCESS_READ) as page:
        verify(page, media)
        game = sha256(page).hexdigest()
    license_file = Path("../LICENSE")
    # Stable timestamps and permissions. Never add a directory or follow an
    # OS file chooser into a player's local imports or progress backups.
    with TemporaryDirectory(dir=html.parent) as temp:
        out = Path(temp) / "Waypoint.zip"
        with ZipFile(out, "w") as archive:
            members = [(html, html.name), (license_file, "LICENSE.txt")] + [pair for _, pair, _ in records]
            for source, member in members:
                info = ZipInfo(member)
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                info.compress_type = ZIP_DEFLATED
                with source.open("rb") as orig, archive.open(info, "w") as dest:
                    shutil.copyfileobj(orig, dest, length=1024 * 1024)
        with ZipFile(out) as archive:
            require(archive.namelist() == [member for _, member in members], "Unexpected archive contents")
            for _, (_, member), digest in records:
                require(sha256(archive.read(member)).hexdigest() == digest, member)
            require(archive.read("LICENSE.txt") == license_file.read_bytes(), "License changed")
            check = sha256()
            with archive.open(html.name) as game_file:
                for chunk in iter(lambda: game_file.read(1024 * 1024), b""):
                    check.update(chunk)
            require(check.hexdigest() == game, "The zipped game differs from the checked build")
        out.replace(html.with_suffix(".zip"))
    print(f"Waypoint.zip verified against {len(media)} embedded files and {len(records)} recordings. HTML SHA-256 {game}")


if __name__ == "__main__":
    pack()
