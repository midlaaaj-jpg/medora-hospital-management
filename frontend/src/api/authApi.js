import axiosInstance from './axios';

export async function loginRequest({ username, password }) {
  const { data } = await axiosInstance.post('accounts/login/', {
    username,
    password,
  });
  return data;
}

export async function registerPatientRequest(payload) {
  const { data } = await axiosInstance.post('accounts/register/', payload);
  return data;
}

export async function fetchMeRequest() {
  const { data } = await axiosInstance.get('accounts/me/');
  return data;
}

export async function logoutRequest() {
  const { data } = await axiosInstance.post('accounts/logout/');
  return data;
}
