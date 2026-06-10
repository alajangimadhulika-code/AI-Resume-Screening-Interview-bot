import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { Upload, FileText, CheckCircle2, AlertCircle, Bot, User, Briefcase, Award } from 'lucide-react';

export default function ResumeUpload() {
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [parsedProfile, setParsedProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('skills');

  useEffect(() => {
    // Attempt to load existing parsed profile
    const loadProfile = async () => {
      try {
        const profile = await api.get('/resumes/me');
        if (profile && profile.parsed_content) {
          setParsedProfile(profile.parsed_content);
        }
      } catch (e) {
        // No resume uploaded yet
      }
    };
    loadProfile();
  }, []);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      validateAndSetFile(droppedFile);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext !== 'pdf' && ext !== 'docx') {
      setError('Invalid file format. Please upload a PDF or DOCX resume.');
      setFile(null);
      return;
    }
    setError('');
    setFile(file);
  };

  const handleUpload = async () => {
    if (!file) return;
    setError('');
    setLoading(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/resumes/upload', formData);
      setParsedProfile(response.parsed_content);
    } catch (err) {
      setError(err.message || 'Failed to upload and parse resume.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-10 animate-fade-in">
      <div>
        <h1 className="font-display font-bold text-3xl text-white">Upload Your Resume</h1>
        <p className="text-slate-400 mt-1 text-sm">Upload your professional resume in PDF or Word format. TalentAI parses your profile to identify skill sets and rank your compatibility.</p>
      </div>

      {error && (
        <div className="bg-danger-50/10 border border-danger-500/30 text-danger-500 rounded-xl p-4 flex items-start gap-3 text-sm">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Upload Zone */}
      {!parsedProfile && (
        <div 
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={`glass-card p-12 border-2 border-dashed rounded-2xl text-center transition-all ${
            dragActive ? 'border-brand-500 bg-brand-500/5' : 'border-dark-700 hover:border-dark-600'
          }`}
        >
          <input 
            type="file" 
            id="file-upload" 
            className="hidden" 
            accept=".pdf,.docx" 
            onChange={handleChange}
          />
          
          <div className="max-w-md mx-auto space-y-4">
            <div className="h-16 w-16 bg-brand-500/10 border border-brand-500/20 text-brand-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Upload className="h-8 w-8" />
            </div>
            
            {file ? (
              <div className="space-y-4">
                <p className="text-slate-200 font-semibold flex items-center justify-center gap-2">
                  <FileText className="h-5 w-5 text-brand-500" />
                  {file.name}
                </p>
                <p className="text-xs text-slate-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                
                <div className="flex gap-3 justify-center">
                  <button 
                    onClick={handleUpload} 
                    disabled={loading}
                    className="btn-primary px-6 py-2.5 text-xs flex items-center gap-2"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Bot className="h-4 w-4" />
                        Parse with Gemini
                      </>
                    )}
                  </button>
                  <button 
                    onClick={() => setFile(null)} 
                    disabled={loading}
                    className="btn-secondary px-6 py-2.5 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h3 className="font-display font-bold text-lg text-white">Drag & drop your resume</h3>
                <p className="text-xs text-slate-500">Supports PDF and DOCX formats up to 5MB</p>
                <label 
                  htmlFor="file-upload" 
                  className="btn-secondary px-6 py-3 text-xs w-fit mx-auto cursor-pointer flex items-center gap-2 justify-center"
                >
                  Browse File
                </label>
              </>
            )}
          </div>
        </div>
      )}

      {/* Parsed Profile Viewer */}
      {parsedProfile && (
        <div className="space-y-8">
          <div className="flex justify-between items-center bg-[#0b0f19]/45 border border-dark-700/60 p-6 rounded-2xl">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Parsed Profile: {parsedProfile.name || 'Candidate'}</h3>
                <p className="text-slate-400 text-xs mt-0.5">{parsedProfile.email} &bull; {parsedProfile.phone}</p>
              </div>
            </div>
            <button 
              onClick={() => setParsedProfile(null)}
              className="btn-secondary px-4 py-2 text-xs"
            >
              Upload Another
            </button>
          </div>

          <div className="glass-card overflow-hidden border border-dark-700/60">
            {/* Tabs */}
            <div className="flex border-b border-dark-700 bg-dark-800/40">
              {['skills', 'experience', 'education', 'projects'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-4 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 ${
                    activeTab === tab 
                      ? 'border-brand-500 text-brand-500 bg-brand-500/5' 
                      : 'border-transparent text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="p-8">
              {activeTab === 'skills' && (
                <div className="space-y-6">
                  <h4 className="font-display font-semibold text-slate-200 flex items-center gap-2">
                    <Award className="h-5 w-5 text-brand-500" />
                    Extracted Skills & Certifications
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {parsedProfile.skills?.map((skill, idx) => (
                      <span key={idx} className="px-3 py-1.5 rounded-lg bg-brand-500/10 border border-brand-500/25 text-brand-500 text-xs font-medium">
                        {skill}
                      </span>
                    ))}
                  </div>
                  {parsedProfile.certifications?.length > 0 && (
                    <div className="pt-6 border-t border-dark-700/50 space-y-3">
                      <p className="text-xs text-slate-500 uppercase font-semibold">Certifications</p>
                      <div className="flex flex-wrap gap-2">
                        {parsedProfile.certifications.map((cert, idx) => (
                          <span key={idx} className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
                            {cert}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'experience' && (
                <div className="space-y-8">
                  <h4 className="font-display font-semibold text-slate-200 flex items-center gap-2">
                    <Briefcase className="h-5 w-5 text-brand-500" />
                    Professional Work Experience
                  </h4>
                  <div className="space-y-6 relative border-l border-dark-700 pl-6 ml-2">
                    {parsedProfile.work_experience?.map((exp, idx) => (
                      <div key={idx} className="relative space-y-2">
                        <span className="absolute -left-[31px] top-1.5 h-2 w-2 rounded-full bg-brand-500 ring-4 ring-brand-500/20"></span>
                        <div className="flex justify-between items-start">
                          <h5 className="font-bold text-slate-100 text-sm">{exp.role}</h5>
                          <span className="text-xs text-slate-500 font-medium">{exp.duration}</span>
                        </div>
                        <p className="text-xs text-brand-500 font-semibold">{exp.company}</p>
                        <p className="text-xs text-slate-400 leading-relaxed">{exp.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'education' && (
                <div className="space-y-6">
                  <h4 className="font-display font-semibold text-slate-200 flex items-center gap-2">
                    <User className="h-5 w-5 text-brand-500" />
                    Academic Education Background
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {parsedProfile.education?.map((edu, idx) => (
                      <div key={idx} className="bg-dark-900/30 p-5 rounded-xl border border-dark-700/50 space-y-2">
                        <span className="text-[10px] text-brand-500 font-mono">{edu.year}</span>
                        <h5 className="font-bold text-slate-200 text-sm">{edu.degree} &bull; {edu.field_of_study}</h5>
                        <p className="text-xs text-slate-400">{edu.school}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'projects' && (
                <div className="space-y-6">
                  <h4 className="font-display font-semibold text-slate-200 flex items-center gap-2">
                    <FileText className="h-5 w-5 text-brand-500" />
                    Highlighted Technical Projects
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {parsedProfile.projects?.map((proj, idx) => (
                      <div key={idx} className="bg-dark-900/40 p-5 rounded-xl border border-dark-700/50 space-y-3">
                        <h5 className="font-bold text-slate-100 text-sm">{proj.name}</h5>
                        <p className="text-xs text-slate-400 leading-relaxed">{proj.description}</p>
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {proj.technologies_used?.map((tech, tIdx) => (
                            <span key={tIdx} className="text-[10px] px-2 py-0.5 rounded bg-dark-700 text-slate-300">
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
