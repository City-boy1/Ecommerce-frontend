import { axiosPrivate } from "../api/axios";

const clean = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ""));
export async function getAdminUsers(params = {}) {
  const { data } = await axiosPrivate.get("/admin/users", { params: clean(params) });
  return data;
}
export async function getAdminUser(id) {
  const { data } = await axiosPrivate.get(`/admin/users/${id}`);
  return data;
}
