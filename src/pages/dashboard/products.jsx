import { useCallback, useEffect, useRef, useState } from "react";
import { axiosPrivate } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import { getImageUrl, formatPrice } from "../../utils/productHelpers";
import "../../css/inventory.css";

const TABS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

export default function Products() {
  const toast = useToast();
  const toastRef = useRef(toast);
  useEffect(() => { toastRef.current = toast; }, [toast]);

  const [status, setStatus] = useState("pending");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviewImage, setReviewImage] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get("/admin/products", { params: { status } });
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setProducts([]);
      toastRef.current?.error?.(err.response?.data?.message || "Could not load products.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const approve = async (id) => {
    setBusyId(id);
    try {
      await axiosPrivate.patch(`/admin/products/${id}/approve`);
      setProducts((list) => list.filter((p) => p._id !== id));
      toastRef.current?.success?.("Product approved and now live in the shop.");
      setSelectedProduct(null);
    } catch (err) {
      toastRef.current?.error?.(err.response?.data?.message || "Could not approve product.");
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (id) => {
    const reason = window.prompt("Why is this product being rejected? The seller will see this.");
    if (reason === null) return;
    if (!reason.trim()) {
      toastRef.current?.error?.("A reason is required.");
      return;
    }

    setBusyId(id);
    try {
      await axiosPrivate.patch(`/admin/products/${id}/reject`, { reason: reason.trim() });
      setProducts((list) => list.filter((p) => p._id !== id));
      toastRef.current?.success?.("Product rejected. The seller can see your reason.");
      setSelectedProduct(null);
    } catch (err) {
      toastRef.current?.error?.(err.response?.data?.message || "Could not reject product.");
    } finally {
      setBusyId(null);
    }
  };

  const selectedImages = selectedProduct?.images?.length ? selectedProduct.images : [selectedProduct?.imgUrl].filter(Boolean);

  return (
    <div className="seller-inventory">
      <header className="inventory-heading">
        <div>
          <p className="inventory-eyebrow">ADMIN WORKSPACE / CATALOG</p>
          <h1>Product approvals</h1>
          <p className="inventory-subtitle">Review seller submissions before they appear in the shop.</p>
        </div>
      </header>

      <section className="inventory-list-panel">
        <div className="inventory-list-header">
          <div>
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={tab.key === status ? "inventory-primary-btn" : "inventory-secondary-btn"}
                onClick={() => setStatus(tab.key)}
                style={{ marginRight: 8 }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="inventory-loading">Loading…</div>
        ) : products.length === 0 ? (
          <div className="inventory-empty">
            <h3>Nothing here</h3>
            <p>No {status} products right now.</p>
          </div>
        ) : (
          <div className="inventory-table-wrap">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Seller</th>
                  <th>Category</th>
                  <th>Variants</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const img = getImageUrl(p);
                  return (
                    <tr key={p._id}>
                      <td>
                        <div className="inventory-product-cell">
                          {img && <img src={img} alt="" className="inventory-product-thumb" />}
                          <div className="inventory-product-copy">
                            <strong><button type="button" className="inventory-product-open" onClick={() => { setSelectedProduct(p); setReviewImage(0); }}>{p.title}</button></strong>
                            <span>{p.description?.slice(0, 80)}</span>
                            {p.rejectionReason && <span>Reason: {p.rejectionReason}</span>}
                          </div>
                        </div>
                      </td>
                      <td><button type="button" className="inventory-product-open" onClick={() => { setSelectedProduct(p); setReviewImage(0); }}>{p.createdBy?.name || p.createdBy?.email || "Unknown"}</button></td>
                      <td>{p.category?.name || "Uncategorized"}</td>
                      <td>
                        {(p.variants || []).map((v, i) => (
                          <div key={i}>{v.color} / {v.size}: {formatPrice(v.price)} ({v.stock})</div>
                        ))}
                      </td>
                      <td>
                        {status !== "approved" && (
                          <button type="button" className="inventory-primary-btn" disabled={busyId === p._id} onClick={() => approve(p._id)}>
                            Approve
                          </button>
                        )}{" "}
                        {status !== "rejected" && (
                          <button type="button" className="inventory-secondary-btn" disabled={busyId === p._id} onClick={() => reject(p._id)}>
                            Reject
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {selectedProduct && (
        <div className="inventory-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedProduct(null); }}>
          <section className="inventory-modal inventory-review-modal" role="dialog" aria-modal="true" aria-labelledby="admin-product-review-title">
            <header className="inventory-modal-header">
              <div><p className="inventory-eyebrow">ADMIN WORKSPACE / PRODUCT REVIEW</p><h2 id="admin-product-review-title">{selectedProduct.title}</h2><p>Review the full listing, gallery, seller and every purchasable option before deciding.</p></div>
              <button type="button" className="inventory-icon-btn" onClick={() => setSelectedProduct(null)} aria-label="Close review"><span aria-hidden="true">×</span></button>
            </header>
            <div className="inventory-form">
              <div className="inventory-review-gallery">
                {selectedImages.length > 0 && <img className="inventory-review-main-image" src={getImageUrl(selectedImages[reviewImage])} alt={selectedProduct.title} />}
                <div className="inventory-review-thumbs">
                  {selectedImages.map((image, index) => <button type="button" key={image} aria-pressed={reviewImage === index} onClick={() => setReviewImage(index)}><img src={getImageUrl(image)} alt={`Product view ${index + 1}`} /></button>)}
                </div>
              </div>
              <section className="inventory-review-section"><h3>Product information</h3><p>{selectedProduct.description || "No description supplied."}</p><p><strong>Category:</strong> {selectedProduct.category?.name || "Uncategorized"}</p><p><strong>Seller:</strong> {selectedProduct.createdBy?.name || "Unknown"} · {selectedProduct.createdBy?.email || ""}</p><p><strong>Submitted:</strong> {selectedProduct.createdAt ? new Date(selectedProduct.createdAt).toLocaleString() : "Not available"}</p></section>
              <section className="inventory-review-section"><h3>Prices, variants and stock</h3>
                {(selectedProduct.variants || []).map((variant, index) => <div className="inventory-review-variant" key={variant._id || index}><div><strong>{variant.color || "Default"} / {variant.size || "One size"}</strong><span>{formatPrice(variant.price)} · {variant.stock} in stock</span></div>{variant.imageUrl && <img src={getImageUrl(variant.imageUrl)} alt={`${variant.color} ${variant.size}`} />}</div>)}
              </section>
              {selectedProduct.rejectionReason && <div className="inventory-error">Previous rejection: {selectedProduct.rejectionReason}</div>}
              <footer className="inventory-form-footer">
                <button type="button" className="inventory-secondary-btn" onClick={() => reject(selectedProduct._id)} disabled={busyId === selectedProduct._id}>Reject with reason</button>
                <button type="button" className="inventory-primary-btn" onClick={() => approve(selectedProduct._id)} disabled={busyId === selectedProduct._id}>{busyId === selectedProduct._id ? "Processing…" : "Approve product"}</button>
              </footer>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}