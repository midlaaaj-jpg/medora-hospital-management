import axiosInstance from './axios';

export async function listDepartments() {
  const { data } = await axiosInstance.get('departments/');
  return data;
}

export async function getDepartment(id) {
  const { data } = await axiosInstance.get(`departments/${id}/`);
  return data;
}

export async function createDepartment(payload) {
  const { data } = await axiosInstance.post('departments/', payload);
  return data;
}

export async function updateDepartment(id, payload) {
  const { data } = await axiosInstance.patch(`departments/${id}/`, payload);
  return data;
}

export async function deleteDepartment(id) {
  const { data } = await axiosInstance.delete(`departments/${id}/`);
  return data;
}
