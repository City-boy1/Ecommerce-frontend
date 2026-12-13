import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { axiosPrivate } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import "../../css/inventory.css";
import "../../css/categoryPayoutPolish.css";
import { categoryImageFor } from "../../utils/categoryImage";

const OPTION_PRESETS = {
  none: [],
  clothing: [
    { key: "size", label: "Size", options: ["XS", "S", "M", "L", "XL", "XXL", "One size"], required: true },
    { key: "color", label: "Colour", options: [], required: false },
  ],
  footwear: [
    { key: "size", label: "Shoe size", options: ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46"], required: true },
    { key: "color", label: "Colour", options: [], required: false },
  ],
  electronics: [
    { key: "storage", label: "Storage", options: ["32GB", "64GB", "128GB", "256GB", "512GB", "1TB"], required: true },
    { key: "color", label: "Colour", options: [], required: false },
  ],
  computers: [
    { key: "ram", label: "RAM", options: ["4GB", "8GB", "16GB", "32GB", "64GB"], required: true },
    { key: "storage", label: "Storage", options: ["128GB", "256GB", "512GB", "1TB", "2TB"], required: true },
  ],
  accessories: [{ key: "color", label: "Colour", options: [], required: false }],
};

const presetFromAttributes = (attributes = []) => {
  const keys = (attributes || []).map((item) => item.key).sort().join(",");
  if (!keys) return "none";
  if (keys.includes("ram") || keys.includes("processor")) return "computers";
  if (keys.includes("storage")) return "electronics";
  if (keys.includes("size") && attributes.some((item) => /shoe/i.test(item.label))) return "footwear";
  if (keys.includes("size")) return "clothing";
  if (keys.includes("color") || keys.includes("material")) return "accessories";
  return "custom";
};

const parseCustomOptions = (value) => value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
  const [rawLabel, rawValues = ""] = line.split(":");
  const label = rawLabel.trim().replace(/\?$/, "");
  const key = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  if (!key || !label) throw new Error("Each custom option needs a name before the colon.");
  return { key, label, options: rawValues.split(",").map((item) => item.trim()).filter(Boolean), required: !rawLabel.trim().endsWith("?") };
});

const attributesFor = (preset, custom) => {
  if (preset === "custom") return parseCustomOptions(custom);
  return OPTION_PRESETS[preset] || [];
};

const customTextFor = (attributes = []) => attributes.map((item) => `${item.required === false ? item.label + "?" : item.label}: ${(item.options || []).join(", ")}`).join("\n");

export default function Categories() {
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const [optionsPreset, setOptionsPreset] = useState("none");
  const [customOptions, setCustomOptions] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editParent, setEditParent] = useState("");
  const [editOptionsPreset, setEditOptionsPreset] = useState("none");
  const [editCustomOptions, setEditCustomOptions] = useState("");
  const [editImageFile, setEditImageFile] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [expandedIds, setExpandedIds] = useState([]);

  const roots = useMemo(() => categories.filter((item) => !item.parent), [categories]);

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
    try { parsed = attributesFor(optionsPreset, customOptions); }
    catch (error) { toastRef.current?.error?.(error.message); return; }
    setAdding(true);
    try {
      const payload = new FormData();
      payload.append("name", name.trim());
      payload.append("parent", parent);
      payload.append("variantAttributes", JSON.stringify(parsed));
      if (imageFile) payload.append("image", imageFile);
      await axiosPrivate.post("/admin/categories", payload);
      setName(""); setParent(""); setOptionsPreset("none"); setCustomOptions(""); setImageFile(null);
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
    const preset = presetFromAttributes(item.variantAttributes || []);\n    setEditOptionsPreset(preset);\n    setEditCustomOptions(preset === "custom" ? customTextFor(item.variantAttributes || []) : "");
    setEditImageFile(null);
  };

  const saveEdit = async (id) => {
    if (!editName.trim()) return;
    let parsed;
    try { parsed = attributesFor(editOptionsPreset, editCustomOptions); }
    catch (error) { toastRef.current?.error?.(error.message); return; }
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

  const renderImage = (item) => {
    const src = categoryImageFor(item, 180);
    return src
      ? <img src={src} alt="" loading="lazy" decoding="async" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
      : <span className="lm-category-image-placeholder">{item.name?.charAt(0) || "L"}</span>;
  };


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
            <div className="lm-category-tree-image">{renderImage(item)}</div>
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
              <label>Product options<select value={editOptionsPreset} onChange={(e) => setEditOptionsPreset(e.target.value)}><option value="none">No variants</option><option value="clothing">Clothing — size and colour</option><option value="footwear">Footwear — shoe size and colour</option><option value="electronics">Electronics — storage and colour</option><option value="computers">Computers — RAM and storage</option><option value="accessories">Accessories — colour</option><option value="custom">Custom options</option></select></label>{editOptionsPreset === "custom" && <label className="lm-category-custom-options">Custom options<textarea rows={4} value={editCustomOptions} onChange={(e) => setEditCustomOptions(e.target.value)} placeholder={"Storage: 64GB, 128GB, 256GB\nColour?: Black, Silver"} /><small>One option per line. Use a ? after the name to make it optional.</small></label>}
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
          <div className="inventory-field lm-category-create-fields">
            <label htmlFor="new-category-name">Category name</label>
            <input id="new-category-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Women's Clothing or Dresses" maxLength={40} required />
            <label htmlFor="new-category-parent">Parent department</label>
            <select id="new-category-parent" value={parent} onChange={(e) => setParent(e.target.value)}>
              <option value="">Top-level department</option>
              {roots.map((root) => <option key={root._id} value={root._id}>{root.name}</option>)}
            </select>
            <label htmlFor="new-category-options">Product options</label>
            <select id="new-category-options" value={optionsPreset} onChange={(e) => setOptionsPreset(e.target.value)}>
              <option value="none">No variants — one price and stock</option>
              <option value="clothing">Clothing — size and colour</option>
              <option value="footwear">Footwear — shoe size and colour</option>
              <option value="electronics">Electronics — storage and colour</option>
              <option value="computers">Computers — RAM and storage</option>
              <option value="accessories">Accessories — colour</option>
              <option value="custom">Custom options</option>
            </select>
            {optionsPreset === "custom" && <label className="lm-category-custom-options">Custom options<textarea rows={4} value={customOptions} onChange={(e) => setCustomOptions(e.target.value)} placeholder={"Storage: 64GB, 128GB, 256GB\nColour?: Black, Silver"} /><small>One option per line. Use a ? after the name to make it optional.</small></label>}
            <small className="inventory-help">Choose a ready-made setup or leave it as no variants. Phones use storage — never clothing sizes.</small>
            <label className="lm-category-upload">Upload category image (max 2 MB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => chooseImage(e.target.files?.[0], setImageFile)} /></label>
            {imageFile && <small>Selected: {imageFile.name} · {Math.ceil(imageFile.size / 1024)} KB</small>}
            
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
