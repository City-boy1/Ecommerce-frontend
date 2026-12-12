import { useCallback, useEffect, useRef, useState } from "react";
import { axiosPrivate } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import "../../css/inventory.css";
import "../../css/categoryPayoutPolish.css";
import { categoryImageUrl } from "../../utils/categoryImage";

export default function Categories() {
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editImageFile, setEditImageFile] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get("/admin/categories");
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setCategories([]);
      toastRef.current?.error?.(err.response?.data?.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;

    setAdding(true);
    try {
      const payload = new FormData();
      payload.append("name", name.trim());
      if (imageFile) payload.append("image", imageFile);
      await axiosPrivate.post("/admin/categories", payload);
      setName("");
      setImageFile(null);
      toastRef.current?.success?.("Category created. Sellers can now choose it.");
      await load();
    } catch (err) {
      toastRef.current?.error?.(err.response?.data?.message || "Could not create category.");
    } finally {
      setAdding(false);
    }
  };

  const saveEdit = async (id) => {
    if (!editName.trim()) return;

    setBusyId(id);
    try {
      const payload = new FormData();
      payload.append("name", editName.trim());
      if (editImageFile) payload.append("image", editImageFile);
      await axiosPrivate.put(`/admin/categories/${id}`, payload);
      setEditingId(null);
      toastRef.current?.success?.("Category updated.");
      await load();
    } catch (err) {
      toastRef.current?.error?.(err.response?.data?.message || "Could not update category.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (category) => {
    if (!window.confirm(`Delete "${category.name}"?`)) return;

    setBusyId(category._id);
    try {
      await axiosPrivate.delete(`/admin/categories/${category._id}`);
      setCategories((list) => list.filter((c) => c._id !== category._id));
      toastRef.current?.success?.("Category deleted.");
    } catch (err) {
      toastRef.current?.error?.(err.response?.data?.message || "Could not delete category.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="seller-inventory">
      <header className="inventory-heading">
        <div>
          <p className="inventory-eyebrow">ADMIN WORKSPACE / CATALOG</p>
          <h1>Categories</h1>
          <p className="inventory-subtitle">Sellers pick from these when they add a product.</p>
        </div>
      </header>

      <section className="inventory-list-panel">
        <form className="inventory-list-header" onSubmit={add}>
          <div className="inventory-field" style={{ flex: 1 }}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New category, e.g. Kente & Fabrics"
              maxLength={40}
              aria-label="New category name"
            />
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Category image URL (Unsplash or any public image URL)"
              maxLength={2000}
              aria-label="Category image URL"
            />
            <label className="lm-category-upload">Upload category image from your device<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] || null)} /></label>
            {imageFile && <><small>Selected: {imageFile.name}</small><div className="lm-category-image-preview"><img src={URL.createObjectURL(imageFile)} alt="Selected category preview" /></div></>}
            {imageFile && <div className="lm-category-image-preview"><img src={URL.createObjectURL(imageFile)} alt="Selected category preview" /></div>}
          </div>
          <button type="submit" className="inventory-primary-btn" disabled={adding || !name.trim()}>
            {adding ? "Adding…" : "Add category"}
          </button>
        </form>

        {loading ? (
          <div className="inventory-loading">Loading…</div>
        ) : categories.length === 0 ? (
          <div className="inventory-empty">
            <h3>No categories yet</h3>
            <p>Add one above. Sellers can't publish products until a category exists.</p>
          </div>
        ) : (
          <div className="inventory-table-wrap">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Products</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c._id}>
                    <td>
                      {editingId === c._id ? (
                        <div className="lm-category-edit-fields">
                          <input value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={40} aria-label="Category name" autoFocus />
                          <label className="lm-category-upload">Replace category image from your device<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setEditImageFile(e.target.files?.[0] || null)} /></label>{editImageFile && <div className="lm-category-image-preview"><img src={URL.createObjectURL(editImageFile)} alt="Replacement category preview" /></div>}
                        </div>
                      ) : (
                        <div className="lm-category-name-cell">{c.imageUrl && <img src={categoryImageUrl(c.imageUrl, 180)} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />}<strong>{c.name}</strong></div>
                      )}
                    </td>
                    <td>{c.productCount}</td>
                    <td>
                      {editingId === c._id ? (
                        <>
                          <button type="button" className="inventory-primary-btn" disabled={busyId === c._id} onClick={() => saveEdit(c._id)}>
                            Save
                          </button>{" "}
                          <button type="button" className="inventory-secondary-btn" onClick={() => setEditingId(null)}>
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="inventory-secondary-btn"
                            onClick={() => {
                              setEditingId(c._id);
                              setEditName(c.name);
                              setEditImageFile(null);
                            }}
                          >
                            Rename
                          </button>{" "}
                          <button type="button" className="inventory-secondary-btn" disabled={busyId === c._id} onClick={() => remove(c)}>
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}