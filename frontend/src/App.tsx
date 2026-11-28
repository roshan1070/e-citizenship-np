import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./services/AuthContext";
import { ProtectedRoute } from "./routes/ProtectedRoute";

import { PublicLayout } from "./layouts/PublicLayout";
import { CitizenLayout } from "./layouts/CitizenLayout";
import { AdminLayout } from "./layouts/AdminLayout";

import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";

import { CitizenDashboard } from "./pages/citizen/Dashboard";
import { NewApplication } from "./pages/citizen/NewApplication";
import { PersonalInformation } from "./pages/citizen/PersonalInformation";
import { EditApplication } from "./pages/citizen/EditApplication";
import { DocumentUpload } from "./pages/citizen/DocumentUpload";
import { ApplicationReview } from "./pages/citizen/ApplicationReview";
import { ApplicationSubmitted } from "./pages/citizen/ApplicationSubmitted";
import { ApplicationStatus } from "./pages/citizen/ApplicationStatus";
import { ApplicationDetails } from "./pages/citizen/ApplicationDetails";
import { CitizenProfile } from "./pages/citizen/Profile";

import { WardDashboard } from "./pages/admin/ward/Dashboard";
import { WardApplications } from "./pages/admin/ward/Applications";
import { WardApplicationDetails } from "./pages/admin/ward/ApplicationDetails";
import { WardProfile } from "./pages/admin/ward/Profile";

import { DaoDashboard } from "./pages/admin/dao/Dashboard";
import { DaoApplications } from "./pages/admin/dao/Applications";
import { DaoApplicationDetails } from "./pages/admin/dao/ApplicationDetails";
import { DaoProfile } from "./pages/admin/dao/Profile";

import { SeniorDashboard } from "./pages/admin/senior/Dashboard";
import { SeniorApplications } from "./pages/admin/senior/Applications";
import { SeniorApplicationDetails } from "./pages/admin/senior/ApplicationDetails";
import { SeniorCitizenshipRecords } from "./pages/admin/senior/CitizenshipRecords";
import { SeniorProfile } from "./pages/admin/senior/Profile";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          {/* Citizen */}
          <Route element={<ProtectedRoute allow={["CITIZEN"]} />}>
            <Route element={<CitizenLayout />}>
              <Route path="/citizen/dashboard" element={<CitizenDashboard />} />
              <Route path="/citizen/applications/new" element={<NewApplication />} />
              <Route
                path="/citizen/applications/new/personal-information"
                element={<PersonalInformation />}
              />
              <Route path="/citizen/applications/:id/edit" element={<EditApplication />} />
              <Route path="/citizen/applications/:id/documents" element={<DocumentUpload />} />
              <Route path="/citizen/applications/:id/review" element={<ApplicationReview />} />
              <Route
                path="/citizen/applications/:id/submitted"
                element={<ApplicationSubmitted />}
              />
              <Route path="/citizen/applications/:id/status" element={<ApplicationStatus />} />
              <Route path="/citizen/applications/:id/details" element={<ApplicationDetails />} />
              <Route path="/citizen/profile" element={<CitizenProfile />} />
            </Route>
          </Route>

          {/* Ward Officer */}
          <Route element={<ProtectedRoute allow={["WARD_OFFICER"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/ward/dashboard" element={<WardDashboard />} />
              <Route path="/ward/applications" element={<WardApplications />} />
              <Route path="/ward/applications/:id" element={<WardApplicationDetails />} />
              <Route path="/ward/profile" element={<WardProfile />} />
            </Route>
          </Route>

          {/* DAO Officer */}
          <Route element={<ProtectedRoute allow={["DAO_OFFICER"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/dao/dashboard" element={<DaoDashboard />} />
              <Route path="/dao/applications" element={<DaoApplications />} />
              <Route path="/dao/applications/:id" element={<DaoApplicationDetails />} />
              <Route path="/dao/profile" element={<DaoProfile />} />
            </Route>
          </Route>

          {/* Senior Officer */}
          <Route element={<ProtectedRoute allow={["SENIOR_OFFICER"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/senior/dashboard" element={<SeniorDashboard />} />
              <Route path="/senior/applications" element={<SeniorApplications />} />
              <Route path="/senior/applications/:id" element={<SeniorApplicationDetails />} />
              <Route path="/senior/citizenship-records" element={<SeniorCitizenshipRecords />} />
              <Route path="/senior/profile" element={<SeniorProfile />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
