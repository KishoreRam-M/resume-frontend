import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { MessageSquare, Send, UploadCloud, Mic, MicOff } from 'lucide-react';
import { extractTextFromPDF } from '../utils/pdfReader';

interface Props {
  apiKey: string;
}

interface Message {
  role: 'user' | 'model';
  content: string;
}

export default function MockInterview({ apiKey }: Props) {
  const [jobUrl, setJobUrl] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [setupDone, setSetupDone] = useState(false);
  
  const [isListening, setIsListening] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => (prev + ' ' + transcript).trim());
        setIsListening(false);
      };
      
      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, []);

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobUrl || !file) {
      setError('Please provide both a Job URL and upload your Resume.');
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF files are accepted. Please upload a .pdf resume.');
      return;
    }
    setError('');

    try {
      const text = await extractTextFromPDF(file);
      setResumeText(text);
      setSetupDone(true);
      const greeting = "Hello! I'm your technical recruiter. Let's begin the interview when you're ready. (Say hi to start)";
      setMessages([{ role: 'model', content: greeting }]);
      speakText(greeting);
    } catch {
      setError('Failed to read the PDF resume. Please ensure it is a valid PDF.');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    const newMessages: Message[] = [...messages, { role: 'user', content: userMsg }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await axios.post('https://resume-backend-orpin.vercel.app/api/interview/chat', {
        api_key: apiKey,
        resume_text: resumeText,
        job_url: jobUrl,
        chat_history: messages.slice(1), // Skip the initial greeting (index 0)
        user_message: userMsg
      });

      const reply = res.data.reply;
      setMessages([...newMessages, { role: 'model', content: reply }]);
      speakText(reply);
    } catch (err: any) {
      setMessages([...newMessages, { role: 'model', content: `⚠️ Error: ${err.response?.data?.detail || err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid-2">
      <div className="glass-panel">
        <h2>🎤 AI Mock Interview</h2>
        {!setupDone ? (
          <form onSubmit={handleSetup} style={{ marginTop: '32px' }}>
            <div className="input-group">
              <label>Target Job URL</label>
              <input value={jobUrl} onChange={e => setJobUrl(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>Upload Resume (.pdf only)</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="file" 
                  accept=".pdf" 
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
            {error && <p style={{ color: '#EF4444' }}>{error}</p>}
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Start Interview Session</button>
          </form>
        ) : (
          <div style={{ marginTop: '32px' }}>
            <p><strong>Job Target:</strong> {jobUrl}</p>
            <p style={{ color: 'var(--text-muted)' }}>The AI has reviewed your resume and the job target. Answer naturally as if it were a real interview.</p>
            <button onClick={() => setSetupDone(false)} className="btn btn-secondary" style={{ marginTop: '16px' }}>Reset Context</button>
          </div>
        )}
      </div>

      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '600px', padding: 0 }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <MessageSquare color="var(--primary)" />
          <h3 style={{ margin: 0 }}>Live Chat</h3>
        </div>
        
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {!setupDone && <div style={{ margin: 'auto', color: 'var(--text-muted)' }}>Complete the setup on the left to begin.</div>}
          
          {setupDone && messages.map((msg, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <div style={{ 
                maxWidth: '80%', 
                padding: '12px 16px', 
                borderRadius: '12px',
                background: msg.role === 'user' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                border: msg.role === 'model' ? '1px solid var(--border)' : 'none',
                color: msg.role === 'user' ? 'white' : 'var(--text-main)',
                whiteSpace: 'pre-wrap'
              }}>
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <div style={{ padding: '12px 16px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)' }}>
                <div className="loader" style={{ width: '16px', height: '16px', borderTopColor: 'var(--text-muted)' }}></div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {setupDone && (
          <form onSubmit={handleSend} style={{ padding: '16px', borderTop: '1px solid var(--border)', display: 'flex', gap: '12px' }}>
            <button 
              type="button" 
              onClick={() => {
                if (isListening) {
                  recognitionRef.current?.stop();
                } else {
                  recognitionRef.current?.start();
                  setIsListening(true);
                }
              }}
              className="btn btn-secondary" 
              style={{ padding: '12px', background: isListening ? '#ef4444' : '', border: isListening ? 'none' : '' }}
              disabled={loading || !recognitionRef.current}
              title="Speak your answer"
            >
              {isListening ? <MicOff size={18} color="white" /> : <Mic size={18} />}
            </button>
            <input 
              value={input} 
              onChange={e => setInput(e.target.value)} 
              placeholder="Type or speak your answer..." 
              style={{ marginBottom: 0, flex: 1 }}
              disabled={loading}
            />
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ padding: '12px' }}>
              <Send size={18} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
