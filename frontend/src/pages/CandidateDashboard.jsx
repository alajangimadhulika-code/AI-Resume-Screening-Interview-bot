import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { FileText, Bot, Trophy, AlertTriangle, CheckCircle, BookOpen, ExternalLink, Calendar } from 'lucide-react';

export default function CandidateDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await api.get('/analytics/candidate');
        setData(res);
      } catch (err) {
        setError(err.message || 'Failed to load dashboard metrics.');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-900">
        <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-danger-50/10 border border-danger-500/30 text-danger-500 rounded-xl p-6 text-center">
          <AlertTriangle className="h-10 w-10 mx-auto mb-4" />
          <p>{error}</p>
        </div>
      </div>
    );
  }

  const getFitBadgeStyle = (rec) => {
    if (rec.toLowerCase().includes('strong') || rec.toLowerCase().includes('hire')) {
      return 'bg-success-500/10 text-success-500 border-success-500/20';
    }
    if (rec.toLowerCase().includes('hold')) {
      return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
    }
    return 'bg-danger-500/10 text-danger-500 border-danger-500/20';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 animate-fade-in">
      
      {/* Welcome banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-r from-brand-500/10 to-emerald-500/5 p-8 rounded-2xl border border-brand-500/25">
        <div>
          <h1 className="font-display font-bold text-3xl text-white">Your Career Center</h1>
          <p className="text-slate-400 mt-1 text-sm">Review your resume evaluation status, skill assets, and mock interview preparations</p>
        </div>
        <Link to="/mock-interview" className="btn-primary px-5 py-3 text-sm flex items-center gap-2">
          <Bot className="h-4 w-4" />
          Start Mock Interview
        </Link>
      </div>

      {/* Metrics widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card p-6">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Profile Score</p>
              <h3 className="font-display font-bold text-3xl text-white mt-2">{data.resume_score}%</h3>
            </div>
            <div className="p-3 bg-brand-500/10 rounded-xl border border-brand-500/20 text-brand-500">
              <FileText className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-semibold">Matched Jobs:</span> {data.matched_jobs_count}
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Interviews Completed</p>
              <h3 className="font-display font-bold text-3xl text-white mt-2">{data.interviews_attended}</h3>
            </div>
            <div className="p-3 bg-brand-500/10 rounded-xl border border-brand-500/20 text-brand-500">
              <Bot className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <span className="text-slate-500">Preparation status:</span> Active
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Avg Interview Score</p>
              <h3 className="font-display font-bold text-3xl text-white mt-2">
                {data.avg_interview_score > 0 ? `${data.avg_interview_score}%` : 'N/A'}
              </h3>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-400">
              <Trophy className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <span className="text-slate-500">Global benchmark:</span> Top 15%
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Skill Gap Count</p>
              <h3 className="font-display font-bold text-3xl text-danger-500 mt-2">
                {data.skill_gap?.weaknesses?.length || 0}
              </h3>
            </div>
            <div className="p-3 bg-danger-500/10 rounded-xl border border-danger-500/20 text-danger-500">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <span className="text-danger-400 font-semibold">Action required</span>
          </div>
        </div>
      </div>

      {/* Main dashboard splits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Skill Gap & recommendations */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Skill gaps visual card */}
          <div className="glass-card p-8 border border-dark-700/50">
            <h2 className="font-display font-bold text-xl text-white mb-6 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-brand-500" />
              Skill Gap & Career Readiness
            </h2>
            
            <div className="space-y-6">
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold mb-2">Verified Professional Skills</p>
                <div className="flex flex-wrap gap-2">
                  {data.skill_gap?.strengths?.map((skill, index) => (
                    <span key={index} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-medium">
                      <CheckCircle className="h-3 w-3" />
                      {skill}
                    </span>
                  )) || <p className="text-sm text-slate-500">No skills parsed from resume yet.</p>}
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold mb-2">Missing Skills (Role Gaps)</p>
                <div className="flex flex-wrap gap-2">
                  {data.skill_gap?.weaknesses?.map((skill, index) => (
                    <span key={index} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-danger-500/10 border border-danger-500/25 text-danger-400 text-xs font-medium">
                      <AlertTriangle className="h-3 w-3" />
                      {skill}
                    </span>
                  )) || <p className="text-sm text-slate-500">No missing skills identified.</p>}
                </div>
              </div>
            </div>

            {/* Recommendations stack */}
            {data.skill_gap?.recommendations?.length > 0 && (
              <div className="mt-8 pt-8 border-t border-dark-700/50 space-y-4">
                <p className="text-xs text-slate-500 uppercase font-semibold">Recommended Learning Actions</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.skill_gap.recommendations.map((rec, index) => (
                    <div key={index} className="bg-dark-900/40 p-4 rounded-xl border border-dark-700/50">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-brand-500/10 text-brand-500 uppercase">
                          {rec.type}
                        </span>
                        <span className="text-xs text-slate-300 font-semibold">{rec.topic}</span>
                      </div>
                      <p className="text-slate-400 text-xs leading-relaxed">{rec.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Quick Setup & resume parser explorer */}
        <div className="space-y-8">
          <div className="glass-card p-6 border border-dark-700/50 bg-gradient-to-b from-dark-800 to-dark-900/80">
            <h3 className="font-display font-bold text-lg text-white mb-2">Resume Status</h3>
            <p className="text-slate-400 text-xs leading-relaxed mb-6">
              Your resume parsed profiles determine how well the match score ranks you in the recruiter's system. Always keep it updated.
            </p>
            <div className="space-y-4">
              <Link to="/resume-upload" className="btn-secondary w-full text-center py-3 text-xs flex justify-center gap-2">
                <FileText className="h-4 w-4" />
                Upload New Resume
              </Link>
            </div>
          </div>

          <div className="glass-card p-6 border border-dark-700/50">
            <h3 className="font-display font-semibold text-sm text-slate-200 mb-4 uppercase tracking-wider">Hiring Guidelines</h3>
            <div className="space-y-4 text-xs text-slate-400 leading-relaxed">
              <p>1. Upload a PDF/DOCX file with clear layout, sections for projects, skills and experience.</p>
              <p>2. Launch a mock interview; prepare to answer standard FastAPI/React queries.</p>
              <p>3. Generate your PDF reports containing direct citations from industry resources.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Previous Mock Interview Reports */}
      <div className="glass-card p-8 border border-dark-700/50">
        <h2 className="font-display font-bold text-xl text-white mb-6 flex items-center gap-2">
          <FileText className="h-5 w-5 text-brand-500" />
          Mock Interview History & Feedback Reports
        </h2>

        {data.recent_interviews?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-dark-700 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-4">Applied Profile</th>
                  <th className="py-4 px-4">Date Completed</th>
                  <th className="py-4 px-4">Interview Score</th>
                  <th className="py-4 px-4">Hiring Decision</th>
                  <th className="py-4 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-700/50">
                {data.recent_interviews.map((item) => (
                  <tr key={item.id} className="hover:bg-dark-800/30 transition-colors">
                    <td className="py-4 px-4 font-medium text-slate-200">{item.job_title}</td>
                    <td className="py-4 px-4 text-slate-400 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {item.date}
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-semibold text-brand-500">{item.score}%</span>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex px-2.5 py-1 border text-xs font-medium rounded-full ${getFitBadgeStyle(item.recommendation)}`}>
                        {item.recommendation}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <Link to={`/reports/${item.id}`} className="inline-flex items-center gap-1.5 text-brand-500 hover:text-brand-600 font-medium text-xs">
                        View Feedback Report
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-10 bg-dark-900/30 rounded-xl border border-dashed border-dark-700">
            <p className="text-slate-500 text-sm">You haven't attended any mock interview sessions yet.</p>
            <Link to="/mock-interview" className="btn-primary mx-auto mt-4 px-4 py-2 text-xs w-fit">
              Attend First Interview
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
