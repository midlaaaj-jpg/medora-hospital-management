import axiosInstance from './axios';

export async function fetchAdminDashboard() {
  const { data } = await axiosInstance.get('dashboard/admin/');
  return data;
}

export async function fetchDoctorDashboard() {
  const { data } = await axiosInstance.get('dashboard/doctor/');
  return data;
}

export async function fetchReceptionistDashboard() {
  const { data } = await axiosInstance.get('dashboard/receptionist/');
  return data;
}

export async function fetchPatientDashboard() {
  const { data } = await axiosInstance.get('dashboard/patient/');
  return data;
}
