import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppLayout } from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { SchemesPage } from './pages/SchemesPage';
import { SchemeDetailPage } from './pages/SchemeDetailPage';
import { EligibilityPage } from './pages/EligibilityPage';
import { ApplicationDoctorPage } from './pages/ApplicationDoctorPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { JourneyPage } from './pages/JourneyPage';
import { AssistantPage } from './pages/AssistantPage';
import { CameraAssistantPage } from './pages/CameraAssistantPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import { MemoryPage } from './pages/MemoryPage';
import { TrackerPage } from './pages/TrackerPage';
import { VaultPage } from './pages/VaultPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/schemes" element={<SchemesPage />} />
            <Route path="/schemes/:id" element={<SchemeDetailPage />} />
            <Route path="/eligibility" element={<EligibilityPage />} />
            <Route path="/doctor" element={<ApplicationDoctorPage />} />
            <Route path="/simulator" element={<SimulatorPage />} />
            <Route path="/journey" element={<JourneyPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/camera" element={<CameraAssistantPage />} />
            <Route path="/voice" element={<VoiceAssistantPage />} />
            <Route path="/memory" element={<MemoryPage />} />
            <Route path="/tracker" element={<TrackerPage />} />
            <Route path="/vault" element={<VaultPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
