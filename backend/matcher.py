"""Chooses the films for a journal entry.

A plot summary says what happens in a film. A journal says how someone feels.
Comparing the two directly gave odd picks, so film_feelings.csv describes each
film the way a person might write about their own life, and entries are compared
with those lines instead. Only films in that file can be recommended.
"""
import re

import numpy as np
import pandas as pd

MIN_WORDS = 4
WHOLE_WEIGHT = 0.6  # the entry as a whole, against its strongest single sentences
VARIETY = 0.15  # how much to avoid films that are like one already chosen


def load_films(movies_path="movies.csv", feelings_path="film_feelings.csv") -> list:
    """Join the feelings to the film data, keeping one copy of each film."""
    movies = pd.read_csv(movies_path)
    # TMDB's popular list repeats films. Keep the best rated of each title.
    movies = movies.sort_values("vote_average", ascending=False).drop_duplicates("title")
    films = pd.read_csv(feelings_path).merge(movies, on="title", how="inner")
    films["feelings"] = films["feelings"].str.split(r"\s*\|\s*", regex=True)
    return films.to_dict("records")


class FilmMatcher:
    def __init__(self, films: list, encode):
        """`encode` turns a list of strings into vectors."""
        self.films = films
        self.encode = encode
        lines = [line for film in films for line in film["feelings"]]
        self.lines = _normalize(encode(lines))
        # Which film each line belongs to
        self.owner = np.repeat(np.arange(len(films)), [len(f["feelings"]) for f in films])
        centers = [self.lines[self.owner == i].mean(axis=0) for i in range(len(films))]
        self.likeness = _normalize(centers) @ _normalize(centers).T

    def score(self, text: str) -> np.ndarray:
        """Score every film from how close its lines are to the entry."""
        sentences = _sentences(text)
        vectors = _normalize(self.encode([text] + sentences))
        similarity = vectors @ self.lines.T

        # A film is as close as its best line, not the average of all of them
        best = np.stack([similarity[:, self.owner == i].max(axis=1) for i in range(len(self.films))])
        whole = best[:, 0]
        strongest = np.sort(best[:, 1:], axis=1)[:, -2:].mean(axis=1)
        return WHOLE_WEIGHT * whole + (1 - WHOLE_WEIGHT) * strongest

    def match(self, text: str, count: int = 3) -> list:
        """Pick the closest film, then close ones that differ from it."""
        scores = self.score(text)
        chosen = []
        while len(chosen) < min(count, len(self.films)):
            adjusted = scores.copy()
            if chosen:
                adjusted -= VARIETY * self.likeness[:, chosen].max(axis=1)
                adjusted[chosen] = -np.inf
            chosen.append(int(np.argmax(adjusted)))
        return [{**self.films[i], "similarity_score": round(float(scores[i]), 3)} for i in chosen]


def _sentences(text: str) -> list:
    parts = [p.strip() for p in re.split(r"(?<=[.!?…])\s+|\n+", text)]
    return [p for p in parts if len(p.split()) >= MIN_WORDS] or [text]


def _normalize(vectors) -> np.ndarray:
    vectors = np.asarray(vectors, dtype="float32")
    lengths = np.linalg.norm(vectors, axis=1, keepdims=True)
    return vectors / np.maximum(lengths, 1e-9)
