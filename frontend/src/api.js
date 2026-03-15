const API_URL = 'http://localhost:3001/api/journal';

export const createJournal = async (userId, ambience, text) => {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, ambience, text })
  });
  if (!res.ok) throw new Error('Failed to create journal');
  return res.json();
};

export const getJournals = async (userId) => {
  const res = await fetch(`${API_URL}/${userId}`);
  if (!res.ok) throw new Error('Failed to fetch journals');
  return res.json();
};

export const analyzeJournal = async (text) => {
  const res = await fetch(`${API_URL}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text })
  });
  if (!res.ok) throw new Error('Failed to analyze journal');
  return res.json();
};

export const getInsights = async (userId) => {
  const res = await fetch(`${API_URL}/insights/${userId}`);
  if (!res.ok) throw new Error('Failed to fetch insights');
  return res.json();
};
