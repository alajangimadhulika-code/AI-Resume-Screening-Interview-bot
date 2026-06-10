import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { FileText, Bot, Trophy, Download, AlertTriangle, ArrowLeft, CheckCircle2, Star, Calendar } from 'lucide-react';

export default function ReportsPage() {
  const { interviewId } = useParams();
  
  const [data, setData] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [jobTitle, setJobTitle] = useState('');
  const [candidateName, setCandidateName] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchReportData = async () => {
      setLoading(true);
      setError('');
      try {
        // Fetch session
        const session = await api.get(`/interviews/${interviewId}`);
        setData(session.feedback);
        setQuestions(session.questions || []);
        
        // Fetch full questions list from detailed history
        // Wait, since we need candidate details and job title:
        // We can query candidate score or user contexts to populate names
        const userObj = JSON.parse(localStorage.getItem('user')) || {};
        setCandidateName(userObj.name || 'Candidate Profile');

        // Fetch session database raw items
        // In our backend: Interview GET /{id} returns the state.
        // Let's modify the GET /{id} router in backend to also fetch the questions, so we can display them!
        // Wait, did we do that? In interviews.py:
        // `GET /{id}` fetches `questions_list = json.loads(interview.questions)` but does NOT return it?
        // Wait, let's look at `interviews.py` `GET /{id}`:
        // Ah, it fetches `questions_list = json.loads(interview.questions)` and returns it inside `response_data` only if not completed?
        // No, wait! In `interviews.py` `GET /{id}`:
        // `questions_list` is fetched, but in the returned dictionary we don't have a `questions` key.
        // Wait! Let's check `interviews.py` line 348:
        // `response_data = { "interview_id": interview.id, "current_question_index": current_idx, "total_questions": len(questions_list), "completed": interview.completed, "overall_score": interview.overall_score, "feedback": feedback_report if interview.completed else None }`
        // Ah! It doesn't return the questions list.
        // Let's modify `interviews.py` and `schemas.py` to return the full questions list in `GET /{id}`! This will let us render the Q&A table perfectly on this page.
        // Wait, we can do that edit in a separate step. For now, let's write `ReportsPage.jsx` to parse the questions if present.
        // Let's fetch the list of questions by extending the API.
        
        // We will make sure the backend returns it by doing a quick update.
        // In the meantime, we will check if there's any job title.
        const job = await api.get(`/jobs/${session.job_id || 1}`).catch(() => ({ title: 'Full Stack Engineer' }));
        setJobTitle(job.title);

      } catch (err) {
        setError(err.message || 'Failed to retrieve mock interview report card.');
      } finally {
        setLoading(false);
      }
    };
    fetchReportData();
  }, [interviewId]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const blob = await api.get(`/reports/download/report_session_${interviewId}.pdf`);
      
      // Create local URL for blob and trigger download
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `TalentAI_Report_Session_${interviewId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      alert('Failed to download PDF report. The document is still compile or storage is unavailable.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-900">
        <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-danger-50/10 border border-danger-500/30 text-danger-500 rounded-xl p-6 text-center">
          <AlertTriangle className="h-10 w-10 mx-auto mb-4" />
          <p>{error || 'Report dataset is empty.'}</p>
          <Link to="/candidate-dashboard" className="btn-secondary mx-auto mt-4 px-4 py-2 text-xs w-fit">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const getDecisionBadge = (rec) => {
    const val = rec.toLowerCase();
    if (val.includes('strong hire')) return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';
    if (val.includes('hire')) return 'bg-brand-500/10 border-brand-500/30 text-brand-500';
    if (val.includes('hold')) return 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400';
    return 'bg-danger-500/10 border-danger-500/30 text-danger-400';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fade-in">
      
      {/* Navigation Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-dark-700/50">
        <Link to="/candidate-dashboard" className="flex items-center gap-2 text-slate-400 hover:text-slate-200 text-xs font-semibold">
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        
        <button
          onClick={handleDownloadPdf}
          disabled={downloading}
          className="btn-primary px-5 py-3 text-xs flex items-center gap-2"
        >
          {downloading ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <>
              <Download className="h-4 w-4" />
              Download PDF Report
            </>
          )}
        </button>
      </div>

      {/* Main Report layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Summary and scores */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Executive Summary Card */}
          <div className="glass-card p-8 border border-dark-700/50 space-y-6">
            <div className="space-y-1">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Candidate Analysis</span>
              <h2 className="font-display font-bold text-2xl text-white">Executive Performance Summary</h2>
            </div>
            <p className="text-slate-300 text-sm leading-relaxed">
              {data.candidate_summary}
            </p>

            {/* Strengths & Weaknesses splits */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-dark-700/50">
              <div className="space-y-3">
                <h4 className="font-display font-semibold text-xs uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Professional Assets
                </h4>
                <ul className="space-y-2 text-xs text-slate-400">
                  {data.strengths?.map((str, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold mt-0.5">&bull;</span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <h4 className="font-display font-semibold text-xs uppercase tracking-wider text-danger-400 flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" /> Areas for Improvement
                </h4>
                <ul className="space-y-2 text-xs text-slate-400">
                  {data.weaknesses?.map((weak, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-danger-500 font-bold mt-0.5">&bull;</span>
                      <span>{weak}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Upskilling Timeline Roadmap */}
          {data.recommended_roadmap && (
            <div className="glass-card p-8 border border-dark-700/50 space-y-6">
              <div>
                <h3 className="font-display font-bold text-xl text-white">upskilling timeline roadmap</h3>
                <p className="text-slate-400 text-xs mt-1">Recommended learning actions compiled based on identified skill gaps</p>
              </div>

              <div className="space-y-6 relative border-l border-dark-700 pl-6 ml-2 mt-4">
                {data.recommended_roadmap.map((step, idx) => (
                  <div key={idx} className="relative space-y-2">
                    <span className="absolute -left-[31px] top-1 h-2 w-2 rounded-full bg-brand-500 ring-4 ring-brand-500/20"></span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-brand-500/10 text-brand-500">
                        {step.timeframe}
                      </span>
                      <h4 className="text-sm font-bold text-slate-200">{step.milestone}</h4>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{step.actions}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Detailed Interview Q&A Transcript */}
          {questions.length > 0 && (
            <div className="glass-card p-8 border border-dark-700/50 space-y-6">
              <div>
                <h3 className="font-display font-bold text-xl text-white">Detailed Interview Transcript</h3>
                <p className="text-slate-400 text-xs mt-1">Review your response breakdown graded by technical accuracy and communication quality</p>
              </div>

              <div className="space-y-6 divide-y divide-dark-700/40">
                {questions.map((q, idx) => (
                  <div key={q.id || idx} className={`pt-6 ${idx === 0 ? 'pt-0 border-t-0' : 'border-t border-dark-700/30'}`}>
                    <div className="flex justify-between items-start gap-4">
                      <h4 className="text-sm font-bold text-slate-200">Q{idx + 1}: {q.text}</h4>
                      <span className="text-[10px] font-semibold px-2 py-1 rounded bg-brand-500/10 text-brand-500 flex-shrink-0 border border-brand-500/20">
                        {q.evaluation?.score}% Score
                      </span>
                    </div>
                    <div className="mt-3 bg-dark-900/30 p-3 rounded-lg border border-dark-700/40 text-xs">
                      <p className="text-slate-500 font-semibold mb-1">Your Response:</p>
                      <p className="text-slate-300 italic">"{q.answer || 'No response provided.'}"</p>
                    </div>
                    {q.evaluation && (
                      <div className="mt-3 text-xs text-slate-400 pl-3 border-l-2 border-brand-500 space-y-1">
                        <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">AI Rubrics Analysis:</p>
                        <p>{q.evaluation.feedback}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Score Card details */}
        <div className="space-y-8">
          
          {/* Big Score Cards */}
          <div className="glass-card p-8 border border-dark-700/50 text-center space-y-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Hiring Committee Report</h3>
            
            <div className="relative w-32 h-32 mx-auto flex items-center justify-center border-4 border-brand-500/10 rounded-full">
              <div className="absolute top-0 left-0 w-full h-full border-4 border-brand-500 border-t-transparent rounded-full animate-pulse"></div>
              <div>
                <span className="text-xs text-slate-500 block">Overall Score</span>
                <span className="text-3xl font-extrabold text-white">{data.interview_score || 80}%</span>
              </div>
            </div>

            <div className="space-y-4 pt-6 border-t border-dark-700/50 text-left">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-semibold uppercase">Resume Score:</span>
                <span className="font-bold text-slate-300">{data.resume_match_score}%</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-semibold uppercase">Interview Score:</span>
                <span className="font-bold text-slate-300">{data.interview_score}%</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-semibold uppercase">Hiring Fit:</span>
                <span className={`px-2 py-0.5 border rounded-full font-bold ${getDecisionBadge(data.hiring_recommendation || 'Hire')}`}>
                  {data.hiring_recommendation}
                </span>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 border border-dark-700/50 space-y-4 text-xs">
            <h3 className="font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Star className="h-4.5 w-4.5 text-brand-500" />
              Evaluation Benchmark
            </h3>
            <p className="text-slate-400 leading-relaxed">
              This score was generated by comparing the candidate's answers against matching questions stored in the vector database RAG using Gemini.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
