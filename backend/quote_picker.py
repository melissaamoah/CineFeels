import re

import numpy as np

MIN_WORDS = 4

# Places where a long sentence can be cut into two thoughts
BREAKS = re.compile(r"[,;:]\s+|\s+(?=(?:and|but|because|so|then|even though)\s)", re.IGNORECASE)


def split_entry(text: str, needed: int) -> list:
    """Split an entry into thoughts worth quoting, aiming for `needed` of them."""
    text = text.strip()
    parts = [p.strip() for p in re.split(r"(?<=[.!?…])\s+|\n+", text)]
    pieces = [p for p in parts if len(p.split()) >= MIN_WORDS]
    if not pieces:
        return [" ".join(text.split())] if text else []

    # Short entries and run-on sentences: cut the longest piece until there are enough
    while len(pieces) < needed:
        for piece in sorted(pieces, key=len, reverse=True):
            halves = _cut(piece)
            if halves:
                at = pieces.index(piece)
                pieces[at:at + 1] = halves
                break
        else:
            break
    return pieces


def add_quotes(text: str, movies: list, encode) -> list:
    """Give each movie the part of the entry it is closest to.

    Movies get different quotes when the entry has enough in it. If it is
    too short for that, they share. `encode` turns strings into vectors.
    Each movie's `feelings` are used up here and not sent to the site.
    """
    feelings = [movie.pop("feelings") for movie in movies]
    pieces = split_entry(text, len(movies))
    if not pieces or not movies:
        for movie in movies:
            movie["quote"] = None
        return movies

    piece_vectors = _normalize(encode(pieces))
    # A piece fits a movie as well as it fits the closest of its feelings
    scores = np.stack([(_normalize(encode(lines)) @ piece_vectors.T).max(axis=0) for lines in feelings])

    # Start with each movie's best match, then hand out different ones
    for m, movie in enumerate(movies):
        movie["quote"] = pieces[int(np.argmax(scores[m]))]

    open_scores = scores.copy()
    for _ in range(min(len(movies), len(pieces))):
        m, p = np.unravel_index(np.argmax(open_scores), open_scores.shape)
        movies[m]["quote"] = pieces[p]
        open_scores[m, :] = -np.inf
        open_scores[:, p] = -np.inf

    return movies


def _cut(piece: str):
    """Cut a piece at the break nearest its middle, or return None."""
    options = []
    for match in BREAKS.finditer(piece):
        left, right = piece[:match.start()].strip(), piece[match.end():].strip()
        if len(left.split()) >= MIN_WORDS and len(right.split()) >= MIN_WORDS:
            options.append((abs(len(left) - len(right)), left, right))
    if not options:
        return None
    _, left, right = min(options)
    # "but my friend picked me up" reads better as "my friend picked me up"
    return [left, re.sub(r"^(?:and|but|so|then)\s+", "", right, flags=re.IGNORECASE)]


def _normalize(vectors):
    vectors = np.asarray(vectors, dtype="float32")
    lengths = np.linalg.norm(vectors, axis=1, keepdims=True)
    return vectors / np.where(lengths == 0, 1, lengths)
