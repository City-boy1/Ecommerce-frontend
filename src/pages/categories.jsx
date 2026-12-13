import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getCategories } from "../services/shopService";
import { categoryImageFor } from "../utils/categoryImage";
import "../css/tokens.css";
import "../css/categoryBrowse.css";

function CategoryImage({ category, parentSlug, large = false }) {
  const [failed, setFailed] = useState(false);
  const src = categoryImageFor({ ...category, parentSlug }, large ? 640 : 360);
  return (
    <div className={`category-browse-image ${large ? "is-large" : ""}`}>
      {src && !failed ? (
        <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      ) : (
        <span aria-hidden="true">{category.name?.trim()?.charAt(0)?.toUpperCase() || "L"}</span>
      )}
    </div>
  );
}

export default function CategoryBrowse() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [expandedId, setExpandedId] = useState("");

  useEffect(() => {
    let cancelled = false;
    getCategories()
      .then((items) => {
        if (!cancelled) {
          setCategories(Array.isArray(items) ? items : []);
          setError(false);
        }
      })
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  const departments = useMemo(() => categories
    .filter((item) => !item.parent)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name)), [categories]);

  const childrenByParent = useMemo(() => {
    const grouped = new Map();
    categories.filter((item) => item.parent).forEach((item) => {
      const key = String(item.parent?._id || item.parent);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(item);
    });
    for (const list of grouped.values()) list.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name));
    return grouped;
  }, [categories]);

  const openDepartment = (department) => {
    const children = childrenByParent.get(String(department._id)) || [];
    if (children.length) {
      setExpandedId((current) => current === String(department._id) ? "" : String(department._id));
      return;
    }
    navigate(`/shop?category=${encodeURIComponent(department.slug || department._id)}`);
  };

  return (
    <main className="category-browse-page">
      <div className="category-browse-wrap">
        <nav className="category-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Categories</span></nav>
        <header className="category-browse-heading">
          <div>
            <span className="category-browse-eyebrow">DISCOVER LUMORA</span>
            <h1>Explore our categories<span>.</span></h1>
            <p>Find your next favourite from independent sellers across Ghana.</p>
          </div>
          <Link to="/shop" className="category-browse-all">Browse all products <span aria-hidden="true">↗</span></Link>
        </header>

        {loading && <div className="category-browse-grid" aria-label="Loading categories">{Array.from({ length: 6 }, (_, i) => <div className="category-browse-skeleton" key={i} />)}</div>}
        {!loading && error && <div className="category-browse-empty"><h2>Categories couldn't load</h2><p>Please check your connection and try again.</p><button type="button" onClick={() => window.location.reload()}>Try again</button></div>}
        {!loading && !error && departments.length === 0 && <div className="category-browse-empty"><h2>Categories are coming soon</h2><p>We're preparing collections for you.</p></div>}

        {!loading && !error && departments.length > 0 && (
          <section className="category-browse-grid" aria-label="All departments">
            {departments.map((department, index) => {
              const children = childrenByParent.get(String(department._id)) || [];
              const expanded = expandedId === String(department._id);
              return (
                <article className={`category-browse-card ${expanded ? "is-expanded" : ""}`} key={department._id}>
                  <button type="button" className="category-browse-card-main" onClick={() => openDepartment(department)} aria-expanded={children.length ? expanded : undefined}>
                    <CategoryImage category={department} large />
                    <span className="category-browse-card-copy">
                      <span className="category-browse-index">{String(index + 1).padStart(2, "0")} / DEPARTMENT</span>
                      <strong>{department.name}</strong>
                      <span className="category-browse-card-meta">{children.length ? `${children.length} collections` : "Explore products"}</span>
                    </span>
                    <span className="category-browse-chevron" aria-hidden="true">{children.length ? (expanded ? "−" : "+") : "↗"}</span>
                  </button>
                  {expanded && children.length > 0 && (
                    <div className="category-browse-children">
                      <div className="category-browse-children-heading"><span>Explore {department.name}</span><Link to={`/shop?category=${encodeURIComponent(department.slug || department._id)}`}>View all <span aria-hidden="true">↗</span></Link></div>
                      <div className="category-browse-child-grid">
                        {children.map((child) => (
                          <Link className="category-browse-child" key={child._id} to={`/shop?category=${encodeURIComponent(child.slug || child._id)}`}>
                            <CategoryImage category={child} parentSlug={department.slug} />
                            <span>{child.name}</span><span aria-hidden="true" className="category-browse-child-arrow">↗</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}
        <section className="category-browse-cta"><div><span className="category-browse-eyebrow">THE WHOLE MARKETPLACE</span><h2>Still deciding?</h2><p>Explore every product and discover something unexpected.</p></div><Link to="/shop">Explore the shop <span aria-hidden="true">↗</span></Link></section>
      </div>
    </main>
  );
}
