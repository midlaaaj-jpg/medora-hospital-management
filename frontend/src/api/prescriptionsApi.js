import axiosInstance from './axios';

export async function listPrescriptions() {
  const { data } = await axiosInstance.get('prescriptions/');
  return data;
}

export async function getPrescription(id) {
  const { data } = await axiosInstance.get(`prescriptions/${id}/`);
  return data;
}

export async function createPrescription(payload) {
  const { data } = await axiosInstance.post('prescriptions/create/', payload);
  return data;
}

export async function updatePrescription(id, payload) {
  const { data } = await axiosInstance.patch(`prescriptions/${id}/`, payload);
  return data;
}
