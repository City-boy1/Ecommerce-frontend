import { axiosPrivate } from "../api/axios";

export async function getPayoutDestinationsForReview(params = {}) {
  const { data } = await axiosPrivate.get("/admin/payout-destinations", { params });
  return data;
}
export async function reviewPayoutDestination(id, { action, reason }) {
  const { data } = await axiosPrivate.patch(`/admin/payout-destinations/${id}/review`, { action, reason });
  return data;
}

export async function reconcilePayoutRecipient(id) {
  const { data } = await axiosPrivate.post(`/admin/payout-destinations/${id}/reconcile-recipient`);
  return data;
}
