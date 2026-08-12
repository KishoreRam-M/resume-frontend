import { useState } from 'react';
import axios from 'axios';
import { UploadCloud } from 'lucide-react';
import { marked } from 'marked';

interface Props {
  apiKey: string;
}

export default function Ideator({ apiKey }: Props) {
  const [jobUrl, setJobUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !jobUrl) {
      setError('Please provide both a Job URL and upload your Resume.');
      return;
    }

    setLoading(true);
    setError('');
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      try {
        const res = await axios.post('http://localhost:8000/api/ideator/generate', {
          api_key: apiKey,
          resume_text: text,
          job_posting_url: jobUrl
        });
        setResults(res.data.ideator_markdown);
      } catch (err: any) {
        setError(err.response?.data?.detail || err.message || 'An error occurred');
      } finally {
        setLoading(false);
      }
    };
    reader.onerror = () => {
      setError('Failed to read the resume file.');
      setLoading(false);
    };
    reader.readAsText(file);
  };

  return (
    <div className="grid-2">
      <div className="glass-panel">
        <h2>💡 Portfolio Project Ideator</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Bridge your skill gap. Upload your resume and the target job URL to get 3 highly specific portfolio projects you can build to land this exact role.</p>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Upload Current Resume (.md, .txt)</label>
            <div style={{ position: 'relative' }}>
              <input 
                type="file" 
                accept=".md,.txt" 
                onChange={e => setFile(e.target.files?.[0] || null)}
                style={{ opacity: 0, position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, cursor: 'pointer' }}
                required
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', background: 'rgba(15, 23, 42, 0.6)', border: '1px dashed var(--border)', borderRadius: '8px' }}>
                <UploadCloud color="var(--primary)" />
                <span>{file ? file.name : "Choose a file or drag & drop"}</span>
              </div>
            </div>
          </div>

          <div className="input-group">
            <label>Dream Job URL *</label>
            <input value={jobUrl} onChange={e => setJobUrl(e.target.value)} placeholder="https://company.com/job" required />
          </div>

          {error && <p style={{ color: '#EF4444' }}>{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? <div className="loader"></div> : "Generate Project Ideas"}
          </button>
        </form>
      </div>

      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          ✨ Your Action Plan
        </h2>
        {loading ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            <div className="loader" style={{ width: '40px', height: '40px', marginBottom: '16px' }}></div>
            <p>Architecting projects to bridge your skill gap...</p>
          </div>
        ) : results ? (
          <div style={{ overflowY: 'auto', flex: 1, paddingRight: '12px' }}>
            <div className="markdown-output">
              <div style={{ background: 'rgba(0,0,0,0.2)', padding: '24px', borderRadius: '8px', fontSize: '1rem', lineHeight: '1.6' }} dangerouslySetInnerHTML={{ __html: marked.parse(results) as string }} />
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            Fill the form to generate custom portfolio projects.
          </div>
        )}
      </div>
    </div>
  );
}
