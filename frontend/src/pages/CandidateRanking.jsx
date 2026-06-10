import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { Briefcase, Users, ChevronDown, ChevronUp, AlertCircle, Award, CheckCircle2, FileText, Sparkles } from 'lucide-react';

export default function CandidateRanking() {
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get('jobId');

  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(initialJobId || '');
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // State to track expanded candidate detail rows
  const [expandedId, setExpandedId] = useState(null);
  const [detailData, setDetailData] = useState({});
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const list = await api.get('/jobs');
        setJobs(list);
        if (list.length > 0 && !selectedJobId) {
          setSelectedJobId(list[0].id.toString());
        }
      } catch (err) {
        setError('Failed to fetch job postings list.');
      }
    };
    fetchJobs();
  }, []);

  useEffect(() => {
    if (!selectedJobId) return;
    
    const fetchRankings = async () => {
      setLoading(true);
      setError('');
      try {
        const rankList = await api.get(`/matching/rankings/${selectedJobId}`);
        setRankings(rankList);
        setExpandedId(null); // Clear active expander
      } catch (err) {
        setError(err.message || 'Failed to fetch rankings list for job opening.');
      } finally {
        setLoading(false);
      }
    };
    fetchRankings();
  }, [selectedJobId]);

  const toggleRow = async (candidateId) => {
    if (expandedId === candidateId) {
      setExpandedId(null);
      return;
    }

    setExpandedId(candidateId);
    
    // Fetch details if not already loaded
    if (!detailData[candidateId]) {
      setDetailLoading(true);
      try {
        const details = await api.get(`/matching/score/${selectedJobId}?candidate_id=${candidateId}`);
        setDetailData(prev => ({ ...prev, [candidateId]: details }));
      } catch (err) {
        console.error('Failed to load detailed profile matches:', err);
      } finally {
        setDetailLoading(false);
      }
    }
  };

  const getFitBadge = (fit) => {
    const fitLower = fit.toLowerCase();
    if (fitLower.includes('excellent')) return 'text-success-500 bg-success-500/10 border-success-500/20';
    if (fitLower.includes('strong')) return 'text-brand-500 bg-brand-500/10 border-brand-500/20';
    if (fitLower.includes('average')) return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
    return 'text-danger-500 bg-danger-500/10 border-danger-500/20';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="font-display font-bold text-3xl text-white font-display">Candidate Fit Rankings</h1>
        <p className="text-slate-400 mt-1 text-sm">Review resume-to-JD match comparisons across all candidates, ranked semantically by Gemini AI matching algorithms.</p>
      </div>

      {/* Filter Header */}
      <div className="glass-card p-6 border border-dark-700/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Briefcase className="h-5 w-5 text-brand-500" />
          <span className="text-sm font-semibold text-slate-300">Select Job Opening:</span>
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="glass-input py-2 px-4 text-sm max-w-xs flex-grow cursor-pointer"
          >
            <option value="" disabled>Choose post...</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>{job.title}</option>
            ))}
          </select>
        </div>
        <div className="text-xs text-slate-500">
          Rankings computed: <span className="text-slate-300 font-semibold">{rankings.length} applicants</span>
        </div>
      </div>

      {error && (
        <div className="bg-danger-50/10 border border-danger-500/30 text-danger-500 rounded-xl p-4 flex items-center gap-2">
          <AlertCircle className="h-5 w-5" />
          <p>{error}</p>
        </div>
      )}

      {/* Rankings List */}
      <div className="glass-card border border-dark-700/50 overflow-hidden">
        {loading ? (
          <div className="py-20 text-center">
            <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-500 text-sm">Processing applicant parameters with Gemini...</p>
          </div>
        ) : rankings.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-dark-700 bg-dark-800/20 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-6 text-center w-16">Rank</th>
                  <th className="py-4 px-6">Applicant Name</th>
                  <th className="py-4 px-6 text-center">Compatibility</th>
                  <th className="py-4 px-6 text-center">Overall Fit</th>
                  <th className="py-4 px-6 text-center">Skills Grid</th>
                  <th className="py-4 px-6 text-right w-36">Match Analysis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-700/50">
                {rankings.map((item, idx) => (
                  <React.Fragment key={item.candidate_id}>
                    <tr 
                      className={`hover:bg-dark-800/25 transition-colors cursor-pointer ${
                        expandedId === item.candidate_id ? 'bg-dark-800/10' : ''
                      }`}
                      onClick={() => toggleRow(item.candidate_id)}
                    >
                      <td className="py-4 px-6 text-center font-bold text-slate-400">{idx + 1}</td>
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-200">{item.candidate_name}</div>
                        <div className="text-slate-500 text-xs mt-0.5">{item.candidate_email}</div>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className="text-base font-extrabold text-brand-500">{item.score}%</span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className={`inline-flex px-2.5 py-1 border rounded-full text-xs font-medium ${getFitBadge(item.overall_fit)}`}>
                          {item.overall_fit}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center text-xs font-semibold">
                        <span className="text-success-500">{item.matched_skills_count} match</span>
                        <span className="text-slate-500 mx-1.5">&bull;</span>
                        <span className="text-danger-500">{item.missing_skills_count} missing</span>
                      </td>
                      <td className="py-4 px-6 text-right text-slate-400">
                        {expandedId === item.candidate_id ? (
                          <ChevronUp className="h-4.5 w-4.5 ml-auto" />
                        ) : (
                          <ChevronDown className="h-4.5 w-4.5 ml-auto" />
                        )}
                      </td>
                    </tr>
                    
                    {/* Collapsible Row details */}
                    {expandedId === item.candidate_id && (
                      <tr>
                        <td colSpan="6" className="bg-[#0b0f19]/60 px-8 py-6 border-t border-b border-dark-700/40">
                          {detailLoading ? (
                            <div className="flex items-center justify-center py-6 gap-2 text-xs text-slate-400">
                              <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                              Summarizing match gaps...
                            </div>
                          ) : detailData[item.candidate_id] ? (
                            <div className="space-y-6 text-xs leading-relaxed animate-fade-in">
                              
                              {/* Strengths / missing visualizer */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div>
                                  <h5 className="font-semibold text-slate-300 mb-2.5 flex items-center gap-1.5">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Matched Skills Checklist
                                  </h5>
                                  <div className="flex flex-wrap gap-1.5">
                                    {detailData[item.candidate_id].matched_skills?.map((s, i) => (
                                      <span key={i} className="px-2 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded font-medium">{s}</span>
                                    )) || 'No skill assets overlap.'}
                                  </div>
                                </div>
                                <div>
                                  <h5 className="font-semibold text-slate-300 mb-2.5 flex items-center gap-1.5">
                                    <AlertCircle className="h-4 w-4 text-danger-400" /> Key Gaps
                                  </h5>
                                  <div className="flex flex-wrap gap-1.5">
                                    {detailData[item.candidate_id].missing_skills?.map((s, i) => (
                                      <span key={i} className="px-2 py-1 bg-danger-500/10 border border-danger-500/20 text-danger-400 rounded font-medium">{s}</span>
                                    )) || 'All required skills matched!'}
                                  </div>
                                </div>
                              </div>

                              <div className="border-t border-dark-700/50 pt-4 space-y-4">
                                <div>
                                  <h6 className="font-semibold text-slate-300 mb-1 font-display">Experience Compatibility</h6>
                                  <p className="text-slate-400">{detailData[item.candidate_id].experience_match}</p>
                                </div>
                                <div>
                                  <h6 className="font-semibold text-slate-300 mb-1 font-display">Education Compatibility</h6>
                                  <p className="text-slate-400">{detailData[item.candidate_id].education_match}</p>
                                </div>
                                <div className="bg-brand-500/5 p-4 rounded-xl border border-brand-500/20">
                                  <h6 className="font-semibold text-brand-500 mb-1 flex items-center gap-1.5 font-display">
                                    <Sparkles className="h-3.5 w-3.5" /> Hiring Recommendation Summary
                                  </h6>
                                  <p className="text-slate-300">{detailData[item.candidate_id].recommendation}</p>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <p className="text-danger-500 text-xs text-center py-4">Failed to load detailed profile fit metrics.</p>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-20 text-center text-slate-500 space-y-3">
            <Users className="h-10 w-10 mx-auto text-dark-700" />
            <p>No candidate profiles uploaded matching this posting yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
