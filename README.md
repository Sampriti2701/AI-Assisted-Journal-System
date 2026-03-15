# AI-Assisted Journal System

A full-stack application for ArvyaX users to log journal entries following immersive nature sessions and receive AI-generated emotional analysis.

## Prerequisites
- Node.js (v18+)
- SQLite (usually included via sqlite3 npm package)
- Google Gemini API Key

## Setup

1. **Clone the repository** (or navigate to the workspace)

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   # Create a .env file and add your GEMINI_API_KEY
   echo "GEMINI_API_KEY=your_api_key_here" > .env
   npm start
   ```
   *The backend will run on http://localhost:3001 and create the SQLite database `journal.db` automatically.*

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   *The frontend will start a Vite dev server (usually http://localhost:5173).*

## Features
- **Create Entries**: Write journal entries selecting the nature session ambience.
- **View History**: Read past entries fetched securely from SQLite.
- **AI Emotion Analysis**: Click "Analyze Emotion" to automatically generate a summary, a single primary emotion, and keywords based on your text using the Gemini LLM. Responses are cached to reduce API costs.
- **Insights Dashboard**: Aggregates all your data to show your most frequent emotion, favorite ambience, and trending keywords.
- **Rate Limiting (Bonus)**: Secured the Express APIs against brute force or DoS attacks using IP rate limiting (100 req / 15min) via `express-rate-limit`.

## Docker Setup (Bonus)
You can seamlessly run both the backend and frontend simultaneously via Docker Compose:
```bash
# Make sure your .env has GEMINI_API_KEY
docker-compose up --build
```
This deploys the API to port `3001` and the UI to port `5173`.
