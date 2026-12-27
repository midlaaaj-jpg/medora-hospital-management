import axiosInstance from './axios';
export async function getMyProfile() {
  const { data } = await axiosInstance.get('patients/me/');
  return data;
}

export async function updateMyProfile(payload) {
  const { data } = await axiosInstance.patch(
    'patients/me/',
    payload
  );
  return data;
}

export async function changeMyPassword(payload) {
  const { data } = await axiosInstance.post(
    'patients/change-password/',
    payload
  );
  return data;
}
export async function listPatients(params = {}) {
  const cleanParams = {};
  if (params.search && params.search.trim()) {
    cleanParams.search = params.search.trim();
  }
  if (params.gender) {
    cleanParams.gender = params.gender;
  }
  if (params.blood_group) {
    cleanParams.blood_group = params.blood_group;
  }
  if (params.is_active === 'true' || params.is_active === 'false') {
    cleanParams.is_active = params.is_active;
  }
  const { data } = await axiosInstance.get('patients/', { params: cleanParams });
  return data;
}

export async function getPatient(id) {
  const { data } = await axiosInstance.get(`patients/${id}/`);
  return data;
}

export async function updatePatient(id, payload) {
  const { data } = await axiosInstance.patch(`patients/${id}/`, payload);
  return data;
}

export async function deactivatePatient(id) {
  const { data } = await axiosInstance.delete(`patients/${id}/`);
  return data;
}

export async function getDoctorPatientDetail(patientProfileId) {
  const { data } = await axiosInstance.get(`patients/doctor/${patientProfileId}/`);
  return data;
}

export async function registerPatientByStaff(payload) {
  const { data } = await axiosInstance.post('patients/register/', payload);
  return data;
}
