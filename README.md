# CineFeels

A journal that writes back with a movie. Write how you feel, and CineFeels answers with three films.

## What it does

- Gives you a blank page to write on, with no forms or mood pickers
- Answers with three films, laid around your entry like photo prints
- Shows which of your own words each film is answering when you point at its poster
- Opens a page for each film with the quote from your entry and a short synopsis

The light in the room follows along: dim when the page is empty, amber while you write, and blue when the films arrive.

## How the matching works

The first version compared journal entries with plot summaries. A summary says what happens in a film, while a journal says how someone feels, so the picks were often odd. An entry about losing a dog was matched with a horror film.

Now each film has a few notes written the way a person might write in a journal, such as "I moved to a new city on my own and I am homesick."

1. A sentence embedding model (`all-MiniLM-L6-v2`) turns the entry and the notes into vectors.
2. Each film is scored by its closest notes, using both the whole entry and its strongest sentences.
3. The top film is picked first. The next two are chosen to be close to the entry but different from the films already picked.
4. Each film is paired with the part of the entry that fits it best, which becomes its quote.

In a before and after check on 48 sample entries, entries with a repeated film went from 10 to 0, and entries with a horror, thriller or crime film went from 29 to 1. This counts clear mistakes. It does not measure how well each pick fits.

## Run it

You need Python 3.11+ and Node.js. The first start downloads the language models, so it takes longer.

On Windows, open `start-cinefeels.bat`. Or start each part yourself:

```bash
# Terminal 1: backend, http://localhost:8000
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload

# Terminal 2: site, http://localhost:5173
cd frontend
npm install
npm run dev
```

Run the matching tests from the `backend` folder:

```bash
python -m unittest test_matcher
```

## Where things are

| File | What it does |
|---|---|
| `frontend/src/App.jsx` | The journal and the reply |
| `frontend/src/Entry.jsx` | Lights up the words a film is answering |
| `frontend/src/FilmPage.jsx` | The page for one film |
| `backend/main.py` | The API, `POST /recommend` |
| `backend/matcher.py` | Chooses the three films |
| `backend/film_feelings.csv` | The notes for each film |
| `backend/quote_picker.py` | Chooses the quote for each film |

To add a film that is already in `movies.csv`, give it a line in `film_feelings.csv` and restart the backend.

## Built with

- **Site:** React, Vite, Tailwind CSS
- **Backend:** Python, FastAPI, Sentence Transformers, Hugging Face Transformers
- **Film data:** [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.

## Still to do

- A caring response when someone writes that they are in real distress. CineFeels does not have this yet and is not a substitute for support from a person.
- Notes for more films. Only the 120 films with notes can be recommended.
- Year, runtime, director and where to watch.
- Testing the picks with entries from real people.
