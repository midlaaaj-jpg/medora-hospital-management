import axiosInstance from './axios';

const BASE = 'accounts/receptionists/';

export async function listReceptionists(params = {}) {
  const cleanParams = {};

  if (params.search?.trim()) {
    cleanParams.search = params.search.trim();
  }

  if (params.is_active === 'true' || params.is_active === 'false') {
    cleanParams.is_active = params.is_active;
  }

  const { data } = await axiosInstance.get(BASE, {
    params: cleanParams,
  });

  return data;
}

export async function getReceptionist(id) {
  const { data } = await axiosInstance.get(`${BASE}${id}/`);
  return data;
}

export async function createReceptionist(payload) {
  const { data } = await axiosInstance.post(BASE, payload);
  return data;
}

export async function updateReceptionist(id, payload) {
  const { data } = await axiosInstance.patch(
    `${BASE}${id}/`,
    payload
  );
  return data;
}

export async function deactivateReceptionist(id) {
  const { data } = await axiosInstance.delete(`${BASE}${id}/`);
  return data;
}

export async function updateReceptionistStatus(id, isActive) {
  const { data } = await axiosInstance.patch(
    `${BASE}${id}/status/`,
    { is_active: isActive }
  );

  return data;
}
