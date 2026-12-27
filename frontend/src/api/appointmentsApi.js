import axiosInstance from './axios';

export async function listAppointments(params = {}) {
  const cleanParams = {};
  if (params.search && params.search.trim()) {
    cleanParams.search = params.search.trim();
  }
  if (params.date) {
    cleanParams.date = params.date;
  }
  if (params.status) {
    cleanParams.status = params.status;
  }
  if (params.doctor) {
    cleanParams.doctor = params.doctor;
  }
  const { data } = await axiosInstance.get('appointments/', {
    params: cleanParams,
  });
  return data;
}

export async function getAppointment(id) {
  const { data } = await axiosInstance.get(`appointments/${id}/`);
  return data;
}

export async function updateAppointmentStatus(id, status) {
  const { data } = await axiosInstance.patch(`appointments/${id}/status/`, {
    status,
  });
  return data;
}

export async function getAvailableSlots(doctorId, date) {
  const { data } = await axiosInstance.get(`appointments/slots/${doctorId}/`, {
    params: { date },
  });
  return data;
}

export async function bookAppointment(payload) {
  const { data } = await axiosInstance.post('appointments/book/', payload);
  return data;
}

export async function rescheduleAppointment(id, payload) {
  const { data } = await axiosInstance.patch(
    `appointments/${id}/reschedule/`,
    payload
  );
  return data;
}
