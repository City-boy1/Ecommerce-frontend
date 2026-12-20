import { axiosPrivate } from "../api/axios";

// Drop empty params so the server never sees "status=" or "search=".
const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));

/* ---------- Sellers (Part 3 §6.3) ---------- */

export async function getSellers(params) {
  const { data } = await axiosPrivate.get("/admin/sellers", { params: clean(params) });
  return data; // { sellers, total, pages }
}

export async function suspendSeller(storeId, reason) {
  const { data } = await axiosPrivate.patch(`/admin/sellers/${storeId}/suspend`, { reason });
  return data;
}

export async function reinstateSeller(storeId) {
  const { data } = await axiosPrivate.patch(`/admin/sellers/${storeId}/reinstate`);
  return data;
}

// New in Part 4: the open sub-orders of one seller, so an admin can cancel them one by one.
export async function getSellerOpenOrders(storeId) {
  const { data } = await axiosPrivate.get(`/admin/sellers/${storeId}/orders`, { params: { status: "open" } });
  return data; // { orders: [...] }
}

// Part 3 §6.2: admin cancels one sub-order. Reason is required.
export async function cancelSubOrder(subOrderId, reason) {
  const { data } = await axiosPrivate.patch(`/admin/sub-orders/${subOrderId}/cancel`, { reason });
  return data;
}

/* ---------- Disputes (Part 3 §6.4) ---------- */

export async function getDisputes(params) {
  const { data } = await axiosPrivate.get("/admin/disputes", { params: clean(params) });
  return data; // { disputes, total, pages }
}

export async function resolveDispute(id, { status, adminNote, refundAmount = 0, splitMode = "amount", buyerSharePercent = null, returnRequired = false, returnDirection = "none", returnNote = "" }) {
  const { data } = await axiosPrivate.patch(`/admin/disputes/${id}`, { status, adminNote, refundAmount, splitMode, buyerSharePercent, returnRequired, returnDirection, returnNote });
  return data;
}

/* ---------- Audit log ---------- */

export async function getSystemHealth() {
  const { data } = await axiosPrivate.get("/admin/health");
  return data;
}

export async function getIncidents(params) {
  const { data } = await axiosPrivate.get("/admin/incidents", { params: clean(params) });
  return data;
}

export async function updateIncident(id, { status, note = "" }) {
  const { data } = await axiosPrivate.patch(`/admin/incidents/${id}/status`, { status, note });
  return data;
}

export async function sendTestIncidentEmail() {
  const { data } = await axiosPrivate.post("/admin/incidents/test-email");
  return data;
}

export async function getAuditLog(params) {
  const { data } = await axiosPrivate.get("/admin/audit", { params: clean(params) });
  return data; // { entries, total, pages }
}

/* ---------- Account deletion requests ---------- */

export async function getDeletionRequests(params) {
  const { data } = await axiosPrivate.get("/admin/deletion-requests", { params: clean(params) });
  return data; // { requests, total, pages }
}

export async function resolveDeletionRequest(id, { action, adminNote }) {
  const { data } = await axiosPrivate.patch(`/admin/deletion-requests/${id}`, { action, adminNote });
  return data;
}

/* Read-only payment and seller-balance oversight. */
export async function getPaymentOversight(params) {
  const { data } = await axiosPrivate.get("/admin/payments", { params: clean(params) });
  return data;
}

export async function getPaymentDetail(id) {
  const { data } = await axiosPrivate.get(`/admin/payments/${id}`);
  return data;
}

export async function reconcileBuyerPayment(id) {
  const { data } = await axiosPrivate.post(`/admin/payments/${id}/reconcile`);
  return data;
}

/* Seller-by-seller payout settlement. "Paid" is only recorded after an external transfer. */
export async function getSellerPayouts(params) {
  const { data } = await axiosPrivate.get("/admin/payouts", { params: clean(params) });
  return data;
}
export async function initiateSellerPayout(id) {
  const { data } = await axiosPrivate.post(`/admin/sub-orders/${id}/payout/initiate`);
  return data;
}

export async function finalizeSellerPayout(id, otp) {
  const { data } = await axiosPrivate.post(`/admin/sub-orders/${id}/payout/finalize`, { otp });
  return data;
}

export async function retrySellerPayout(id) {
  const { data } = await axiosPrivate.post(`/admin/sub-orders/${id}/payout/retry`);
  return data;
}

export async function reconcileSellerPayout(id) {
  const { data } = await axiosPrivate.post(`/admin/sub-orders/${id}/payout/reconcile`);
  return data;
}
export async function recordSellerPayoutPaid(id, { transferReference, note = "" }) {
  const { data } = await axiosPrivate.patch(`/admin/sub-orders/${id}/payout/paid`, { transferReference, note });
  return data;
}

export async function initiateOrderRefund(orderId, { subOrderId, amount, reason, adminNote = "" }) {
  const { data } = await axiosPrivate.post(`/admin/orders/${orderId}/refunds`, { subOrderId, amount, reason, adminNote });
  return data;
}

export async function getRefundBanks() {
  const { data } = await axiosPrivate.get("/admin/refund-banks");
  return data;
}

export async function reconcileOrderRefund(orderId, refundReference) {
  const { data } = await axiosPrivate.post(`/admin/orders/${orderId}/refunds/${encodeURIComponent(refundReference)}/reconcile`);
  return data;
}

export async function retryOrderRefund(orderId, refundReference, { accountNumber, bankId }) {
  const { data } = await axiosPrivate.post(`/admin/orders/${orderId}/refunds/${encodeURIComponent(refundReference)}/retry`, { accountNumber, bankId });
  return data;
}


export async function getPayoutReadiness() {
  const { data } = await axiosPrivate.get("/admin/payouts/readiness");
  return data;
}

export async function resolveDisputeSplit(id, payload) {
  const { data } = await axiosPrivate.post(`/admin/disputes/${id}/split`, payload);
  return data;
}

export async function recordManualRefundPaid(orderId, refundReference, payload) {
  const { data } = await axiosPrivate.patch(`/admin/orders/${orderId}/refunds/manual-paid`, { refundReference, ...payload });
  return data;
}
