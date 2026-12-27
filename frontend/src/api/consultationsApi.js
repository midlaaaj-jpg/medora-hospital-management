import axiosInstance from './axios';

export async function listConsultations() {
  const { data } = await axiosInstance.get('consultations/');
  return data;
}

export async function getConsultation(id) {
  const { data } = await axiosInstance.get(`consultations/${id}/`);
  return data;
}

export async function createConsultation(payload) {
  const { data } = await axiosInstance.post('consultations/create/', payload);
  return data;
}

export async function updateConsultation(id, payload) {
  const { data } = await axiosInstance.patch(`consultations/${id}/`, payload);
  return data;
}
