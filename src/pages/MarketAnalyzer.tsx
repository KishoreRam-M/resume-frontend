import { useState } from 'react';
import axios from 'axios';
import { TrendingUp } from 'lucide-react';
import { marked } from 'marked';

interface Props {
  apiKey: string;
}

export default function MarketAnalyzer({ apiKey }: Props) {
  const [jobTitle, setJobTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle) {
      setError('Please enter a job title to analyze.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await axios.post('https://resume-backend-orpin.vercel.app/api/market/analyze', {
        api_key: apiKey,
        job_title: jobTitle
      });
      setAnalysis(res.data.analysis_markdown);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid-2">
      <div className="glass-panel">
        <h2>📈 Real-Time Market Analyzer</h2>
        <p>Get instant insights into any tech role's current market demand, salary trends, and top skills.</p>
        
        <form onSubmit={handleAnalyze} style={{ marginTop: '32px' }}>
          <div className="input-group">
            <label>Job Title (e.g., Senior React Developer)</label>
            <input 
              value={jobTitle} 
              onChange={e => setJobTitle(e.target.value)} 
              placeholder="Full Stack Engineer" 
              required 
            />
          </div>

          {error && <p style={{ color: '#EF4444' }}>{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? <div className="loader"></div> : <><TrendingUp size={18} /> Analyze Market</>}
          </button>
        </form>
      </div>

      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
        <h2>📊 Market Insights</h2>
        {loading ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            <div className="loader" style={{ width: '40px', height: '40px', marginBottom: '16px' }}></div>
            <p>Fetching real-time data...</p>
          </div>
        ) : analysis ? (
          <div className="markdown-output" style={{ overflowY: 'auto', flex: 1, paddingRight: '12px' }}>
            <div
              style={{ background: 'rgba(0,0,0,0.2)', padding: '24px', borderRadius: '8px', fontSize: '1rem', lineHeight: '1.6' }}
              dangerouslySetInnerHTML={{ __html: marked.parse(analysis, { async: false }) as string }}
            />
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            Enter a job title to see insights.
          </div>
        )}
      </div>
    </div>
  );
}
