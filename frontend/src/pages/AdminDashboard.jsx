import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { Users, Briefcase, FileText, Cpu, Trash2, ShieldAlert, Award, Calendar, RefreshCw } from 'lucide-react';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submittingId, setSubmittingId] = useState(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const stats = await api.get('/analytics/admin');
      setData(stats);
      
      const userList = await api.get('/admin/users');
      setUsers(userList);
    } catch (err) {
      setError(err.message || 'Failed to load system administration details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to permanently delete this user account? All candidate history will be lost.')) {
      return;
    }
    
    setSubmittingId(userId);
    try {
      await api.delete(`/admin/users/${userId}`);
      // Refresh
      fetchAdminData();
    } catch (err) {
      alert(err.message || 'Failed to delete user.');
      setSubmittingId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-900">
        <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 animate-fade-in">
      
      {/* Header */}
      <div className="flex justify-between items-center bg-[#0b0f19]/30 p-6 border border-dark-700/50 rounded-2xl">
        <div>
          <h1 className="font-display font-bold text-3xl text-white">System Admin Control</h1>
          <p className="text-slate-500 mt-1 text-sm">Monitor system usage metrics, configure API parameters, review audit trails, and manage user accounts.</p>
        </div>
        <button 
          onClick={fetchAdminData} 
          className="p-3 bg-dark-800 hover:bg-dark-700 border border-dark-700 text-slate-300 rounded-xl transition-all"
          title="Refresh statistics"
        >
          <RefreshCw className="h-4.5 w-4.5" />
        </button>
      </div>

      {error && (
        <div className="bg-danger-50/10 border border-danger-500/30 text-danger-500 rounded-xl p-4">
          <p>{error}</p>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Active Users</p>
            <h3 className="font-display font-bold text-2xl text-white mt-1">{data.active_users}</h3>
            <p className="text-[10px] text-slate-400 mt-2">
              <span className="text-brand-500 font-semibold">{data.total_candidates}</span> Candidates &bull; <span className="text-brand-500 font-semibold">{data.total_recruiters}</span> Recruiters
            </p>
          </div>
          <div className="p-4 bg-brand-500/10 border border-brand-500/20 text-brand-500 rounded-xl">
            <Users className="h-6 w-6" />
          </div>
        </div>

        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Uploaded Resumes</p>
            <h3 className="font-display font-bold text-2xl text-white mt-1">{data.uploaded_resumes}</h3>
            <p className="text-[10px] text-slate-400 mt-2">Parsed securely to db</p>
          </div>
          <div className="p-4 bg-brand-500/10 border border-brand-500/20 text-brand-500 rounded-xl">
            <Briefcase className="h-6 w-6" />
          </div>
        </div>

        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">API Interactions</p>
            <h3 className="font-display font-bold text-2xl text-white mt-1">{data.api_usage_count}</h3>
            <p className="text-[10px] text-slate-400 mt-2">Monitored transactions</p>
          </div>
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <Cpu className="h-6 w-6" />
          </div>
        </div>

        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Estimated AI Cost</p>
            <h3 className="font-display font-bold text-2xl text-emerald-400 mt-1">${data.estimated_ai_cost}</h3>
            <p className="text-[10px] text-slate-400 mt-2">Gemini compute billing</p>
          </div>
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <Cpu className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Main admin panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left: User accounts manager */}
        <div className="lg:col-span-2 glass-card p-8 border border-dark-700/50">
          <h2 className="font-display font-bold text-xl text-white mb-6">User Account Registry</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-dark-700 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <th className="pb-4">Name</th>
                  <th className="pb-4">Email</th>
                  <th className="pb-4">Role</th>
                  <th className="pb-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-700/40">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-dark-800/10 transition-colors">
                    <td className="py-4 font-medium text-slate-200">{u.name}</td>
                    <td className="py-4 text-slate-400">{u.email}</td>
                    <td className="py-4">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${
                        u.role === 'admin' ? 'bg-red-500/10 border-red-500/20 text-red-500' :
                        u.role === 'recruiter' ? 'bg-brand-500/10 border-brand-500/20 text-brand-500' :
                        'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      {u.role !== 'admin' ? (
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          disabled={submittingId === u.id}
                          className="p-2 rounded text-danger-500 hover:bg-danger-500/10 border border-transparent hover:border-danger-500/20 transition-all"
                          title="Remove user"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-600 italic">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: AI configuration summary */}
        <div className="glass-card p-8 border border-dark-700/50 space-y-6">
          <h2 className="font-display font-bold text-xl text-white">AI Config Status</h2>
          <div className="space-y-4 text-xs">
            <div className="bg-dark-900/50 p-4 rounded-xl border border-dark-700/50 space-y-2">
              <p className="text-slate-400">Current LLM model:</p>
              <p className="font-mono text-brand-500 font-bold">gemini-1.5-flash</p>
            </div>
            <div className="bg-dark-900/50 p-4 rounded-xl border border-dark-700/50 space-y-2">
              <p className="text-slate-400">Current Embedding engine:</p>
              <p className="font-mono text-brand-500 font-bold">text-embedding-004</p>
            </div>
            <div className="bg-dark-900/50 p-4 rounded-xl border border-dark-700/50 space-y-2">
              <p className="text-slate-400">RAG Question Repository:</p>
              <p className="font-semibold text-slate-200">ChromaDB Local Collection</p>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div id="logs" className="glass-card p-8 border border-dark-700/50">
        <h2 className="font-display font-bold text-xl text-white mb-6 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-brand-500" />
          System Activity Trail (Audit Logs)
        </h2>

        {data.recent_audit_logs?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-dark-700 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <th className="pb-4">Timestamp</th>
                  <th className="pb-4">User</th>
                  <th className="pb-4">Logged Action</th>
                  <th className="pb-4">Action Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-700/40 text-xs font-mono">
                {data.recent_audit_logs.map((log) => (
                  <tr key={log.id} className="hover:bg-dark-800/10 transition-colors">
                    <td className="py-3 text-slate-400 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {log.timestamp}
                    </td>
                    <td className="py-3 font-semibold text-slate-300">{log.user_name}</td>
                    <td className="py-3">
                      <span className="text-brand-500 font-semibold">{log.action}</span>
                    </td>
                    <td className="py-3 text-slate-400 max-w-xs truncate">
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-500 text-center py-8 text-sm">No activity recorded yet.</p>
        )}
      </div>
    </div>
  );
}
