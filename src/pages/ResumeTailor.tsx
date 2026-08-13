import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { UploadCloud, FileText, FileCheck } from 'lucide-react';
import { marked } from 'marked';
// @ts-ignore
import html2pdf from 'html2pdf.js';

interface Props {
  apiKey: string;
}

export default function ResumeTailor({ apiKey }: Props) {
  const [jobUrl, setJobUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [writeup, setWriteup] = useState('');
  const [file, setFile] = useState<File | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<{
    resume: string, 
    interview: string,
    ats_score: number,
    missing_keywords: string[],
    ats_feedback: string,
    cover_letter: string
  } | null>(null);
  const [activeTab, setActiveTab] = useState<'ats' | 'resume' | 'cover' | 'interview'>('ats');
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !jobUrl || !githubUrl) {
      setError('Please fill all required fields and upload a resume.');
      return;
    }

    setLoading(true);
    setError('');
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    
    const formData = new FormData();
    formData.append('api_key', apiKey);
    formData.append('job_posting_url', jobUrl);
    formData.append('github_url', githubUrl);
    formData.append('personal_writeup', writeup);
    formData.append('resume_file', file);

    try {
      const res = await axios.post('https://resume-backend-orpin.vercel.app/api/resume/tailor', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        signal: controller.signal
      });
      setResults({
        resume: res.data.tailored_resume,
        interview: res.data.interview_materials,
        ats_score: res.data.ats_score,
        missing_keywords: res.data.missing_keywords,
        ats_feedback: res.data.ats_feedback,
        cover_letter: res.data.cover_letter
      });
      setActiveTab('ats');
    } catch (err: any) {
      if (axios.isCancel(err)) {
        console.log('Request canceled');
      } else {
        setError(err.response?.data?.detail || err.message || 'An error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async (markdownText: string, filename: string) => {
    const htmlContent = await marked.parse(markdownText);
    const wrapper = document.createElement('div');
    wrapper.innerHTML = htmlContent;
    wrapper.style.padding = '20px';
    wrapper.style.fontFamily = 'Arial, sans-serif';
    wrapper.style.color = '#000';
    wrapper.style.background = '#fff';
    
    html2pdf().from(wrapper).set({
      margin: [0.5, 0.5],
      filename: filename,
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    }).save();
  };

  return (
    <div className="grid-2">
      <div className="glass-panel">
        <h2>📄 Tailor Your Resume</h2>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Upload Current Resume (.pdf only)</label>
            <div style={{ position: 'relative' }}>
              <input 
                type="file" 
                accept=".pdf" 
                onChange={e => setFile(e.target.files?.[0] || null)}
                style={{ opacity: 0, position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', background: 'rgba(15, 23, 42, 0.6)', border: '1px dashed var(--border)', borderRadius: '8px' }}>
                <UploadCloud color="var(--primary)" />
                <span>{file ? file.name : "Choose a file or drag & drop"}</span>
              </div>
            </div>
          </div>

          <div className="input-group">
            <label>Target Job URL *</label>
            <input value={jobUrl} onChange={e => setJobUrl(e.target.value)} placeholder="https://company.com/job" required />
          </div>

          <div className="input-group">
            <label>GitHub Profile URL *</label>
            <input value={githubUrl} onChange={e => setGithubUrl(e.target.value)} placeholder="https://github.com/username" required />
          </div>

          <div className="input-group">
            <label>Personal Write-up (Optional)</label>
            <textarea 
              value={writeup} 
              onChange={e => setWriteup(e.target.value)} 
              placeholder="Briefly describe why you are a great fit..."
              rows={4}
            />
          </div>

          {error && <p style={{ color: '#EF4444' }}>{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? <div className="loader"></div> : "Generate Materials"}
          </button>
        </form>
      </div>

      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
        <h2>✨ Generated Output</h2>
        {loading ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            <div className="skeleton" style={{ width: '80%', height: '20px', marginBottom: '16px' }}></div>
            <div className="skeleton" style={{ width: '60%', height: '20px', marginBottom: '24px' }}></div>
            <div className="loader" style={{ width: '40px', height: '40px', marginBottom: '16px' }}></div>
            <p>Agents are analyzing and crafting your materials...</p>
            <p style={{ fontSize: '0.8rem' }}>This usually takes 1-3 minutes.</p>
          </div>
        ) : results ? (
          <div className="fade-in" style={{ overflowY: 'auto', flex: 1, paddingRight: '12px' }}>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
              <button onClick={() => setActiveTab('ats')} className={activeTab === 'ats' ? 'btn btn-primary' : 'btn btn-secondary'}>ATS Match</button>
              <button onClick={() => setActiveTab('resume')} className={activeTab === 'resume' ? 'btn btn-primary' : 'btn btn-secondary'}>Resume</button>
              <button onClick={() => setActiveTab('cover')} className={activeTab === 'cover' ? 'btn btn-primary' : 'btn btn-secondary'}>Cover Letter</button>
              <button onClick={() => setActiveTab('interview')} className={activeTab === 'interview' ? 'btn btn-primary' : 'btn btn-secondary'}>Interview Prep</button>
            </div>
            
            {activeTab === 'ats' && (
              <div>
                <h3>ATS Match Score</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
                  <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: `conic-gradient(var(--primary) ${results.ats_score}%, transparent 0)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold' }}>
                    <div style={{ background: '#1e293b', width: '70px', height: '70px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {results.ats_score}%
                    </div>
                  </div>
                  <p>{results.ats_feedback}</p>
                </div>
                <h4>Missing Keywords</h4>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {results.missing_keywords.map(kw => (
                    <span key={kw} style={{ background: '#ef4444', color: 'white', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem' }}>{kw}</span>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'resume' && (
              <div>
                <button onClick={() => downloadPDF(results.resume, 'tailored_resume.pdf')} className="btn btn-secondary" style={{ marginBottom: '16px' }}>
                  <FileText size={18} /> Download Resume (PDF)
                </button>
                <div
                  className="markdown-output"
                  style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px', fontSize: '0.9rem', lineHeight: '1.6' }}
                  dangerouslySetInnerHTML={{ __html: marked.parse(results.resume, { async: false }) as string }}
                />
              </div>
            )}

            {activeTab === 'cover' && (
              <div>
                <button onClick={() => downloadPDF(results.cover_letter, 'cover_letter.pdf')} className="btn btn-secondary" style={{ marginBottom: '16px' }}>
                  <FileText size={18} /> Download Cover Letter (PDF)
                </button>
                <div
                  className="markdown-output"
                  style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px', fontSize: '0.9rem', lineHeight: '1.6' }}
                  dangerouslySetInnerHTML={{ __html: marked.parse(results.cover_letter, { async: false }) as string }}
                />
              </div>
            )}

            {activeTab === 'interview' && (
              <div>
                <button onClick={() => downloadPDF(results.interview, 'interview_prep.pdf')} className="btn btn-secondary" style={{ marginBottom: '16px' }}>
                  <FileCheck size={18} /> Download Interview Prep (PDF)
                </button>
                <div
                  className="markdown-output"
                  style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px', fontSize: '0.9rem', lineHeight: '1.6' }}
                  dangerouslySetInnerHTML={{ __html: marked.parse(results.interview, { async: false }) as string }}
                />
              </div>
            )}
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            Fill the form and hit generate to see results here.
          </div>
        )}
      </div>
    </div>
  );
}
