import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import { useState } from 'react';
import { Key } from 'lucide-react';
import ResumeTailor from './pages/ResumeTailor';
import MarketAnalyzer from './pages/MarketAnalyzer';
import MockInterview from './pages/MockInterview';
import Ideator from './pages/Ideator';
import './index.css';

function App() {
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem('gemini_api_key') || '');

  const handleKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const key = e.target.value;
    setApiKey(key);
    localStorage.setItem('gemini_api_key', key);
  };

  return (
    <Router>
      <div className="app-container">
        <header className="glass-panel" style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', marginBottom: 0 }}>🚀 AI Career Suite</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Key size={18} color="var(--text-muted)" />
            <input 
              type="password" 
              placeholder="Gemini API Key" 
              value={apiKey}
              onChange={handleKeyChange}
              style={{ padding: '8px 12px', width: '200px', marginBottom: 0 }}
            />
          </div>
        </header>

        <nav className="glass-panel" style={{ padding: '12px 24px', marginBottom: '0' }}>
          <NavLink to="/" className={({ isActive }) => isActive ? "active" : ""}>Resume Tailor</NavLink>
          <NavLink to="/market" className={({ isActive }) => isActive ? "active" : ""}>Market Analyzer</NavLink>
          <NavLink to="/interview" className={({ isActive }) => isActive ? "active" : ""}>Mock Interview</NavLink>
          <NavLink to="/ideator" className={({ isActive }) => isActive ? "active" : ""}>Project Ideator</NavLink>
        </nav>

        <main>
          {!apiKey ? (
            <div className="glass-panel" style={{ textAlign: 'center', padding: '60px 20px' }}>
              <h2>⚠️ API Key Required</h2>
              <p>Please enter your Gemini API Key in the top right corner to use these tools.</p>
              <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>Get a free key here</a>
            </div>
          ) : (
            <Routes>
              <Route path="/" element={<ResumeTailor apiKey={apiKey} />} />
              <Route path="/market" element={<MarketAnalyzer apiKey={apiKey} />} />
              <Route path="/interview" element={<MockInterview apiKey={apiKey} />} />
              <Route path="/ideator" element={<Ideator apiKey={apiKey} />} />
            </Routes>
          )}
        </main>
      </div>
    </Router>
  );
}

export default App;
