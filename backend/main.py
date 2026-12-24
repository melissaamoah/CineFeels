from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from emotion_classifier import analyze_journal, sbert_model
from faiss_index import search_similar_movies
from explainer import generate_explanation
from ranker import hybrid_rank
from quote_picker import add_quotes

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

class JournalInput(BaseModel):
    text: str

@app.get("/")
def read_root():
    return {"message": "Movie Recommender API is running!"}

@app.post("/analyze-journal")
def analyze(input: JournalInput):
    result = analyze_journal(input.text)
    return {
        "emotion": result["emotion"],
        "confidence": result["confidence"],
        "themes": result["themes"]
    }

@app.post("/recommend")
def recommend(input: JournalInput):
    # Step 1: Analyze journal
    analysis = analyze_journal(input.text)
    emotion = analysis["emotion"]
    embedding = analysis["embedding"]

    # Step 2: Find similar movies via FAISS
    movies = search_similar_movies(embedding, top_k=20)

    # Step 3: Generate explanation for each movie
    recommendations = []
    for movie in movies:
        explanation = generate_explanation(emotion, movie, movie["similarity_score"])
        recommendations.append({
            "title": movie["title"],
            "overview": movie["overview"],
            "poster_path": movie["poster_path"],
            "vote_average": movie["vote_average"],
            "similarity_score": movie["similarity_score"],
            "explanation": explanation
        })

    # Step 4: Re-rank movies using hybrid scoring
    recommendations = hybrid_rank(recommendations)

    # Step 5: Quote the sentence from the entry that each movie matched
    recommendations = add_quotes(input.text, recommendations, sbert_model.encode)

    return {
        "emotion": emotion,
        "confidence": analysis["confidence"],
        "themes": analysis["themes"],
        "recommendations": recommendations
    }