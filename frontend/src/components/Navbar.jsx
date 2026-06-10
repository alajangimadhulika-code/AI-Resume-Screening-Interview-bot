import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Menu, X, Bot, LogOut, LayoutDashboard, Upload, FileText, BarChart3, ShieldAlert, Award } from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  const candidateLinks = [
    { name: 'Dashboard', path: '/candidate-dashboard', icon: LayoutDashboard },
    { name: 'Upload Resume', path: '/resume-upload', icon: Upload },
    { name: 'Interview Agent', path: '/mock-interview', icon: Bot },
    { name: 'History', path: '/interview-history', icon: FileText },
  ];

  const recruiterLinks = [
    { name: 'Dashboard', path: '/recruiter-dashboard', icon: LayoutDashboard },
    { name: 'Create Opening', path: '/job-upload', icon: Upload },
    { name: 'Rank Candidates', path: '/candidate-ranking', icon: Award },
  ];

  const adminLinks = [
    { name: 'Dashboard', path: '/admin-dashboard', icon: LayoutDashboard },
    { name: 'System Logs', path: '/admin-dashboard#logs', icon: ShieldAlert },
  ];

  const getLinks = () => {
    if (!user) return [];
    if (user.role === 'admin') return adminLinks;
    if (user.role === 'recruiter') return recruiterLinks;
    return candidateLinks;
  };

  const links = getLinks();

  return (
    <nav className="sticky top-0 z-50 bg-[#0b0f19]/75 backdrop-blur-md border-b border-dark-700/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2">
              <Bot className="h-8 w-8 text-brand-500 animate-pulse-glow rounded-lg" />
              <span className="font-display font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                Talent<span className="text-brand-500">AI</span>
              </span>
            </Link>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-1">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive(link.path)
                      ? 'bg-brand-500/10 text-brand-500 border border-brand-500/20'
                      : 'text-slate-400 hover:bg-dark-800 hover:text-slate-200'
                  }`}
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  {link.name}
                </Link>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-200">{user.name}</p>
                  <p className="text-xs text-slate-500 capitalize">{user.role}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-500 border border-transparent hover:border-red-500/20 transition-all duration-200"
                  title="Logout"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="btn-secondary px-4 py-2 text-sm">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary px-4 py-2 text-sm">
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg text-slate-400 hover:bg-dark-800 focus:outline-none"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden border-b border-dark-700 bg-dark-900 px-2 pt-2 pb-4 space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium ${
                  isActive(link.path)
                    ? 'bg-brand-500/10 text-brand-500'
                    : 'text-slate-400 hover:bg-dark-800 hover:text-slate-200'
                }`}
              >
                {Icon && <Icon className="h-5 w-5" />}
                {link.name}
              </Link>
            );
          })}

          <div className="border-t border-dark-700 mt-4 pt-4 px-4 flex flex-col gap-3">
            {user ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-base font-medium text-slate-200">{user.name}</p>
                  <p className="text-xs text-slate-500 capitalize">{user.role}</p>
                </div>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    handleLogout();
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-red-500 hover:bg-red-500/10 text-sm font-medium"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="btn-secondary py-3 text-center text-sm"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setIsOpen(false)}
                  className="btn-primary py-3 text-center text-sm"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
