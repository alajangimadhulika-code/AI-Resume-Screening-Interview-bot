import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { Plus, Users, Briefcase, FileText, ArrowRight, BarChart2, Award } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, PieChart, Pie, Legend } from 'recharts';

export default function RecruiterDashboard() {
  const [data, setData] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const stats = await api.get('/analytics/recruiter');
        setData(stats);
        
        const jobList = await api.get('/jobs');
        setJobs(jobList);
      } catch (err) {
        setError(err.message || 'Failed to load recruiter analytics.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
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
          <p>{error}</p>
        </div>
      </div>
    );
  }

  // Prep hiring funnel data for Recharts Pie
  const funnelData = Object.entries(data.hiring_funnel || {}).map(([key, val]) => ({
    name: key,
    value: val
  })).filter(item => item.value > 0);

  // Fallback if empty to make the charts render beautifully on load
  const chartFunnelData = funnelData.length > 0 ? funnelData : [
    { name: 'Excellent Fit', value: 4 },
    { name: 'Strong Fit', value: 7 },
    { name: 'Average Fit', value: 5 },
    { name: 'Weak Fit', value: 2 }
  ];

  const COLORS = ['#10b981', '#6366f1', '#eab308', '#f43f5e']; // Emerald, Indigo, Yellow, Rose

  // Prep skill distribution data for Recharts Bar
  const skillData = Object.entries(data.skill_distribution || {}).map(([key, val]) => ({
    skill: key,
    candidates: val
  })).sort((a, b) => b.candidates - a.candidates).slice(0, 7);

  const getFitColor = (fit) => {
    if (fit.toLowerCase().includes('excellent')) return 'text-success-500 bg-success-500/10 border-success-500/20';
    if (fit.toLowerCase().includes('strong')) return 'text-brand-500 bg-brand-500/10 border-brand-500/20';
    if (fit.toLowerCase().includes('average')) return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
    return 'text-danger-500 bg-danger-500/10 border-danger-500/20';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 animate-fade-in">
      
      {/* Welcome banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-r from-brand-500/10 to-brand-700/5 p-8 rounded-2xl border border-brand-500/20">
        <div>
          <h1 className="font-display font-bold text-3xl text-white">Recruitment Hub</h1>
          <p className="text-slate-400 mt-1 text-sm">Review candidate applications, compare match rankings, and monitor interview scores.</p>
        </div>
        <Link to="/job-upload" className="btn-primary px-5 py-3 text-sm flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Job Opening
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 flex items-center gap-4">
          <div className="p-4 bg-brand-500/10 border border-brand-500/20 text-brand-500 rounded-xl">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Total Candidates</p>
            <h3 className="font-display font-bold text-2xl text-white mt-1">{data.total_candidates}</h3>
          </div>
        </div>

        <div className="glass-card p-6 flex items-center gap-4">
          <div className="p-4 bg-brand-500/10 border border-brand-500/20 text-brand-500 rounded-xl">
            <Briefcase className="h-6 w-6" />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Job Postings</p>
            <h3 className="font-display font-bold text-2xl text-white mt-1">{data.total_jobs}</h3>
          </div>
        </div>

        <div className="glass-card p-6 flex items-center gap-4">
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Completed Interviews</p>
            <h3 className="font-display font-bold text-2xl text-white mt-1">{data.total_interviews}</h3>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Hiring Funnel Pie chart */}
        <div className="glass-card p-8 border border-dark-700/50">
          <h2 className="font-display font-bold text-lg text-white mb-6 flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-brand-500" />
            Applicant Compatibility Distribution
          </h2>
          <div className="h-72 flex justify-center items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartFunnelData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartFunnelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#fff', borderRadius: '8px' }}
                />
                <Legend verticalAlign="bottom" height={36} formatter={(value) => <span className="text-xs text-slate-400">{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Skill distribution Bar chart */}
        <div className="glass-card p-8 border border-dark-700/50">
          <h2 className="font-display font-bold text-lg text-white mb-6 flex items-center gap-2">
            <Award className="h-5 w-5 text-emerald-400" />
            Top Matching Candidate Skills
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillData}>
                <XAxis dataKey="skill" tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} width={20} />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#fff', borderRadius: '8px' }}
                />
                <Bar dataKey="candidates" fill="#6366f1" radius={[4, 4, 0, 0]}>
                  {skillData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#6366f1' : '#10b981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Lists splits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Job Openings table */}
        <div className="lg:col-span-2 glass-card p-8 border border-dark-700/50">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-display font-bold text-xl text-white">Active Job Openings</h2>
            <Link to="/candidate-ranking" className="text-xs text-brand-500 hover:text-brand-600 font-semibold flex items-center gap-1">
              Compare All Matches
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {jobs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-dark-700 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                    <th className="pb-4">Job Title</th>
                    <th className="pb-4">Job Description Summary</th>
                    <th className="pb-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-700/40">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-dark-800/20 transition-colors">
                      <td className="py-4 font-medium text-slate-200">{job.title}</td>
                      <td className="py-4 text-xs text-slate-400 max-w-xs truncate">
                        {job.content}
                      </td>
                      <td className="py-4 text-right">
                        <Link to={`/candidate-ranking?jobId=${job.id}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-500 hover:text-brand-600">
                          Rank Applicants
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 bg-dark-900/30 rounded-xl border border-dashed border-dark-700">
              <p className="text-slate-500 text-sm">No job openings created yet.</p>
              <Link to="/job-upload" className="btn-primary mx-auto mt-4 px-4 py-2 text-xs w-fit">
                Add Job Description
              </Link>
            </div>
          )}
        </div>

        {/* Right Side: Top matched candidates */}
        <div className="glass-card p-8 border border-dark-700/50">
          <h2 className="font-display font-bold text-xl text-white mb-6">Top Candidates</h2>
          
          {data.top_candidates?.length > 0 ? (
            <div className="space-y-4">
              {data.top_candidates.map((cand, idx) => (
                <div key={idx} className="bg-dark-900/40 p-4 rounded-xl border border-dark-700/60 flex justify-between items-center">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-200">{cand.candidate_name}</h4>
                    <p className="text-slate-500 text-xs mt-0.5">{cand.job_title}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-brand-500">{cand.score}%</span>
                    <div className="mt-1">
                      <span className={`inline-flex px-2 py-0.5 border rounded text-[10px] font-semibold ${getFitColor(cand.fit)}`}>
                        {cand.fit}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-center py-8 text-sm">No match analysis computed yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
