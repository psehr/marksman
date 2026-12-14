"""Offline parser checks: python3 -m unittest discover -s scripts/tests -p test_featured_artists.py"""

import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location(
    "featured_artists", Path(__file__).parents[1] / "list-featured-artists.py"
)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def card(artist_id, name, count):
    return (
        '<div class="artist__box"><div><a class="artist__portrait"></a></div>'
        f'<a class="artist__name" href="/beatmaps/artists/{artist_id}">{name}</a>'
        f'<div class="artist__track-count">{count}</div></div>'
    )


class FeaturedArtistsTests(unittest.TestCase):
    def test_inclusive_threshold_entities_and_sorting(self):
        html = card(1, "Z &amp; Z", "10 songs") + card(2, "Below", "9 songs")
        html += card(3, "étude", "1,000 songs") + card(4, "Alpha", "11 songs")
        result = module.parse_artists(html)
        self.assertEqual([row["id"] for row in result], [4, 1, 3])
        self.assertEqual(result[1]["name"], "Z & Z")
        self.assertEqual(result[2]["trackCount"], 1000)

    def test_singular_and_custom_threshold(self):
        self.assertEqual(module.parse_artists(card(1, "Solo", "1 song"), 1)[0]["trackCount"], 1)
        self.assertEqual(module.parse_artists(card(1, "Solo", "1 song")), [])

    def test_rejects_missing_or_incomplete_listing(self):
        for html in ["<html>Access denied</html>", card(1, "Artist", "unknown"),
                     '<div class="artist__box">']:
            with self.subTest(html=html), self.assertRaises(ValueError):
                module.parse_artists(html)

    def test_rejects_duplicate_ids(self):
        with self.assertRaises(ValueError):
            module.parse_artists(card(1, "Artist", "10 songs") * 2)


if __name__ == "__main__":
    unittest.main()
