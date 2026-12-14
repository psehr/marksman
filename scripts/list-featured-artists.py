#!/usr/bin/env python3
"""List FA catalogue candidates; does not verify eligible beatmapsets.

python3 scripts/list-featured-artists.py > /tmp/featured-artists.json
python3 scripts/list-featured-artists.py --input listing.html --min-tracks 10
"""

import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen

LISTING_URL = "https://osu.ppy.sh/beatmaps/artists"


class ArtistParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.artists = []
        self.depth = 0
        self.box_depth = None
        self.current = None
        self.capture = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = attrs.get("class", "").split()
        if tag == "div":
            self.depth += 1
        if "artist__box" in classes:
            if self.current is not None:
                raise ValueError("Unexpected nested artist card")
            self.box_depth = self.depth
            self.current = {"name": "", "count_text": ""}
        if self.current is None:
            return
        if tag == "a" and "artist__name" in classes:
            match = re.fullmatch(
                r"(?:https://osu\.ppy\.sh)?/beatmaps/artists/([1-9]\d*)/?",
                attrs.get("href", ""),
            )
            if not match:
                raise ValueError("Unexpected artist profile URL")
            self.current["id"] = int(match[1])
            self.capture = ("name", tag, self.depth)
        elif tag == "div" and "artist__track-count" in classes:
            self.capture = ("count_text", tag, self.depth)

    def handle_data(self, data):
        if self.current is not None and self.capture:
            self.current[self.capture[0]] += data

    def handle_endtag(self, tag):
        if self.capture and (tag, self.depth) == self.capture[1:]:
            self.capture = None
        if tag == "div":
            if self.current is not None and self.depth == self.box_depth:
                name = " ".join(self.current["name"].split())
                count = re.fullmatch(
                    r"\s*([\d,]+)\s+songs?\s*", self.current["count_text"]
                )
                if not name or not count or "id" not in self.current:
                    raise ValueError("Artist card missing name, ID or track count")
                artist_id = self.current["id"]
                self.artists.append({
                    "id": artist_id,
                    "name": name,
                    "trackCount": int(count[1].replace(",", "")),
                    "url": f"{LISTING_URL}/{artist_id}",
                })
                self.current = None
                self.box_depth = None
            self.depth -= 1


def parse_artists(html, minimum_tracks=10):
    parser = ArtistParser()
    parser.feed(html)
    parser.close()
    if parser.current is not None or not parser.artists:
        raise ValueError("No complete artist listing found; page structure may have changed")
    ids = [artist["id"] for artist in parser.artists]
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate artist IDs in listing")
    return sorted(
        (artist for artist in parser.artists if artist["trackCount"] >= minimum_tracks),
        key=lambda artist: (artist["name"].casefold(), artist["id"]),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, help="Read saved listing HTML instead of fetching")
    parser.add_argument("--min-tracks", type=int, default=10)
    args = parser.parse_args()
    if args.min_tracks < 1:
        parser.error("--min-tracks must be positive")
    try:
        if args.input:
            html = args.input.read_text(encoding="utf-8")
        else:
            request = Request(LISTING_URL, headers={"User-Agent": "Marksman-FA-list/1.0"})
            with urlopen(request, timeout=30) as response:
                html = response.read().decode("utf-8")
        artists = parse_artists(html, args.min_tracks)
    except (OSError, ValueError) as error:
        print(f"Could not read FA listing: {error}", file=sys.stderr)
        return 1
    print(json.dumps(artists, ensure_ascii=False, indent=2))
    print(f"{len(artists)} artists with at least {args.min_tracks} catalogue tracks; "
          "beatmap eligibility not checked.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
