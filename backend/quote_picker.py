import re

import numpy as np

MIN_WORDS = 4


def split_sentences(text: str) -> list:
    """Split a journal entry into sentences worth quoting."""
    parts = re.split(r"(?<=[.!?…])\s+|\n+", text)
    return [p.strip() for p in parts if len(p.split()) >= MIN_WORDS]


def add_quotes(text: str, movies: list, encode) -> list:
    """Give each movie the sentence from the entry it is closest to.

    A sentence is only used once, so a short entry can leave some movies
    without a quote. `encode` turns a list of strings into vectors.
    """
    for movie in movies:
        movie["quote"] = None

    sentences = split_sentences(text)
    if not sentences or not movies:
        return movies

    sentence_vectors = _normalize(encode(sentences))
    movie_vectors = _normalize(encode([m["overview"] for m in movies]))
    scores = movie_vectors @ sentence_vectors.T

    # Take the strongest movie and sentence pair, then the next, and so on
    for _ in range(min(len(movies), len(sentences))):
        m, s = np.unravel_index(np.argmax(scores), scores.shape)
        movies[m]["quote"] = sentences[s]
        scores[m, :] = -np.inf
        scores[:, s] = -np.inf

    return movies


def _normalize(vectors):
    vectors = np.asarray(vectors, dtype="float32")
    lengths = np.linalg.norm(vectors, axis=1, keepdims=True)
    return vectors / np.where(lengths == 0, 1, lengths)
