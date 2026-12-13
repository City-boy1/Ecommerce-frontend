import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getProducts, getCategories } from "../services/shopService";
import ProductCard from "../components/shop/ProductCard";
import { categoryImageFor } from "../utils/categoryImage";
import "../css/tokens.css";
import "../css/shop.css";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const key = params.toString();
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ products: [], total: 0, pages: 1 });
  const [status, setStatus] = useState("loading");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const page = Number(params.get("page")) || 1;
  const selectedValue = params.get("category") || "";
  const selectedCategory = categories.find((item) => item.slug === selectedValue || String(item._id) === selectedValue);
  const roots = categories.filter((item) => !item.parent);
  const categoryAttributes = selectedCategory?.variantAttributes || [];

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === "" || v == null || v === false) next.delete(k);
      else next.set(k, v === true ? "1" : String(v));
    });
    if (!("page" in patch)) next.delete("page");
    setParams(next);
  };

  const selectCategory = (value) => {
    const next = new URLSearchParams(params);
    if (value) next.set("category", value);
    else next.delete("category");
    for (const name of Array.from(next.keys())) if (name.startsWith("attr_")) next.delete(name);
    next.delete("page");
    setParams(next);
  };

  useEffect(() => {
    let cancelled = false;
    getCategories().then((items) => !cancelled && setCategories(items)).catch(() => !cancelled && setCategories([]));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    const query = {
      search: params.get("search"),
      category: params.get("category"),
      sort: params.get("sort"),
      minRating: params.get("minRating"),
      minPrice: params.get("minPrice"),
      maxPrice: params.get("maxPrice"),
      inStock: params.get("inStock") === "1" ? true : "",
      color: params.get("color"),
      size: params.get("size"),
      page,
      limit: 12,
    };
    for (const [name, value] of params.entries()) {
      if (name.startsWith("attr_") && value) query[name] = value;
    }
    getProducts(query).then((res) => {
      if (cancelled) return;
      setData(res);
      setStatus("ready");
    }).catch(() => !cancelled && setStatus("error"));
    return () => { cancelled = true; };
    // Search parameters are the source of truth for the shop query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const searchTerm = params.get("search");
  const hasFilters = Array.from(params.keys()).some((name) =>
    ["search", "category", "minRating", "minPrice", "maxPrice", "inStock", "color", "size"].includes(name) || name.startsWith("attr_")
  );
  const clearAll = () => setParams(new URLSearchParams());
  const categoryTitle = selectedCategory ? selectedCategory.name : "All departments";

  return (
    <div className="lm-page">
      <div className="lm-wrap">
        <div className="lm-shop-head">
          <div>
            <p className="lm-eyebrow">THE LUMORA MARKETPLACE</p>
            <h1 className="lm-h1">{params.get("search") ? `Search results for “${params.get("search")}”` : selectedCategory ? selectedCategory.name : params.get("sort") === "newest" ? "New arrivals" : "Shop all products"}</h1>
            <p className="lm-sub">{params.get("search") ? "Matching products and collections from across Lumora." : params.get("sort") === "newest" ? "The latest products recently added by our sellers." : "Discover products from independent sellers across Ghana. Refine by category, colour, size and price."}</p>
          </div>
          <button className="lm-btn lm-btn--ghost lm-filter-toggle" onClick={() => setFiltersOpen((open) => !open)}>
            {filtersOpen ? "Hide filters" : "Filters"}
          </button>
        </div>

        {roots.length > 0 && (
          <section className="lm-department-marquee" aria-label="Browse departments">
            <div className="lm-department-marquee__heading">
              <div><span className="lm-eyebrow">FIND YOUR CATEGORY</span><h2>Shop by department</h2></div>
              <Link to="/categories">View all categories <span aria-hidden="true">↗</span></Link>
            </div>
            <div className="lm-department-marquee__viewport">
              <div className="lm-department-marquee__track">
                {[0, 1].map((copy) => (
                  <div className="lm-department-marquee__group" key={copy} aria-hidden={copy === 1 ? "true" : undefined}>
                    {roots.map((root) => {
                      const image = categoryImageFor(root, 360);
                      const active = selectedValue === root.slug || selectedValue === String(root._id);
                      return (
                        <button
                          className={"lm-department-tile" + (active ? " is-active" : "")}
                          type="button"
                          key={root._id}
                          onClick={() => selectCategory(root.slug || root._id)}
                          tabIndex={copy === 1 ? -1 : 0}
                          aria-pressed={active}
                        >
                          <span className="lm-department-tile__image">
                            {image && <img src={image} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
                            <span>{root.name.trim().charAt(0).toUpperCase()}</span>
                          </span>
                          <span className="lm-department-tile__name">{root.name}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <div className="lm-shop">
          <aside className={"lm-filters" + (filtersOpen ? " is-open" : "")} aria-label="Product filters">
            {categoryAttributes.length > 0 && (
              <div className="lm-filter-attributes">
                <h3>Refine {selectedCategory.name}</h3>
                {categoryAttributes.map((definition) => (
                  <label className="lm-filter-attribute" key={definition.key}>
                    <span>{definition.label}</span>
                    {definition.options?.length ? (
                      <select className="lm-select" value={params.get("attr_" + definition.key) || ""} onChange={(event) => update({ ["attr_" + definition.key]: event.target.value })}>
                        <option value="">Any {definition.label.toLowerCase()}</option>
                        {definition.options.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                    ) : (
                      <input className="lm-input" value={params.get("attr_" + definition.key) || ""} onChange={(event) => update({ ["attr_" + definition.key]: event.target.value })} placeholder={"Enter " + definition.label.toLowerCase()} maxLength={80} />
                    )}
                  </label>
                ))}
              </div>
            )}

            <div>
              <h3>Colour</h3>
              <input className="lm-input" type="search" placeholder="e.g. Black, blue, red" defaultValue={params.get("color") || ""} key={"color-" + (params.get("color") || "")} maxLength={40} onBlur={(event) => update({ color: event.target.value.trim() })} />
            </div>
            <div>
              <h3>Size</h3>
              <input className="lm-input" type="search" placeholder="e.g. M, XL, 42, 128GB" defaultValue={params.get("size") || ""} key={"size-" + (params.get("size") || "")} maxLength={40} onBlur={(event) => update({ size: event.target.value.trim() })} />
            </div>
            <div>
              <h3>Price (GH₵)</h3>
              <div className="lm-row">
                <input className="lm-input" type="number" min="0" placeholder="Min" defaultValue={params.get("minPrice") || ""} key={"min-" + (params.get("minPrice") || "")} onBlur={(event) => update({ minPrice: event.target.value })} />
                <input className="lm-input" type="number" min="0" placeholder="Max" defaultValue={params.get("maxPrice") || ""} key={"max-" + (params.get("maxPrice") || "")} onBlur={(event) => update({ maxPrice: event.target.value })} />
              </div>
            </div>
            <div>
              <h3>Rating</h3>
              <select className="lm-select" value={params.get("minRating") || ""} onChange={(event) => update({ minRating: event.target.value })}>
                <option value="">Any rating</option><option value="4">4 stars and up</option><option value="3">3 stars and up</option>
              </select>
            </div>
            <label className="lm-check">
              <input type="checkbox" checked={params.get("inStock") === "1"} onChange={(event) => update({ inStock: event.target.checked })} />
              In stock only
            </label>
            {hasFilters && <button className="lm-btn lm-btn--ghost lm-btn--sm" onClick={clearAll}>Clear all filters</button>}
          </aside>

          <section>
            <div className="lm-toolbar">
              <div className="lm-toolbar__left">
                <span className="lm-count">{status === "ready" ? data.total + (data.total === 1 ? " product" : " products") : "Loading…"}</span>
                <strong className="lm-current-category">{categoryTitle}</strong>
                {searchTerm && <span className="lm-search-chip">Results for “{searchTerm}” <button type="button" aria-label="Clear search" onClick={() => update({ search: "" })}>✕</button></span>}
              </div>
              <select className="lm-select lm-sort-select" value={params.get("sort") || "newest"} onChange={(event) => update({ sort: event.target.value })} aria-label="Sort products">
                {SORTS.map((sort) => <option key={sort.value} value={sort.value}>{sort.label}</option>)}
              </select>
            </div>

            {status === "loading" && <div className="lm-grid">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="lm-skel" style={{ aspectRatio: "3/4" }} />)}</div>}
            {status === "error" && <div className="lm-empty"><h3>We couldn't load products</h3><p>Check your connection and try again.</p><button className="lm-btn" onClick={() => setParams(new URLSearchParams(params))}>Retry</button></div>}
            {status === "ready" && data.products.length === 0 && <div className="lm-empty"><h3>No products match</h3><p>Try another category or remove a filter.</p>{hasFilters && <button className="lm-btn" onClick={clearAll}>Clear filters</button>}</div>}
            {status === "ready" && data.products.length > 0 && (
              <>
                <div className="lm-grid">{data.products.map((product) => <ProductCard key={product._id || product.id} product={product} />)}</div>
                {data.pages > 1 && <nav className="lm-pager" aria-label="Pagination">
                  <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>Previous</button>
                  <span>Page {page} of {data.pages}</span>
                  <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page >= data.pages} onClick={() => update({ page: page + 1 })}>Next</button>
                </nav>}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
