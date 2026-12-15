import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { getStore } from "../services/dashboardService";
import { useFetch } from "../hooks/useFetch";
import ProductCard from "../components/shop/ProductCard";
import { getImageUrl } from "../utils/productHelpers";
import "../css/tokens.css";
import "../css/shop.css";
import "../css/dashboardUi.css";

function StoreMark() {
  return (
    <span className="lm-store-mark" aria-hidden="true">
      <svg viewBox="0 0 48 48" fill="none">
        <path d="M8 20 12 9h24l4 11v19H8V20Z" />
        <path d="M6 20h36M15 20v19m18-19v19M18 9l-2 11m14-11 2 11" />
      </svg>
    </span>
  );
}

function StoreFactIcon({ type }) {
  const paths = {
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18" /></>,
    box: <><path d="m12 3 9 5v9l-9 5-9-5V8l9-5Z" /><path d="m3 8 9 5 9-5m-9 5v9" /></>,
    star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[type]}</svg>;
}

export default function StorePublic() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { data, loading, error } = useFetch(() => getStore(id), [id], { refetchOnFocus: false });
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [logoFailed, setLogoFailed] = useState(false);

  const products = useMemo(() => data?.products || [], [data?.products]);
  const categories = useMemo(() => {
    const seen = new Map();
    products.forEach((product) => {
      const item = product.category;
      if (item?.name) seen.set(item.slug || item.name, item.name);
    });
    return [...seen.entries()].map(([slug, name]) => ({ slug, name }));
  }, [products]);
  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch = !term || [product.title, product.category?.name].some((value) => String(value || "").toLowerCase().includes(term));
      const matchesCategory = category === "all" || (product.category?.slug || product.category?.name) === category;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  if (loading) {
    return (
      <div className="lm-page lm-store-page"><div className="lm-wrap">
        <div className="lm-store-hero-skeleton lm-skel" />
        <div className="lm-grid">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="lm-skel" style={{ aspectRatio: "3/4" }} />)}</div>
      </div></div>
    );
  }

  if (error || !data?.store) {
    return (
      <div className="lm-page"><div className="lm-wrap"><div className="lm-empty">
        <h3>This store isn't available</h3>
        <p>It may have been hidden by the seller or doesn't exist.</p>
        <Link to="/shop" className="lm-btn">Back to shop</Link>
      </div></div></div>
    );
  }

  const { store, ratingAverage = 0, ratingCount = 0 } = data;
  const productCount = Number.isFinite(store.productCount) ? store.productCount : products.length;
  const since = store.createdAt
    ? new Date(store.createdAt).toLocaleDateString("en-GH", { month: "long", year: "numeric" })
    : "";

  return (
    <div className="lm-page lm-store-page">
      <div className="lm-wrap">
        <div className="lm-store-back-row">
          <button type="button" className="lm-store-back" onClick={() => {
            const previous = location.state?.from;
            if (previous && typeof previous === "string" && previous.startsWith("/")) navigate(previous);
            else if (window.history.length > 1) navigate(-1);
            else navigate("/shop");
          }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h12" /></svg>
            <span>Back to product</span>
          </button>
          <nav className="lm-crumbs" aria-label="Breadcrumb">
            <Link to="/shop">Shop</Link><span>/</span><span aria-current="page">{store.name}</span>
          </nav>
        </div>

        <header className="lm-store-hero">
          <div className="lm-store-cover" aria-hidden="true">
            <span className="lm-store-cover-orb lm-store-cover-orb--one" />
            <span className="lm-store-cover-orb lm-store-cover-orb--two" />
            <span className="lm-store-cover-label">LUMORA MARKETPLACE</span>
          </div>
          <div className="lm-store-identity">
            <div className="lm-store-avatar">
              {store.logo && !logoFailed ? <img src={getImageUrl(store.logo, 240)} alt={store.name + " logo"} onError={() => setLogoFailed(true)} /> : <StoreMark />}
            </div>
            <div className="lm-store-title-group">
              <span className="lm-store-eyebrow">Independent marketplace store</span>
              <h1>{store.name}</h1>
              <p className="lm-store-owner">Store owner <strong>{store.ownerName || "Independent seller"}</strong></p>
            </div>
            <Link to="/shop" className="lm-store-browse-link">Explore marketplace <span aria-hidden="true">↗</span></Link>
          </div>

          {store.description && <p className="lm-store-description">{store.description}</p>}

          <div className="lm-store-facts">
            {store.address && <div className="lm-store-fact"><StoreFactIcon type="pin" /><span><small>Location</small><strong>{store.address}</strong></span></div>}
            {since && <div className="lm-store-fact"><StoreFactIcon type="calendar" /><span><small>On Lumora since</small><strong>{since}</strong></span></div>}
            <div className="lm-store-fact"><StoreFactIcon type="box" /><span><small>Listed products</small><strong>{productCount}</strong></span></div>
            <div className="lm-store-fact"><StoreFactIcon type="star" /><span><small>Store reviews</small><strong>{ratingCount > 0 ? <>{ratingAverage.toFixed(1)} / 5 · {ratingCount} {ratingCount === 1 ? "review" : "reviews"}</> : "No reviews yet"}</strong></span></div>
          </div>
        </header>

        <section className="lm-store-catalog" id="store-products">
          <div className="lm-store-catalog-heading">
            <div>
              <span className="lm-store-eyebrow">The collection</span>
              <h2>Shop this store</h2>
              <p>{productCount} {productCount === 1 ? "product" : "products"} from {store.name}</p>
            </div>
            <label className="lm-store-search">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find something in this store" aria-label="Search this store" />
            </label>
          </div>

          {categories.length > 1 && (
            <div className="lm-store-categories" aria-label="Filter store products by category">
              <button type="button" className={category === "all" ? "is-active" : ""} onClick={() => setCategory("all")}>All products</button>
              {categories.map((item) => <button type="button" key={item.slug} className={category === item.slug ? "is-active" : ""} onClick={() => setCategory(item.slug)}>{item.name}</button>)}
            </div>
          )}

          {products.length === 0 ? (
            <div className="lm-store-empty">
              <span className="lm-store-empty-icon"><StoreMark name={store.name} /></span>
              <h3>This store is getting ready</h3>
              <p>There are no approved products available to buy here yet. Check back soon.</p>
              <Link to="/shop" className="lm-btn">Explore all products</Link>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="lm-store-empty lm-store-empty--small">
              <h3>No matching products</h3>
              <p>Try another search or category.</p>
              <button type="button" className="lm-store-reset" onClick={() => { setSearch(""); setCategory("all"); }}>Clear filters</button>
            </div>
          ) : (
            <>
              <div className="lm-store-results-count">Showing {filteredProducts.length} of {productCount} products</div>
              <div className="lm-grid">{filteredProducts.map((product) => <ProductCard key={product._id} product={product} />)}</div>
              {productCount > products.length && <p className="lm-store-cap-note">Showing the latest {products.length} products from this store.</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
