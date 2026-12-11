import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { I18nProvider } from "./i18n/I18nContext";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { HomePage } from "./pages/HomePage";
import { AboutPage } from "./pages/AboutPage";
import { TypesOfViolencePage } from "./pages/TypesOfViolencePage";
import { WarningSignsPage } from "./pages/WarningSignsPage";
import { GetHelpPage } from "./pages/GetHelpPage";
import { EmergencyAssistancePage } from "./pages/EmergencyAssistancePage";
import { RequestSupportPage } from "./pages/RequestSupportPage";
import { FindProfessionalPage } from "./pages/FindProfessionalPage";
import { CounsellingPage } from "./pages/CounsellingPage";
import { LegalAssistancePage } from "./pages/LegalAssistancePage";
import { MedicalAssistancePage } from "./pages/MedicalAssistancePage";
import { ShelterDirectoryPage } from "./pages/ShelterDirectoryPage";
import { DigitalSafetyPage } from "./pages/DigitalSafetyPage";
import { SafetyPlanningPage } from "./pages/SafetyPlanningPage";
import { HelplineDirectoryPage } from "./pages/HelplineDirectoryPage";
import { ProfessionalRegisterPage } from "./pages/ProfessionalRegisterPage";
import { AuthPage } from "./pages/AuthPage";
import { VictimDashboardPage } from "./pages/VictimDashboardPage";
import { ProfessionalDashboardPage } from "./pages/ProfessionalDashboardPage";
import { CoordinatorDashboardPage } from "./pages/CoordinatorDashboardPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";
import { FaqPage } from "./pages/FaqPage";
import { ContactFeedbackPage } from "./pages/ContactFeedbackPage";

export const App: React.FC = () => (
  <I18nProvider>
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Layout>
          <Routes>
            {/* All 24 Required Pages */}
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/types-of-violence" element={<TypesOfViolencePage />} />
            <Route path="/warning-signs" element={<WarningSignsPage />} />
            <Route path="/get-help" element={<GetHelpPage />} />
            <Route path="/emergency" element={<EmergencyAssistancePage />} />
            <Route path="/request-support" element={<RequestSupportPage />} />
            <Route path="/professionals" element={<FindProfessionalPage />} />
            <Route path="/counselling" element={<CounsellingPage />} />
            <Route path="/legal-assistance" element={<LegalAssistancePage />} />
            <Route path="/medical-assistance" element={<MedicalAssistancePage />} />
            <Route path="/shelters" element={<ShelterDirectoryPage />} />
            <Route path="/digital-safety" element={<DigitalSafetyPage />} />
            <Route path="/safety-planning" element={<SafetyPlanningPage />} />
            <Route path="/helplines" element={<HelplineDirectoryPage />} />
            <Route path="/register-professional" element={<ProfessionalRegisterPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="/dashboard/user"
              element={
                <ProtectedRoute allowedRoles={["victim", "admin"]}>
                  <VictimDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/professional"
              element={
                <ProtectedRoute allowedRoles={["professional"]}>
                  <ProfessionalDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/coordinator"
              element={
                <ProtectedRoute allowedRoles={["coordinator", "admin"]}>
                  <CoordinatorDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin"
              element={
                <ProtectedRoute allowedRoles={["admin", "emergency_admin"]}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/contact" element={<ContactFeedbackPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  </I18nProvider>
);

export default App;
