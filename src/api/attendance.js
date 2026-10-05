import api from "./axios";

export const getAttendance = async (params) => {
  return await api.get("/attendance", { params });
};

export const checkIn = async (data) => {
  return await api.post("/attendance/check-in", data);
};

export const checkOut = async (id) => {
  return await api.put(`/attendance/${id}/check-out`);
};

export const deleteAttendance = async (id) => {
  return await api.delete(`/attendance/${id}`);
};

export const updateAttendance = async (id, data) => {
  return await api.put(`/attendance/${id}`, data);
};
