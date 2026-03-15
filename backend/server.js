const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { GoogleGenAI } = require('@google/genai');

const { dbRun, dbAll, dbGet, hashText } = require('./database');

const app = express();
app.use(cors());
app.use(express.json());

// Set up rate limiting: maximum of 100 requests per 15 minutes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});
app.use(limiter);

// Require API key for LLM
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || 'dummy' });

app.post('/api/journal', async (req, res) => {
  try {
    const { userId, ambience, text } = req.body;
    if (!userId || !text) {
      return res.status(400).json({ error: 'userId and text are required' });
    }

    const query = `INSERT INTO journals (userId, ambience, text) VALUES (?, ?, ?)`;
    await dbRun(query, [userId, ambience || '', text]);
    res.status(201).json({ message: 'Journal entry created' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/journal/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const rows = await dbAll(`SELECT * FROM journals WHERE userId = ? ORDER BY created_at DESC`, [userId]);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/journal/analyze', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'text is required' });
    }

    const tHash = hashText(text);

    // Check cache
    const cached = await dbGet(`SELECT * FROM analyses WHERE text_hash = ?`, [tHash]);
    if (cached) {
      return res.json({
        emotion: cached.emotion,
        keywords: JSON.parse(cached.keywords),
        summary: cached.summary
      });
    }

    // Call Gemini LLM if not cached
    const prompt = `Analyze the following text and return a JSON object containing exactly three fields:
1. "emotion": a single lowercase word representing the primary emotion.
2. "keywords": an array of 3 relevant strings/words extracted from the text.
3. "summary": a short one-sentence summary of the text.

Text to analyze: "${text}"

Respond with ONLY valid JSON, no markdown formatting.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    let rawText = response.text || '';
    rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();

    let analysis;
    try {
      analysis = JSON.parse(rawText);
    } catch (e) {
      return res.status(500).json({ error: 'Failed to parse LLM response', raw: rawText });
    }

    // Save to cache
    await dbRun(
      `INSERT INTO analyses (text_hash, emotion, keywords, summary) VALUES (?, ?, ?, ?)`,
      [tHash, analysis.emotion, JSON.stringify(analysis.keywords || []), analysis.summary]
    );

    res.json(analysis);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/journal/insights/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const journals = await dbAll(`SELECT * FROM journals WHERE userId = ?`, [userId]);

    if (journals.length === 0) {
      return res.json({
        totalEntries: 0,
        topEmotion: null,
        mostUsedAmbience: null,
        recentKeywords: []
      });
    }

    const hashes = journals.map(j => hashText(j.text));
    const placeholders = hashes.map(() => '?').join(',');
    
    let analyses = [];
    if (hashes.length > 0) {
      analyses = await dbAll(`SELECT * FROM analyses WHERE text_hash IN (${placeholders})`, hashes);
    }

    // Calculate most used ambience
    const ambienceCount = {};
    journals.forEach(j => {
      if (j.ambience) {
        ambienceCount[j.ambience] = (ambienceCount[j.ambience] || 0) + 1;
      }
    });
    const mostUsedAmbience = Object.keys(ambienceCount).sort((a,b) => ambienceCount[b] - ambienceCount[a])[0] || null;

    // Calculate top emotion and collect keywords
    const emotionCount = {};
    let allKeywords = [];
    analyses.forEach(a => {
      if (a.emotion) {
        emotionCount[a.emotion] = (emotionCount[a.emotion] || 0) + 1;
      }
      try {
        const kws = JSON.parse(a.keywords);
        if (Array.isArray(kws)) {
          allKeywords = allKeywords.concat(kws);
        }
      } catch (e) {}
    });
    const topEmotion = Object.keys(emotionCount).sort((a,b) => emotionCount[b] - emotionCount[a])[0] || null;

    // Get recent keywords strictly by frequencies or just newest
    // For simplicity, let's just pick top 3 most frequent keywords from all parsed analyses
    const keywordCount = {};
    allKeywords.forEach(k => {
      const lower = k.toLowerCase();
      keywordCount[lower] = (keywordCount[lower] || 0) + 1;
    });
    const recentKeywords = Object.keys(keywordCount)
      .sort((a,b) => keywordCount[b] - keywordCount[a])
      .slice(0, 3);

    res.json({
      totalEntries: journals.length,
      topEmotion,
      mostUsedAmbience,
      recentKeywords
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
