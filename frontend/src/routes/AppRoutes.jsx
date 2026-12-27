import { lazy, Suspense } from 'react';
import { FullPageLoader } from '../components/common/LoadingSpinner';

import { Navigate, Route, Routes } from 'react-router-dom';


// Route protection
import GuestRoute from './GuestRoute';
import ProtectedRoute from './ProtectedRoute';
import RoleRedirect from './RoleRedirect';

// Layout
import DashboardLayout from '../layouts/DashboardLayout';






// Role configuration
import { ROLES } from '../utils/roleConfig';

const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const DepartmentsPage = lazy(() => import('../pages/admin/DepartmentsPage'));
const DoctorsPage = lazy(() => import('../pages/admin/DoctorsPage'));
const PatientsPage = lazy(() => import('../pages/admin/PatientsPage'));
const ReceptionistsPage = lazy(() => import('../pages/admin/ReceptionistsPage'));
const DoctorDashboard = lazy(() => import('../pages/doctor/DoctorDashboard'));
const DoctorAppointmentsPage = lazy(() => import('../pages/doctor/DoctorAppointmentsPage'));
const DoctorPatientDetailsPage = lazy(() => import('../pages/doctor/DoctorPatientDetailsPage'));
const DoctorConsultationsPage = lazy(() => import('../pages/doctor/DoctorConsultationsPage'));
const DoctorPrescriptionsPage = lazy(() => import('../pages/doctor/DoctorPrescriptionsPage'));
const ReceptionistDashboard = lazy(() => import('../pages/receptionist/ReceptionistDashboard'));
const ReceptionistPatientRegistrationPage = lazy(() => import('../pages/receptionist/ReceptionistPatientRegistrationPage'));
const ReceptionistPatientsPage = lazy(() => import('../pages/receptionist/ReceptionistPatientsPage'));
const ReceptionistAppointmentsPage = lazy(() => import('../pages/receptionist/ReceptionistAppointmentsPage'));
const ReceptionistBillingPage = lazy(() => import('../pages/receptionist/ReceptionistBillingPage'));
const PatientDashboard = lazy(() => import('../pages/patient/PatientDashboard'));
const PatientDoctorsPage = lazy(() => import('../pages/patient/PatientDoctorsPage'));
const PatientBookingPage = lazy(() => import('../pages/patient/PatientBookingPage'));
const PatientAppointmentsPage = lazy(() => import('../pages/patient/PatientAppointmentsPage'));
const PatientMedicalRecordsPage = lazy(() => import('../pages/patient/PatientMedicalRecordsPage'));
const PatientBillsPage = lazy(() => import('../pages/patient/PatientBillsPage'));
const PatientProfilePage = lazy(() => import('../pages/patient/PatientProfilePage'));
const UnauthorizedPage = lazy(() => import('../pages/common/UnauthorizedPage'));
const NotFoundPage = lazy(() => import('../pages/common/NotFoundPage'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<FullPageLoader label="Loading page..." />}>
      <Routes>

        {/* Root redirect based on authenticated role */}

        <Route path="/" element={<RoleRedirect />} />


        {/* Public guest-only authentication routes */}

        <Route element={<GuestRoute />}>

          <Route
            path="/login"
            element={<LoginPage />}
          />

          <Route
            path="/register"
            element={<RegisterPage />}
          />

        </Route>


        {/* ================= ADMIN ROUTES ================= */}

        <Route
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]} />
          }
        >
          <Route path="/admin" element={<DashboardLayout />}>

            <Route
              index
              element={<Navigate to="/admin/dashboard" replace />}
            />

            <Route
              path="dashboard"
              element={<AdminDashboard />}
            />

            <Route
              path="doctors"
              element={<DoctorsPage />}
            />

            <Route
              path="patients"
              element={<PatientsPage />}
            />

            <Route
              path="receptionists"
              element={<ReceptionistsPage />}
            />

            <Route
              path="departments"
              element={<DepartmentsPage />}
            />
            <Route
              path="billing"
              element={<ReceptionistBillingPage />}
            />

          </Route>
        </Route>


        {/* ================= DOCTOR ROUTES ================= */}

        <Route
          element={
            <ProtectedRoute allowedRoles={[ROLES.DOCTOR]} />
          }
        >
          <Route path="/doctor" element={<DashboardLayout />}>

            <Route
              index
              element={<Navigate to="/doctor/dashboard" replace />}
            />

            <Route
              path="dashboard"
              element={<DoctorDashboard />}
            />

            <Route
              path="appointments"
              element={<DoctorAppointmentsPage />}
            />

            <Route
              path="patients"
              element={<DoctorPatientDetailsPage />}
            />

            <Route
              path="consultations"
              element={<DoctorConsultationsPage />}
            />

            <Route
              path="prescriptions"
              element={<DoctorPrescriptionsPage />}
            />

          </Route>
        </Route>


        {/* ============== RECEPTIONIST ROUTES ============== */}

        <Route
          element={
            <ProtectedRoute
              allowedRoles={[ROLES.RECEPTIONIST]}
            />
          }
        >
          <Route
            path="/receptionist"
            element={<DashboardLayout />}
          >

            <Route
              index
              element={
                <Navigate
                  to="/receptionist/dashboard"
                  replace
                />
              }
            />

            <Route
              path="dashboard"
              element={<ReceptionistDashboard />}
            />

            <Route
              path="patient-registration"
              element={<ReceptionistPatientRegistrationPage />}
            />

            <Route
              path="patients"
              element={<ReceptionistPatientsPage />}
            />

            <Route
              path="appointments"
              element={<ReceptionistAppointmentsPage />}
            />

            <Route
              path="billing"
              element={<ReceptionistBillingPage />}
            />

          </Route>
        </Route>


        {/* ================= PATIENT ROUTES ================= */}

        <Route
          element={
            <ProtectedRoute allowedRoles={[ROLES.PATIENT]} />
          }
        >
          <Route
            path="/patient"
            element={<DashboardLayout />}
          >

            <Route
              index
              element={
                <Navigate to="/patient/dashboard" replace />
              }
            />

            <Route
              path="dashboard"
              element={<PatientDashboard />}
            />

            <Route
              path="doctors"
              element={<PatientDoctorsPage />}
            />

            <Route
              path="book-appointment"
              element={<PatientBookingPage />}
            />

            <Route
              path="appointments"
              element={<PatientAppointmentsPage />}
            />

            <Route
              path="medical-records"
              element={<PatientMedicalRecordsPage />}
            />

            <Route
              path="bills"
              element={<PatientBillsPage />}
            />

            <Route
              path="profile"
              element={<PatientProfilePage />}
            />

          </Route>
        </Route>


        {/* ================= UTILITY ROUTES ================= */}

        <Route
          path="/unauthorized"
          element={<UnauthorizedPage />}
        />

        <Route
          path="*"
          element={<NotFoundPage />}
        />

      </Routes>
    </Suspense>
  );
}
