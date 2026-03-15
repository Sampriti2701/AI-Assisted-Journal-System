import { useState, useEffect } from 'react';
import { createJournal, getJournals, analyzeJournal, getInsights } from './api';
import './index.css';

const DEFAULT_USER = 'user123';

function App() {
  const [entries, setEntries] = useState([]);
  const [insights, setInsights] = useState(null);
  
  const [newText, setNewText] = useState('');
  const [newAmbience, setNewAmbience] = useState('forest');
  
  const [analyzingId, setAnalyzingId] = useState(null);

  useEffect(() => {
    fetchEntries();
  }, []);

  const fetchEntries = async () => {
    try {
      const data = await getJournals(DEFAULT_USER);
      setEntries(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newText.trim()) return;
    try {
      await createJournal(DEFAULT_USER, newAmbience, newText);
      setNewText('');
      fetchEntries();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAnalyze = async (id, text) => {
    setAnalyzingId(id);
    try {
      const data = await analyzeJournal(text);
      // Update local state to show analysis under this entry
      setEntries(entries.map(ent => 
        ent.id === id ? { ...ent, analysis: data } : ent
      ));
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleGetInsights = async () => {
    try {
      const data = await getInsights(DEFAULT_USER);
      setInsights(data);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>ArvyaX Journal</h1>
        <p>Reflect on your nature sessions</p>
      </header>

      <main className="main-content">
        {/* Create Entry Section */}
        <section className="card create-section">
          <h2>New Entry</h2>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>Ambience</label>
              <select value={newAmbience} onChange={e => setNewAmbience(e.target.value)}>
                <option value="forest">Forest</option>
                <option value="ocean">Ocean</option>
                <option value="mountain">Mountain</option>
              </select>
            </div>
            <div className="form-group">
              <label>Reflection</label>
              <textarea 
                rows="4" 
                placeholder="How did this session make you feel?"
                value={newText}
                onChange={e => setNewText(e.target.value)}
              />
            </div>
            <button className="btn primary-btn" type="submit">Save Entry</button>
          </form>
        </section>

        {/* Insights Section */}
        <section className="card insights-section">
          <div className="insights-header">
            <h2>Your Insights</h2>
            <button className="btn secondary-btn" onClick={handleGetInsights}>Generate Insights</button>
          </div>
          {insights && (
            <div className="insights-grid">
              <div className="stat-box">
                <span className="stat-label">Total Entries</span>
                <span className="stat-value">{insights.totalEntries}</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">Top Emotion</span>
                <span className="stat-value capitalize">{insights.topEmotion || 'N/A'}</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">Favorite Ambience</span>
                <span className="stat-value capitalize">{insights.mostUsedAmbience || 'N/A'}</span>
              </div>
              <div className="stat-box wide">
                <span className="stat-label">Recent Keywords</span>
                <div className="keywords-list">
                  {insights.recentKeywords?.map((kw, i) => (
                    <span key={i} className="badge">{kw}</span>
                  ))}
                  {(!insights.recentKeywords || insights.recentKeywords.length === 0) && <span>N/A</span>}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Previous Entries Section */}
        <section className="entries-section">
          <h2>Previous Entries</h2>
          <div className="entries-list">
            {entries.length === 0 ? (
              <p className="empty-state">No entries yet. Start writing!</p>
            ) : (
              entries.map(entry => (
                <div key={entry.id} className="entry-card">
                  <div className="entry-header">
                    <span className="entry-ambience badge capitalize">{entry.ambience}</span>
                    <span className="entry-date">{new Date(entry.created_at).toLocaleString()}</span>
                  </div>
                  <p className="entry-text">{entry.text}</p>
                  
                  {!entry.analysis ? (
                    <button 
                      className="btn outline-btn" 
                      onClick={() => handleAnalyze(entry.id, entry.text)}
                      disabled={analyzingId === entry.id}
                    >
                      {analyzingId === entry.id ? 'Analyzing...' : 'Analyze Emotion'}
                    </button>
                  ) : (
                    <div className="analysis-result">
                      <h4>AI Analysis</h4>
                      <p><strong>Summary:</strong> {entry.analysis.summary}</p>
                      <p><strong>Emotion:</strong> <span className="capitalize">{entry.analysis.emotion}</span></p>
                      <div className="keywords-list">
                        <strong>Keywords:</strong>
                        {entry.analysis.keywords?.map((kw, i) => (
                          <span key={i} className="badge small-badge">{kw}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
