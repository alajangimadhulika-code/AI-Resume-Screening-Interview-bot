import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';

// Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import CandidateDashboard from './pages/CandidateDashboard';
import RecruiterDashboard from './pages/RecruiterDashboard';
import AdminDashboard from './pages/AdminDashboard';
import ResumeUpload from './pages/ResumeUpload';
import JobDescriptionUpload from './pages/JobDescriptionUpload';
import CandidateRanking from './pages/CandidateRanking';
import MockInterview from './pages/MockInterview';
import ReportsPage from './pages/ReportsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-dark-900 text-slate-100 flex flex-col font-sans antialiased">
          <Navbar />
          <div className="flex-grow">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Candidate Protected Routes */}
              <Route
                path="/candidate-dashboard"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <CandidateDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/resume-upload"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <ResumeUpload />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mock-interview"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <MockInterview />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/interview-history"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <CandidateDashboard /> {/* Reuses history section */}
                  </ProtectedRoute>
                }
              />

              {/* Recruiter Protected Routes */}
              <Route
                path="/recruiter-dashboard"
                element={
                  <ProtectedRoute allowedRoles={['recruiter', 'admin']}>
                    <RecruiterDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/job-upload"
                element={
                  <ProtectedRoute allowedRoles={['recruiter', 'admin']}>
                    <JobDescriptionUpload />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate-ranking"
                element={
                  <ProtectedRoute allowedRoles={['recruiter', 'admin']}>
                    <CandidateRanking />
                  </ProtectedRoute>
                }
              />

              {/* Admin Protected Routes */}
              <Route
                path="/admin-dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* General Shared Protected Reports Route */}
              <Route
                path="/reports/:interviewId"
                element={
                  <ProtectedRoute allowedRoles={['candidate', 'recruiter', 'admin']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </div>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
