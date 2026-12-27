import axiosInstance from './axios';

export async function listDoctors(params = {}) {
  const cleanParams = {};
  if (params.search && params.search.trim()) {
    cleanParams.search = params.search.trim();
  }
  if (params.department) {
    cleanParams.department = params.department;
  }
  if (params.is_available === 'true' || params.is_available === 'false') {
    cleanParams.is_available = params.is_available;
  }
  const { data } = await axiosInstance.get('doctors/', { params: cleanParams });
  return data;
}

export async function getDoctor(id) {
  const { data } = await axiosInstance.get(`doctors/${id}/`);
  return data;
}

export async function registerDoctor(payload) {
  const { data } = await axiosInstance.post('doctors/register/', payload);
  return data;
}

export async function updateDoctor(id, payload) {
  const { data } = await axiosInstance.patch(`doctors/${id}/`, payload);
  return data;
}

export async function deactivateDoctor(id) {
  const { data } = await axiosInstance.delete(`doctors/${id}/`);
  return data;
}

// Doctor Availability endpoints
export async function listDoctorAvailability(doctorId) {
  const params = doctorId ? { doctor: doctorId } : {};
  const { data } = await axiosInstance.get('doctors/availability/', { params });
  return data;
}

export async function getDoctorAvailability(id) {
  const { data } = await axiosInstance.get(`doctors/availability/${id}/`);
  return data;
}

export async function createDoctorAvailability(payload) {
  const { data } = await axiosInstance.post('doctors/availability/', payload);
  return data;
}

export async function updateDoctorAvailability(id, payload) {
  const { data } = await axiosInstance.patch(`doctors/availability/${id}/`, payload);
  return data;
}

export async function removeDoctorAvailability(id) {
  const { data } = await axiosInstance.delete(`doctors/availability/${id}/`);
  return data;
}
