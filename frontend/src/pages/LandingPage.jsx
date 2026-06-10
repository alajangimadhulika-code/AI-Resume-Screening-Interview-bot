import React from 'react';
import { Link } from 'react-router-dom';
import { Bot, FileUser, Award, LineChart, Cpu, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="relative min-h-[calc(min-h-screen-4rem)] flex flex-col justify-between overflow-hidden">
      
      {/* Background blobs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24 relative z-10 flex-grow flex flex-col justify-center">
        <div className="text-center max-w-3xl mx-auto animate-fade-in">
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-brand-500/30 bg-brand-500/5 text-brand-500 text-xs font-semibold mb-6 animate-pulse-glow">
            <Cpu className="h-3 w-3" />
            Empowering Modern Recruitment with Gemini AI
          </div>
          
          <h1 className="text-4xl sm:text-6xl font-display font-extrabold text-white tracking-tight mb-6">
            Autonomous <span className="gradient-text">Resume Screening</span> & Interview Intelligence
          </h1>
          
          <p className="text-lg text-slate-400 mb-10 leading-relaxed">
            TalentAI automates the entire hiring funnel. Parse resumes instantly, match candidates semantically against job descriptions, rank applicants, and evaluate skills through interactive AI-driven mock interviews.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="btn-primary px-8 py-4 text-base w-full sm:w-auto">
              Get Started Free
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link to="/login" className="btn-secondary px-8 py-4 text-base w-full sm:w-auto">
              Sign In
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-24 animate-slide-up">
          
          <div className="glass-card glass-card-hover p-8">
            <div className="h-12 w-12 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-500 mb-6">
              <FileUser className="h-6 w-6" />
            </div>
            <h3 className="font-display font-bold text-xl text-white mb-3">AI Resume Parser</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Upload PDF or Word resumes. Automatically extract name, contact details, work experience, projects, skills, and certifications into structured candidate profiles.
            </p>
          </div>

          <div className="glass-card glass-card-hover p-8">
            <div className="h-12 w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6">
              <Award className="h-6 w-6" />
            </div>
            <h3 className="font-display font-bold text-xl text-white mb-3">Semantic JD Matcher</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Compare profiles with job descriptions using vector embeddings. Receive match compatibility scores (0-100), automated fit analysis, and granular skill gap feedback.
            </p>
          </div>

          <div className="glass-card glass-card-hover p-8">
            <div className="h-12 w-12 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-500 mb-6">
              <Bot className="h-6 w-6" />
            </div>
            <h3 className="font-display font-bold text-xl text-white mb-3">Mock Interview Agent</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Attend real-time technical and behavioral mock rounds. Our LLM interviewer adjusts contextually, scores answers, and delivers PDF roadmaps.
            </p>
          </div>
        </div>

        {/* Workflow Showcase */}
        <div className="mt-28 glass-card p-8 sm:p-12 border border-dark-700/50">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="font-display font-bold text-3xl text-white mb-6">
                End-to-End Recruitment Automation
              </h2>
              <div className="space-y-4">
                {[
                  "JWT-secured authentication with role-based dashboard filters.",
                  "FastAPI background pipeline with strict input validation.",
                  "Question bank retrieval via ChromaDB Vector Store RAG.",
                  "Comprehensive candidate performance PDF exports.",
                  "Real-time technical accuracy and communication rating."
                ].map((text, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-300 text-sm">{text}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative bg-dark-900/60 border border-dark-700/60 rounded-xl p-6 shadow-inner">
              <div className="flex items-center justify-between border-b border-dark-700/60 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-brand-500" />
                  <span className="text-xs font-mono text-slate-400">Mock Intervier Client v1.0</span>
                </div>
                <div className="flex gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500/50"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/50"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/50"></span>
                </div>
              </div>
              <div className="space-y-4 font-mono text-xs">
                <p className="text-brand-500">System: Seeding RAG question banks... Complete.</p>
                <div className="bg-dark-800/80 p-3 rounded border border-dark-700/30">
                  <p className="text-slate-400">Interviewer: Explain the difference between sync and async handlers in FastAPI.</p>
                </div>
                <div className="bg-brand-500/10 p-3 rounded border border-brand-500/20 text-right ml-8">
                  <p className="text-slate-200">Candidate: Async frees up the thread to process other concurrent requests during IO wait times.</p>
                </div>
                <p className="text-emerald-400">AI Evaluation: 92% (Accuracy: Strong, Communication: High)</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="border-t border-dark-700/50 bg-[#0b0f19]/30 py-8 text-center text-slate-500 text-xs">
        <p>&copy; {new Date().getFullYear()} TalentAI System. All rights reserved. Production Ready API.</p>
      </footer>
    </div>
  );
}
