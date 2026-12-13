import { axiosPublic } from "../api/axios";

// Normalises server answers to { products, total, pages }.
export async function getProducts(params = {}) {
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v != null && v !== false)
  );
  const { data } = await axiosPublic.get("/products", { params: clean });
  if (Array.isArray(data)) return { products: data, total: data.length, pages: 1 };
  return {
    products: data.products || [],
    total: data.total ?? (data.products || []).length,
    pages: data.pages ?? 1,
  };
}

export async function getBestSellingProducts() {
  const { data } = await axiosPublic.get("/products/best-selling");
  return Array.isArray(data) ? data : data.products || [];
}

export async function getCategories() {
  const { data } = await axiosPublic.get("/categories");
  const categories = Array.isArray(data) ? data : data.categories || [];
  const byId = new Map(categories.map((item) => [String(item._id), item]));
  return categories.map((item) => ({
    ...item,
    parentSlug: item.parent ? byId.get(String(item.parent))?.slug || "" : "",
  }));
}

export async function getProductDetail(id) {
  const { data } = await axiosPublic.get(`/products/${id}`);
  return {
    product: data.product || data,
    seller: data.seller || null,
    store: data.store || null,
    reviews: data.reviews || [],
    moreFromStore: data.moreFromStore || [],
    related: data.related || [],
  };
}