"""Run with: python -m unittest test_matcher"""
import unittest
from collections import Counter

import numpy as np
import pandas as pd

from matcher import FilmMatcher, load_films
from quote_picker import add_quotes


def count_words(texts):
    """Stands in for the language model: one dimension per known word."""
    words = ["lonely", "sister", "adventure", "work"]
    return np.array([[t.lower().count(w) for w in words] + [0.01] for t in texts])


def film(title, *feelings):
    return {"title": title, "feelings": list(feelings)}


class MatcherTest(unittest.TestCase):
    def test_closest_film_comes_first(self):
        matcher = FilmMatcher([film("A", "work"), film("B", "lonely"), film("C", "adventure")], count_words)
        self.assertEqual(matcher.match("I feel so lonely tonight")[0]["title"], "B")

    def test_never_repeats_a_film(self):
        matcher = FilmMatcher([film(t, "lonely") for t in "ABCD"], count_words)
        titles = [m["title"] for m in matcher.match("lonely")]
        self.assertEqual(len(set(titles)), 3)

    def test_one_strong_line_beats_several_weak_ones(self):
        films = [film("Mixed", "lonely", "work", "adventure"), film("Vague", "lonely work", "lonely adventure")]
        self.assertEqual(FilmMatcher(films, count_words).match("so very lonely here", 1)[0]["title"], "Mixed")

    def test_quotes_come_from_the_entry(self):
        text = "I miss my sister so much. Today I want an adventure."
        movies = add_quotes(text, [film("A", "adventure"), film("B", "sister")], count_words)
        self.assertEqual([m["quote"] for m in movies], ["Today I want an adventure.", "I miss my sister so much."])
        self.assertNotIn("feelings", movies[0])


class DataTest(unittest.TestCase):
    def test_every_described_film_is_in_the_movie_data(self):
        listed = pd.read_csv("film_feelings.csv")["title"]
        self.assertEqual(Counter(listed), Counter(f["title"] for f in load_films()))


if __name__ == "__main__":
    unittest.main()
