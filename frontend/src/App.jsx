import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { SavedSchemesProvider } from './context/SavedSchemesContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import ArivuAssistant from './components/ArivuAssistant';
import ErrorBoundary from './components/ErrorBoundary';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Schemes from './pages/Schemes';
import SavedSchemes from './pages/SavedSchemes';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Applications from './pages/Applications';
import Verification from './pages/Verification';
import AiRecommender from './pages/AiRecommender';
import BlockchainAudit from './pages/BlockchainAudit';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <ThemeProvider>
          <SavedSchemesProvider>
            <Router>
              <div className="app-container">
                <Navbar />
                <main className="main-content">
                  <ErrorBoundary>
                    <Routes>

                    {/* Public Routes (Anyone can browse home, login, register, and explore available schemes) */}
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/schemes" element={<Schemes />} />
                    <Route path="/saved" element={<SavedSchemes />} />

                    {/* Protected Citizen Routes */}
                    <Route
                      path="/ai-recommender"
                      element={
                        <ProtectedRoute>
                          <AiRecommender />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/blockchain"
                      element={
                        <ProtectedRoute>
                          <BlockchainAudit />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <Dashboard />
                        </ProtectedRoute>
                      }
                    />
                  <Route
                    path="/verification"
                    element={
                      <ProtectedRoute>
                        <Navigate to="/profile?tab=verification" replace />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <Profile />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/applications"
                    element={
                      <ProtectedRoute>
                        <Applications />
                      </ProtectedRoute>
                    }
                  />

                  {/* Chief Administrator Management Portal */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute adminOnly>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin-dashboard"
                    element={
                      <ProtectedRoute adminOnly>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </ErrorBoundary>
            </main>

              <Footer />
              <ArivuAssistant />
            </div>
          </Router>
        </SavedSchemesProvider>
      </ThemeProvider>
    </LanguageProvider>
  </AuthProvider>
  );
}

export default App;
