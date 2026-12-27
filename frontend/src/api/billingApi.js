import axiosInstance from './axios';

export async function listBills(params = {}) {
  const cleanParams = {};
  if (params.payment_status === 'pending' || params.payment_status === 'paid') {
    cleanParams.payment_status = params.payment_status;
  }
  const { data } = await axiosInstance.get('billing/', { params: cleanParams });
  return data;
}

export async function getBill(id) {
  const { data } = await axiosInstance.get(`billing/${id}/`);
  return data;
}

export async function createBill(payload) {
  const { data } = await axiosInstance.post('billing/create/', payload);
  return data;
}

export async function updateBill(id, payload) {
  const { data } = await axiosInstance.patch(`billing/${id}/`, payload);
  return data;
}

export async function payBill(id) {
  const { data } = await axiosInstance.patch(`billing/${id}/pay/`);
  return data;
}

export async function getBillReceipt(id) {
  const { data } = await axiosInstance.get(`billing/${id}/receipt/`);
  return data;
}
