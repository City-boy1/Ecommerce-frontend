import { axiosPublic, axiosPrivate } from "../api/axios";

export async function resolveCart(lines) {
  const { data } = await axiosPublic.post("/cart/resolve", {
    lines: lines.map((l) => ({
      productId: l.productId,
      ...(l.variantId ? { variantId: l.variantId } : {}),
      color: l.color || "",
      size: l.size || "",
      quantity: l.quantity,
      ...(l.priceAtSelection != null ? { priceAtSelection: l.priceAtSelection } : {}),
    })),
  });
  return {
    groups: data.groups || data.stores || [],
    suggestions: data.suggestions || [],
    subtotal: data.subtotal ?? 0,
    deliveryFee: data.deliveryFee,
  };
}

export async function placeOrder(payload) {
  const { data } = await axiosPrivate.post("/orders", payload);
  const order = data.order || data;
  return {
    ...order,
    authorizationUrl: data.authorizationUrl || order.authorizationUrl || "",
    paymentStatus: data.paymentStatus || order.payment?.status || "",
    paymentInitializationStatus: data.paymentInitializationStatus || order.payment?.initializationStatus || "",
  };
}

export async function getOrder(id) {
  const { data } = await axiosPrivate.get(`/orders/${id}`);
  return data.order || data;
}

export async function initializePayment(orderId) {
  const { data } = await axiosPrivate.post(`/orders/${orderId}/payment/initialize`);
  return data;
}

export async function verifyOrderPayment(orderId, reference) {
  const { data } = await axiosPrivate.get(
    `/orders/${orderId}/payment/verify`,
    { params: { reference } }
  );
  return data;
}
