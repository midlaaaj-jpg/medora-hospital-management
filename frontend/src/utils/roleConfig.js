
import {
  LayoutDashboard,
  Building2,
  Stethoscope,
  Users,
  UserPlus,
  UserCheck,
  CalendarDays,
  CalendarPlus,
  ClipboardList,
  Pill,
  ReceiptText,
  FileHeart,
  UserCircle2,
} from 'lucide-react';

export const ROLES = {
  ADMIN: 'admin',
  DOCTOR: 'doctor',
  RECEPTIONIST: 'receptionist',
  PATIENT: 'patient',
};

export const ROLE_META = {
  admin: {
    label: 'Administrator',
    shortLabel: 'Admin',
    homePath: '/admin/dashboard',
  },
  doctor: {
    label: 'Doctor',
    shortLabel: 'Doctor',
    homePath: '/doctor/dashboard',
  },
  receptionist: {
    label: 'Receptionist',
    shortLabel: 'Receptionist',
    homePath: '/receptionist/dashboard',
  },
  patient: {
    label: 'Patient',
    shortLabel: 'Patient',
    homePath: '/patient/dashboard',
  },
};

export function getHomePathForRole(role) {
  return ROLE_META[role]?.homePath || '/login';
}

export function getRoleLabel(role) {
  return ROLE_META[role]?.label || 'User';
}

/**
 * Role-specific navigation menus matching both the required specification
 * and Django backend permissions.
 */
export const ROLE_NAV_ITEMS = {
  admin: [
    {
      label: 'Dashboard',
      to: '/admin/dashboard',
      icon: LayoutDashboard,
      end: true,
    },
    {
      label: 'Doctors',
      to: '/admin/doctors',
      icon: Stethoscope,
    },
    {
      label: 'Patients',
      to: '/admin/patients',
      icon: Users,
    },
    {
      label: 'Receptionists',
      to: '/admin/receptionists',
      icon: UserCheck,
    },
    {
      label: 'Departments',
      to: '/admin/departments',
      icon: Building2,
    },
    {
    label: 'Billing',
    to: '/admin/billing',
    icon: ReceiptText,
    },
  ],

  doctor: [
    {
      label: 'Dashboard',
      to: '/doctor/dashboard',
      icon: LayoutDashboard,
      end: true,
    },
    {
      label: 'Appointments',
      to: '/doctor/appointments',
      icon: CalendarDays,
    },
    {
      label: 'Patient Details',
      to: '/doctor/patients',
      icon: UserCheck,
    },
    {
      label: 'Consultations',
      to: '/doctor/consultations',
      icon: ClipboardList,
    },
    {
      label: 'Prescriptions',
      to: '/doctor/prescriptions',
      icon: Pill,
    },
  ],

  receptionist: [
    {
      label: 'Dashboard',
      to: '/receptionist/dashboard',
      icon: LayoutDashboard,
      end: true,
    },
    {
      label: 'Patient Registration',
      to: '/receptionist/patient-registration',
      icon: UserPlus,
    },
    {
      label: 'Patient List',
      to: '/receptionist/patients',
      icon: Users,
    },
    {
      label: 'Appointments',
      to: '/receptionist/appointments',
      icon: CalendarDays,
    },
    {
      label: 'Billing',
      to: '/receptionist/billing',
      icon: ReceiptText,
    },
  ],

  patient: [
    {
      label: 'Dashboard',
      to: '/patient/dashboard',
      icon: LayoutDashboard,
      end: true,
    },
    {
      label: 'Doctors',
      to: '/patient/doctors',
      icon: Stethoscope,
    },
    {
      label: 'Book Appointment',
      to: '/patient/book-appointment',
      icon: CalendarPlus,
    },
    {
      label: 'My Appointments',
      to: '/patient/appointments',
      icon: CalendarDays,
    },
    {
      label: 'Medical Records',
      to: '/patient/medical-records',
      icon: FileHeart,
    },
    {
      label: 'Bills',
      to: '/patient/bills',
      icon: ReceiptText,
    },
    {
      label: 'Profile',
      to: '/patient/profile',
      icon: UserCircle2,
    },
  ],
};
