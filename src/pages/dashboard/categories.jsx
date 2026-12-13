import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { axiosPrivate } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import "../../css/inventory.css";
import "../../css/categoryPayoutPolish.css";
import { categoryImageUrl } from "../../utils/categoryImage";

const DEFAULT_OPTIONS = JSON.stringify([
  { key: "size", label: "Size", options: ["S", "M", "L", "XL"], required: true },
  { key: "color", label: "Color", options: ["Black", "White", "Other"], required: false }
], null, 2);

export default function Categories() {
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const [attributes, setAttributes] = useState("[]");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editParent, setEditParent] = useState("");
  const [editAttributes, setEditAttributes] = useState("[]");
  const [editImageFile, setEditImageFile] = useState(null);
  const [editImagePreview, setEditImagePreview] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [expandedIds, setExpandedIds] = useState([]);

  const roots = useMemo(() => categories.filter((item) => !item.parent), [categories]);
  const parentName = useCallback((item) => categories.find((category) => String(category._id) === String(item.parent))?.name || "", [categories]);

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

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!imageFile) { setImagePreview(""); return undefined; }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    if (!editImageFile) { setEditImagePreview(""); return undefined; }
    const url = URL.createObjectURL(editImageFile);
    setEditImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [editImageFile]);

  const chooseImage = (file, setter) => {
    if (!file) { setter(null); return; }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toastRef.current?.error?.("Use a PNG, JPG or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toastRef.current?.error?.("Category images must be 2 MB or smaller. WebP is recommended.");
      return;
    }
    setter(file);
  };

  const add = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    let parsed;
    try { parsed = JSON.parse(attributes || "[]"); }
    catch { toastRef.current?.error?.("Product options must be valid JSON."); return; }
    setAdding(true);
    try {
      const payload = new FormData();
      payload.append("name", name.trim());
      payload.append("parent", parent);
      payload.append("variantAttributes", JSON.stringify(parsed));
      if (imageFile) payload.append("image", imageFile);
      await axiosPrivate.post("/admin/categories", payload);
      setName(""); setParent(""); setAttributes("[]"); setImageFile(null);
      toastRef.current?.success?.("Category created. Sellers can now choose it.");
      await load();
    } catch (err) {
      toastRef.current?.error?.(err.response?.data?.message || "Could not create category.");
    } finally { setAdding(false); }
  };

  const startEdit = (item) => {
    setEditingId(item._id);
    setEditName(item.name);
    setEditParent(item.parent ? String(item.parent) : "");
    setEditAttributes(JSON.stringify(item.variantAttributes || [], null, 2));
    setEditImageFile(null);
  };

  const saveEdit = async (id) => {
    if (!editName.trim()) return;
    let parsed;
    try { parsed = JSON.parse(editAttributes || "[]"); }
    catch { toastRef.current?.error?.("Product options must be valid JSON."); return; }
    setBusyId(id);
    try {
      const payload = new FormData();
      payload.append("name", editName.trim());
      payload.append("parent", editParent);
      payload.append("variantAttributes", JSON.stringify(parsed));
      if (editImageFile) payload.append("image", editImageFile);
      await axiosPrivate.put("/admin/categories/" + id, payload);
      setEditingId(null);
      toastRef.current?.success?.("Category and its options updated.");
      await load();
    } catch (err) {
      toastRef.current?.error?.(err.response?.data?.message || "Could not update category.");
    } finally { setBusyId(null); }
  };

  const remove = async (item) => {
    if (!window.confirm("Delete \"" + item.name + "\"? Categories with products or children cannot be deleted.")) return;
    setBusyId(item._id);
    try {
      await axiosPrivate.delete("/admin/categories/" + item._id);
      setCategories((list) => list.filter((entry) => entry._id !== item._id));
      toastRef.current?.success?.("Category deleted.");
    } catch (err) {
      toastRef.current?.error?.(err.response?.data?.message || "Could not delete category.");
    } finally { setBusyId(null); }
  };

  const renderImage = (url, alt) => url
    ? <img src={categoryImageUrl(url, 180)} alt={alt} loading="lazy" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
    : <span className="lm-category-image-placeholder">No image</span>;


  const renderOptions = (items) => items?.length
    ? items.map((item) => item.label + (item.required === false ? " (optional)" : "")).join(" · ")
    : "No variant attributes — sellers enter one price and stock.";

  const toggleExpanded = (id) => setExpandedIds((current) =>
    current.includes(String(id)) ? current.filter((value) => value !== String(id)) : [...current, String(id)]
  );
  const orderedChildren = (parentId) => categories
    .filter((item) => String(item.parent || "") === String(parentId))
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name));

  const renderCategoryNode = (item, depth = 0) => {
    const children = orderedChildren(item._id);
    const expanded = expandedIds.includes(String(item._id));
    return (
      <div className="lm-category-tree-node" key={item._id}>
        <article className={"lm-category-tree-row" + (depth ? " is-child" : "")} style={{ "--category-depth": depth }}>
          <div className="lm-category-tree-main">
            {children.length > 0 ? (
              <button type="button" className="lm-category-expand" aria-label={(expanded ? "Collapse " : "Expand ") + item.name} aria-expanded={expanded} onClick={() => toggleExpanded(item._id)}>{expanded ? "−" : "+"}</button>
            ) : <span className="lm-category-expand-spacer" />}
            <div className="lm-category-tree-image">{renderImage(item.imageUrl, item.name)}</div>
            <div className="lm-category-tree-copy">
              <strong>{item.name}</strong>
              <span>{depth ? "Subcategory" : "Department"} · {item.productCount || 0} products</span>
              <small>{renderOptions(item.variantAttributes)}</small>
            </div>
          </div>
          <div className="lm-category-tree-actions">
            {editingId === item._id ? (
              <>
                <button type="button" className="inventory-primary-btn" disabled={busyId === item._id} onClick={() => saveEdit(item._id)}>Save</button>
                <button type="button" className="inventory-secondary-btn" onClick={() => setEditingId(null)}>Cancel</button>
              </>
            ) : (
              <>
                <button type="button" className="inventory-secondary-btn" onClick={() => startEdit(item)}>Edit</button>
                <button type="button" className="inventory-secondary-btn" disabled={busyId === item._id} onClick={() => remove(item)}>Delete</button>
              </>
            )}
          </div>
        </article>
        {editingId === item._id && (
          <div className="lm-category-edit-panel">
            <div className="lm-category-edit-fields">
              <label>Category name<input value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={40} /></label>
              <label>Parent department<select value={editParent} onChange={(e) => setEditParent(e.target.value)}><option value="">Top-level department</option>{roots.filter((root) => String(root._id) !== String(item._id)).map((root) => <option key={root._id} value={root._id}>{root.name}</option>)}</select></label>
              <label className="lm-category-upload">Replace category image (max 2 MB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => chooseImage(e.target.files?.[0], setEditImageFile)} /></label>
              {editImageFile && <small>{editImageFile.name} · {Math.ceil(editImageFile.size / 1024)} KB</small>}
              <label>Variant attributes (JSON)<textarea rows={5} value={editAttributes} onChange={(e) => setEditAttributes(e.target.value)} spellCheck="false" /></label>
            </div>
          </div>
        )}
        {expanded && children.length > 0 && <div className="lm-category-tree-children">{children.map((child) => renderCategoryNode(child, depth + 1))}</div>}
      </div>
    );
  };

  return (
    <div className="seller-inventory">
      <header className="inventory-heading">
        <div>
          <p className="inventory-eyebrow">ADMIN WORKSPACE / CATALOG</p>
          <h1>Category management</h1>
          <p className="inventory-subtitle">Build a clear department and subcategory structure. Every category can have its own image and product options.</p>
        </div>
      </header>

      <section className="inventory-list-panel">
        <form className="inventory-list-header lm-category-create" onSubmit={add}>
          <div className="inventory-field" style={{ flex: 1, minWidth: 240 }}>
            <label htmlFor="new-category-name">Category name</label>
            <input id="new-category-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Women's Clothing or Dresses" maxLength={40} required />
            <label htmlFor="new-category-parent">Parent department</label>
            <select id="new-category-parent" value={parent} onChange={(e) => setParent(e.target.value)}>
              <option value="">Top-level department</option>
              {roots.map((root) => <option key={root._id} value={root._id}>{root.name}</option>)}
            </select>
            <label htmlFor="new-category-options">Variant attributes (JSON)</label>
            <textarea id="new-category-options" rows={5} value={attributes} onChange={(e) => setAttributes(e.target.value)} spellCheck="false" />
            <small className="inventory-help">Use [] for no variants. For clothing, define size and colour; for phones, define storage and colour. {DEFAULT_OPTIONS.length > 0 ? "Example structure is shown below." : ""}</small>
            <pre className="lm-category-example">{DEFAULT_OPTIONS}</pre>
            <label className="lm-category-upload">Upload category image (max 2 MB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => chooseImage(e.target.files?.[0], setImageFile)} /></label>
            {imageFile && <small>Selected: {imageFile.name} · {Math.ceil(imageFile.size / 1024)} KB</small>}
            {imageFile && imagePreview && <div className="lm-category-image-preview"><img src={imagePreview} alt="Selected category preview" /></div>}
          </div>
          <button type="submit" className="inventory-primary-btn" disabled={adding || !name.trim()}>{adding ? "Adding…" : "Add category"}</button>
        </form>

        {loading ? <div className="inventory-loading">Loading…</div> : categories.length === 0 ? (
          <div className="inventory-empty"><h3>No categories yet</h3><p>Add a department above, then add its subcategories.</p></div>
        ) : (
          <div className="lm-category-tree">
            <div className="lm-category-tree-summary"><strong>{roots.length} departments</strong><span>{categories.length - roots.length} subcategories</span><button type="button" className="inventory-secondary-btn" onClick={() => setExpandedIds(roots.map((root) => String(root._id)))}>Expand all</button><button type="button" className="inventory-secondary-btn" onClick={() => setExpandedIds([])}>Collapse all</button></div>
            {roots.slice().sort((a,b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name)).map((root) => renderCategoryNode(root))}
          </div>
        )}
      </section>
    </div>
  );
}
