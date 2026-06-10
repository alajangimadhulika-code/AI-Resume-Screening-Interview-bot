import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { Briefcase, Bot, FileText, CheckCircle2, AlertCircle, Award, ListChecks } from 'lucide-react';

export default function JobDescriptionUpload() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [extractedData, setExtractedData] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/jobs', { title, content });
      setExtractedData(response.extracted_skills);
      setSuccess(true);
      setTimeout(() => {
        navigate('/recruiter-dashboard');
      }, 3500);
    } catch (err) {
      setError(err.message || 'Failed to publish job opening.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-10 animate-fade-in">
      <div>
        <h1 className="font-display font-bold text-3xl text-white">Post a New Job Opening</h1>
        <p className="text-slate-400 mt-1 text-sm">Create a job posting by pasting or writing the requirements. TalentAI will use Gemini to automatically extract skills, responsibilities, and qualifications.</p>
      </div>

      {error && (
        <div className="bg-danger-50/10 border border-danger-500/30 text-danger-500 rounded-xl p-4 flex items-start gap-3 text-sm">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="bg-success-50/10 border border-success-500/30 text-success-500 rounded-xl p-4 flex items-start gap-3 text-sm">
          <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-emerald-400" />
          <div>
            <p className="font-semibold">Job Opening Successfully Published!</p>
            <p className="text-xs text-slate-300 mt-1">Successfully extracted requirements using Gemini. Redirecting to recruiter dashboard...</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Upload Form */}
        <div className="lg:col-span-2 glass-card p-8 border border-dark-700/50">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-slate-300 mb-1.5">
                Job Opening Title
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Briefcase className="h-5 w-5" />
                </div>
                <input
                  id="title"
                  type="text"
                  required
                  disabled={loading || success}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="glass-input w-full pl-11 py-3 text-sm"
                  placeholder="e.g. Senior Full-Stack Developer (FastAPI & React)"
                />
              </div>
            </div>

            <div>
              <label htmlFor="content" className="block text-sm font-medium text-slate-300 mb-1.5">
                Job Description Details
              </label>
              <textarea
                id="content"
                rows="10"
                required
                disabled={loading || success}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="glass-input w-full p-4 text-sm font-sans"
                placeholder="Paste the full job description details, qualifications, experience criteria, and responsibilities here..."
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="btn-primary w-full py-3.5 text-sm flex items-center justify-center"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Bot className="h-4 w-4" />
                  Analyze and Publish Job
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Side: Gemini Extracted parameters preview */}
        <div className="space-y-6">
          <div className="glass-card p-6 border border-dark-700/50">
            <h3 className="font-display font-semibold text-sm text-slate-200 mb-4 uppercase tracking-wider flex items-center gap-2">
              <Bot className="h-4 w-4 text-brand-500" />
              Gemini Analyzer
            </h3>
            
            {extractedData ? (
              <div className="space-y-6 text-xs animate-fade-in">
                <div>
                  <p className="text-slate-500 font-semibold mb-2 flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-brand-500" /> Required Skills
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {extractedData.required_skills?.map((s, i) => (
                      <span key={i} className="px-2 py-1 bg-brand-500/10 text-brand-500 rounded font-medium">{s}</span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-slate-500 font-semibold mb-2 flex items-center gap-1.5">
                    <ListChecks className="h-3.5 w-3.5 text-emerald-400" /> Key Responsibilities
                  </p>
                  <ul className="space-y-1 text-slate-400 list-disc pl-4">
                    {extractedData.responsibilities?.slice(0, 4).map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500 space-y-2">
                <FileText className="h-8 w-8 mx-auto text-dark-600" />
                <p className="text-xs">Publish a job description to explore extracted metadata parameters.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
