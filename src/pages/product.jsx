import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProductDetail, getProducts } from "../services/shopService";
import { useCart } from "../context/CartContext";
import StarRating from "../components/shop/StarRating";
import HeartButton from "../components/shop/heartButton";
import ProductCard from "../components/shop/ProductCard";
import StorePlaceholder from "../components/shop/StorePlaceholder";
import ReviewForm from "../components/shop/ReviewForm";
import { formatPrice, getImageUrl, getMinPrice, getMaxPrice, hasPriceRange } from "../utils/productHelpers";
import "../css/tokens.css";
import "../css/shop.css";

const unique = (arr) => [...new Set(arr.filter(Boolean))];
const hasMeaningfulVariantValue = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  return Boolean(normalized) && !["default", "one size", "one-size", "onesize", "n/a", "na"].includes(normalized);
};
function SpecificationIcon({ type }) {
  const paths = {
    category: <><path d="M20 13 11 22l-9-9V2h11l9 9a1.4 1.4 0 0 1-2 2Z" /><circle cx="7" cy="7" r="1.2" /></>,
    stock: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5M3 8v9l9 5 9-5V8" /></>,
    color: <><path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 1.5 1.5 0 0 1 1.1-2.5H18a3 3 0 0 0 3-3c0-5.1-4-9.2-9-9.2Z" /><circle cx="7.5" cy="10" r="1" /><circle cx="11" cy="7" r="1" /><circle cx="15.5" cy="9" r="1" /></>,
    size: <><path d="M4 7h16M4 17h16M7 4v6M11 4v3M15 4v6M7 14v6M11 17v3M15 14v6" /></>,
    material: <><path d="M12 3 4 8v8l8 5 8-5V8l-8-5Z" /><path d="m4 8 8 5 8-5M12 13v8" /></>,
    model: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h5M8 16h8" /></>,
    dimensions: <><path d="M4 20 20 4M7 4h13v13M4 7v13h13" /></>,
    weight: <><path d="M5 8h14l2 13H3L5 8Z" /><path d="M9 8a3 3 0 0 1 6 0" /></>,
    warranty: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    battery: <><rect x="3" y="7" width="17" height="10" rx="2" /><path d="M22 10v4M7 10v4M11 10v4M15 10v4" /></>,
    storage: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 8h10M7 12h10M7 16h5" /></>,
    display: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></>,
    camera: <><path d="M3 8h4l2-3h6l2 3h4v11H3V8Z" /><circle cx="12" cy="13" r="3" /></>,
    connectivity: <><path d="M5 9a11 11 0 0 1 14 0M8 12a6.5 6.5 0 0 1 8 0M11 15a2 2 0 0 1 2 0M12 19h.01" /></>,
    power: <><path d="M12 2v10" /><path d="M6.2 5.8a8 8 0 1 0 11.6 0" /></>,
    compatibility: <><path d="M9 12a4 4 0 0 1 0-6l1-1a4 4 0 0 1 6 6l-1 1M15 12a4 4 0 0 1 0 6l-1 1a4 4 0 0 1-6-6l1-1M9 15l6-6" /></>,
    brand: <><path d="M12 3 15 9l6 1-4.5 4.5 1 6.5L12 18l-5.5 3 1-6.5L3 10l6-1 3-6Z" /></>,
    detail: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type] || paths.detail}</svg>;
}
const specificationIconFor = (label = "") => {
  const key = String(label).toLowerCase();
  if (/categor/.test(key)) return "category";
  if (/stock|availab/.test(key)) return "stock";
  if (/colou?r/.test(key)) return "color";
  if (/size|dimension|length|width|height/.test(key)) return "dimensions";
  if (/material|fabric|finish/.test(key)) return "material";
  if (/model|series|sku|part number/.test(key)) return "model";
  if (/weight/.test(key)) return "weight";
  if (/warrant|guarantee/.test(key)) return "warranty";
  if (/battery/.test(key)) return "battery";
  if (/storage|memory|ram|capacity/.test(key)) return "storage";
  if (/screen|display|resolution/.test(key)) return "display";
  if (/camera|lens/.test(key)) return "camera";
  if (/connect|bluetooth|wi.?fi|network/.test(key)) return "connectivity";
  if (/power|voltage|watt/.test(key)) return "power";
  if (/compatib/.test(key)) return "compatibility";
  if (/brand|manufacturer/.test(key)) return "brand";
  return "detail";
};

const colorHex = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  const named = { black: "#171717", white: "#ffffff", red: "#dc3434", blue: "#3478c8", navy: "#172b52", green: "#27845a", yellow: "#e7c544", orange: "#ed8a32", purple: "#8052a4", pink: "#e88eaf", brown: "#805333", grey: "#929292", gray: "#929292", silver: "#c5c8cc", gold: "#c9a34a", beige: "#d7c6a5" };
  return named[normalized] || (/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(normalized) ? normalized : null);
};

export default function ProductPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [detail, setDetail] = useState(null);
  const [marketplaceRelated, setMarketplaceRelated] = useState([]);
  const [status, setStatus] = useState("loading");
  const [imgIndex, setImgIndex] = useState(0);
  const [galleryImageFailed, setGalleryImageFailed] = useState(false);
  const [storeLogoFailed, setStoreLogoFailed] = useState(false);
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [selectedAttributes, setSelectedAttributes] = useState({});
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const [touchStartX, setTouchStartX] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setImgIndex(0);
    setGalleryImageFailed(false);
    setStoreLogoFailed(false);
    setAdded(false);
    getProductDetail(id)
      .then((d) => {
        if (cancelled) return;
        setDetail(d);
        const first = (d.product.variants || []).find((v) => v.stock > 0) || (d.product.variants || [])[0];
        setColor(first?.color || "");
        setSize(first?.size || "");
        setSelectedAttributes(first?.attributes ? { ...first.attributes } : {});
        const gallery = d.product.images?.length ? d.product.images : [d.product.imgUrl].filter(Boolean);
        const firstImageIndex = first?.imageUrl ? gallery.indexOf(first.imageUrl) : -1;
        if (firstImageIndex >= 0) setImgIndex(firstImageIndex);
        setQty(1);
        setStatus("ready");
      })
      .catch((e) => !cancelled && setStatus(e?.response?.status === 404 ? "missing" : "error"));
    window.scrollTo(0, 0);
    return () => {
      cancelled = true;
    };
  }, [id]);

  const product = detail?.product;

  // Recommendations use the dedicated cross-seller marketplace query. The detail
  // endpoint's same-category suggestions are a resilient fallback if the catalogue request fails.
  useEffect(() => {
    if (!product?._id) return undefined;
    let cancelled = false;
    setMarketplaceRelated([]);

    getProducts({ sort: "newest", page: 1, limit: 8 })
      .then((result) => {
        if (cancelled) return;
        const currentId = String(product._id);
        const items = Array.isArray(result?.products) ? result.products : [];
        const recommendations = items
          .filter((item) => String(item._id || item.id) !== currentId)
          .slice(0, 6);
        const fallback = Array.isArray(detail?.related) ? detail.related : [];
        setMarketplaceRelated(recommendations.length ? recommendations : fallback.slice(0, 6));
      })
      .catch(() => {
        if (!cancelled) setMarketplaceRelated((detail?.related || []).slice(0, 6));
      });

    return () => { cancelled = true; };
  }, [product?._id, detail?.related]);

  const variants = useMemo(() => product?.variants || [], [product?.variants]);
  const hasSelectableVariants = variants.length > 1 || variants.some((item) => hasMeaningfulVariantValue(item.color) || hasMeaningfulVariantValue(item.size) || Object.values(item.attributes || {}).some(hasMeaningfulVariantValue));
  const colors = useMemo(() => unique(variants.map((v) => v.color)), [variants]);
  const attributeKeys = useMemo(() => unique(variants.flatMap((v) => Object.keys(v.attributes || {}))), [variants]);
  const sizesForColor = useMemo(
    () => variants.filter((v) => !color || v.color === color),
    [variants, color]
  );
  const variant = attributeKeys.length
    ? variants.find((v) => attributeKeys.every((key) => String(v.attributes?.[key] || "") === String(selectedAttributes[key] || "")))
    : variants.find((v) => (v.color || "") === color && (v.size || "") === size);
  const maxQty = variant ? Math.max(0, variant.stock) : 0;

  // keep the chosen size valid when colour changes
  useEffect(() => {
    if (!variants.length) return;
    if (!sizesForColor.some((v) => (v.size || "") === size)) {
      const next = sizesForColor.find((v) => v.stock > 0) || sizesForColor[0];
      setSize(next?.size || "");
    }
  }, [color]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (qty > maxQty && maxQty > 0) setQty(maxQty);
  }, [maxQty, qty]);

  useEffect(() => {
  if (status === "ready" && window.location.hash === "#reviews") {
    document.getElementById("reviews")?.scrollIntoView();
    }
  }, [status]);

  if (status === "loading") {
    return (
      <div className="lm-page lm-product-page">
        <div className="lm-wrap">
          <div className="lm-pd">
            <div className="lm-skel" style={{ aspectRatio: "1/1" }} />
            <div style={{ display: "grid", gap: 14 }}>
              <div className="lm-skel" style={{ height: 36 }} />
              <div className="lm-skel" style={{ height: 28, width: "40%" }} />
              <div className="lm-skel" style={{ height: 120 }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status !== "ready") {
    return (
      <div className="lm-page lm-product-page">
        <div className="lm-wrap">
          <div className="lm-empty">
            <h3>{status === "missing" ? "This product isn't available" : "Something went wrong"}</h3>
            <p>{status === "missing" ? "It may have been removed or is still under review." : "Please try again."}</p>
            <Link to="/shop" className="lm-btn">Back to shop</Link>
          </div>
        </div>
      </div>
    );
  }

  const refreshDetail = () => getProductDetail(id).then(setDetail).catch(() => {});
  const { seller, store, reviews } = detail;
  const images = product.images?.length ? product.images : [product.imgUrl];
  const storeName = store?.name || seller?.name || "Independent seller";
  const storeId = store?._id;
  const category = product.category?.name || (typeof product.category === "string" ? product.category : "");

  const handleAdd = () => {
    setError("");
    if (!variant || variant.stock < 1) {
      setError("Please choose an available option.");
      return;
    }
    try {
      addItem({ productId: product._id, variantId: variant._id, attributes: variant.attributes || {}, color: variant.color || "", size: variant.size || "", quantity: qty, priceAtSelection: variant.price });
      setAdded(true);
    } catch {
      setError("Could not add to cart. Please try again.");
    }
  };

  const price = variant ? formatPrice(variant.price) : (
    <>
      {hasPriceRange(product) && <small style={{ fontSize: 14, fontWeight: 500, color: "var(--inv-muted)", marginRight: 6 }}>From</small>}
      {formatPrice(getMinPrice(product))}
      {hasPriceRange(product) && <span style={{ color: "var(--inv-muted)", fontWeight: 500 }}> – {formatPrice(getMaxPrice(product))}</span>}
    </>
  );

  const specificationRows = [
    ...(category ? [{ label: "Category", value: category, icon: "category" }] : []),
    { label: "Availability", value: variant?.stock > 0 ? `${variant.stock} available` : "Currently unavailable", icon: "stock" },
    ...(product.specifications || []).map((item) => ({
      label: item.label,
      value: item.value,
      icon: specificationIconFor(item.label),
    })),
    ...attributeKeys.map((key) => {
      const values = unique(variants.map((item) => item.attributes?.[key]).filter(hasMeaningfulVariantValue));
      return values.length ? {
        label: key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
        value: values.join(", "),
        icon: specificationIconFor(key),
      } : null;
    }).filter(Boolean),
    ...(!attributeKeys.length ? [
      ...unique(variants.map((item) => item.color).filter(hasMeaningfulVariantValue)).map((value) => ({ label: "Colour", value, icon: "color" })),
      ...unique(variants.map((item) => item.size).filter(hasMeaningfulVariantValue)).map((value) => ({ label: "Size", value, icon: "size" })),
    ] : []),
  ];

  const stockBadge = !variant
    ? null
    : variant.stock < 1
    ? <span className="lm-badge lm-badge--out">Sold out</span>
    : variant.stock <= 5
    ? <span className="lm-badge lm-badge--warn">Only {variant.stock} left</span>
    : <span className="lm-badge lm-badge--ok">In stock</span>;

  return (
    <div className="lm-page lm-product-page">
      <div className="lm-wrap">
        <nav className="lm-crumbs" aria-label="Breadcrumb">
          <Link to="/shop">Shop</Link>
          {category && (<><span>/</span><Link to={`/shop?category=${encodeURIComponent(product.category?.slug || category)}`}>{category}</Link></>)}
          <span>/</span>
          <span aria-current="page">{product.title}</span>
        </nav>

        <div className="lm-pd">
          <div className="lm-gallery">
            <div className={"lm-gallery__main" + (!hasSelectableVariants && images.length > 1 ? " lm-gallery__main--carousel" : "")}
              role="group"
              aria-label="Product image gallery. Use the arrow keys to change images."
              tabIndex={images.length > 1 ? 0 : undefined}
              onKeyDown={(event) => {
                if (hasSelectableVariants || images.length < 2) return;
                if (event.key === "ArrowRight") setImgIndex((index) => (index + 1) % images.length);
                if (event.key === "ArrowLeft") setImgIndex((index) => (index - 1 + images.length) % images.length);
              }}
              onTouchStart={(event) => { if (!hasSelectableVariants && images.length > 1) setTouchStartX(event.changedTouches[0].clientX); }}
              onTouchEnd={(event) => {
                if (touchStartX == null || hasSelectableVariants || images.length < 2) return;
                const delta = event.changedTouches[0].clientX - touchStartX;
                if (Math.abs(delta) > 40) setImgIndex((index) => (index + (delta < 0 ? 1 : -1) + images.length) % images.length);
                setTouchStartX(null);
              }}>
              {!galleryImageFailed ? <img src={getImageUrl(images[imgIndex], 1200)} alt={`${product.title} — image ${imgIndex + 1} of ${images.length}`} fetchPriority="high" decoding="async" onError={() => setGalleryImageFailed(true)} /> : <div className="lm-gallery-image-fallback" role="img" aria-label={`${product.title} image unavailable`}>Product image unavailable</div>}
              {!hasSelectableVariants && images.length > 1 && <>
                <button type="button" className="lm-gallery-arrow lm-gallery-arrow--prev" onClick={() => setImgIndex((index) => (index - 1 + images.length) % images.length)} aria-label="Previous product image"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg></button>
                <button type="button" className="lm-gallery-arrow lm-gallery-arrow--next" onClick={() => setImgIndex((index) => (index + 1) % images.length)} aria-label="Next product image"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg></button>
                <span className="lm-gallery-count">{imgIndex + 1} / {images.length}</span>
              </>}
            </div>
            {!hasSelectableVariants && images.length > 1 && <div className="lm-thumbs lm-thumbs--carousel" aria-label="Choose product image">
              {images.map((src, i) => <button key={i} className="lm-thumb" aria-current={i === imgIndex} aria-label={`Show image ${i + 1}`} onClick={() => setImgIndex(i)}><img src={getImageUrl(src, 180)} alt="" loading="lazy" decoding="async" /></button>)}
            </div>}
            {hasSelectableVariants && images.length > 1 && <div className="lm-thumbs">
              {images.map((src, i) => <button key={i} className="lm-thumb" aria-current={i === imgIndex} aria-label={`Show image ${i + 1}`} onClick={() => setImgIndex(i)}><img src={getImageUrl(src, 180)} alt="" loading="lazy" /></button>)}
            </div>}
          </div>

          <div className="lm-pd__info">
            <div>
              {category && <span className="lm-card__cat">{category}</span>}
              <h1 className="lm-pd__title">{product.title}</h1>
              <div style={{ marginTop: 8 }}>
                {product.ratingCount ? <StarRating value={product.ratingAverage} count={product.ratingCount} /> : <span className="lm-sub">No reviews yet</span>}
              </div>
            </div>

            <div className="lm-pd__price">{price}</div>

            {hasSelectableVariants && <>
            {attributeKeys.map((key) => {
              const values = unique(variants.map((item) => item.attributes?.[key]));
              const label = key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
              const isColor = /colou?r/i.test(key);
              return (
                <div className="lm-opt" key={key}>
                  <h3>{label}<b>{selectedAttributes[key] || "Choose"}</b></h3>
                  <div className="lm-chips">
                    {values.map((value) => {
                      const compatible = variants.filter((item) =>
                        attributeKeys.every((otherKey) => otherKey === key || String(item.attributes?.[otherKey] || "") === String(selectedAttributes[otherKey] || ""))
                      );
                      const available = compatible.some((item) => String(item.attributes?.[key] || "") === String(value) && item.stock > 0);
                      const swatch = isColor ? colorHex(value) : null;
                      return (
                        <button key={value} type="button" className={swatch ? "lm-color-swatch" : "lm-chip"} aria-label={isColor ? "Colour " + value : undefined} aria-pressed={selectedAttributes[key] === value} disabled={!available} onClick={() => {
                          const next = compatible.find((item) => String(item.attributes?.[key] || "") === String(value) && item.stock > 0)
                            || compatible.find((item) => String(item.attributes?.[key] || "") === String(value));
                          if (!next) return;
                          setSelectedAttributes({ ...(next.attributes || {}) });
                          const gallery = product.images?.length ? product.images : [product.imgUrl].filter(Boolean);
                          const index = next.imageUrl ? gallery.indexOf(next.imageUrl) : -1;
                          if (index >= 0) setImgIndex(index);
                        }}>{swatch ? <span style={{ backgroundColor: swatch }} /> : value}</button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {!attributeKeys.length && colors.length > 0 && (
              <div className="lm-opt">
                <h3>Colour<b>{color}</b></h3>
                <div className="lm-chips">
                  {colors.map((c) => {
                    const anyStock = variants.some((v) => v.color === c && v.stock > 0);
                    const normalized = String(c).trim().toLowerCase();
                    const swatch = ({ black: "#171717", white: "#ffffff", red: "#dc3434", blue: "#3478c8", navy: "#172b52", green: "#27845a", yellow: "#e7c544", orange: "#ed8a32", purple: "#8052a4", pink: "#e88eaf", brown: "#805333", grey: "#929292", gray: "#929292", silver: "#c5c8cc", gold: "#c9a34a", beige: "#d7c6a5" })[normalized] || (/^#[0-9a-f]{3,8}$/i.test(normalized) ? normalized : null);
                    return (
                      <button key={c} type="button" className={swatch ? "lm-color-swatch" : "lm-chip"} aria-label={`Colour ${c}`} aria-pressed={c === color} disabled={!anyStock} onClick={() => {
                        setColor(c);
                        const next = variants.find((v) => v.color === c && v.stock > 0) || variants.find((v) => v.color === c);
                        setSize(next?.size || "");
                        const gallery = product.images?.length ? product.images : [product.imgUrl].filter(Boolean);
                        const index = next?.imageUrl ? gallery.indexOf(next.imageUrl) : -1;
                        if (index >= 0) setImgIndex(index);
                      }}>{swatch ? <span style={{ backgroundColor: swatch }} /> : c}</button>
                    );
                  })}
                </div>
              </div>
            )}

            {!attributeKeys.length && sizesForColor.some((v) => v.size) && (
              <div className="lm-opt">
                <h3>Size<b>{size}</b></h3>
                <div className="lm-chips">
                  {sizesForColor.map((v) => (
                    <button key={v._id || v.size} className="lm-chip" aria-pressed={(v.size || "") === size} disabled={v.stock < 1} onClick={() => {
                      setSize(v.size || "");
                      const gallery = product.images?.length ? product.images : [product.imgUrl].filter(Boolean);
                      const index = v.imageUrl ? gallery.indexOf(v.imageUrl) : -1;
                      if (index >= 0) setImgIndex(index);
                    }}>
                      {v.size}
                    </button>
                  ))}
                </div>
              </div>
            )}
            </>}

            <div>{stockBadge}</div>

            <div className="lm-buy">
              <div className="lm-qty" role="group" aria-label="Quantity">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">−</button>
                <span aria-live="polite">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} aria-label="Increase quantity">+</button>
              </div>
              <button className="lm-btn" onClick={handleAdd} disabled={!variant || variant.stock < 1}>
                {variant && variant.stock < 1 ? "Sold out" : "Add to cart"}
              </button>
              <HeartButton productId={product._id} className="lm-heart--inline" />
            </div>

            <div aria-live="polite">
              {error && <div className="lm-alert lm-alert--danger">{error}</div>}
              {added && (
                <div className="lm-alert lm-alert--ok" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <span>Added to your cart.</span>
                  <Link to="/cart" style={{ fontWeight: 600, color: "inherit" }}>View cart & checkout →</Link>
                </div>
              )}
            </div>

            <div className="lm-seller">
              {storeId ? (
                <Link to={`/stores/${storeId}`} state={{ from: `/products/${product._id}` }} className="lm-seller__logo lm-seller__logo-link" aria-label={`Visit ${storeName}`}>
                  {store?.logo && !storeLogoFailed ? <img src={getImageUrl(store.logo, 160)} alt="" loading="lazy" onError={() => setStoreLogoFailed(true)} /> : <StorePlaceholder name={storeName} />}
                </Link>
              ) : (
                <div className="lm-seller__logo">
                  {store?.logo && !storeLogoFailed ? <img src={getImageUrl(store.logo, 160)} alt="" loading="lazy" onError={() => setStoreLogoFailed(true)} /> : <StorePlaceholder name={storeName} />}
                </div>
              )}
              <div>
                <div className="lm-seller__name">{storeName}</div>
                <div className="lm-seller__meta">
                  {[store?.address, seller?.name && `Seller: ${seller.name}`].filter(Boolean).join(" · ") || "Sold by an independent seller"}
                </div>
                {store?.ratingCount > 0 && <StarRating value={store.ratingAverage} count={store.ratingCount} />}
              </div>
              {storeId && <Link to={`/stores/${storeId}`} state={{ from: `/products/${product._id}` }}>Visit store</Link>}
            </div>

            <div className="lm-trust" aria-label="Shopping information">
              <div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 6v5c0 5-3.4 8.2-8 10-4.6-1.8-8-5-8-10V6l8-3Z" /><path d="m8.5 12 2.2 2.2 4.8-5" /></svg><span>Our server checks current prices and stock before your order is placed.</span></div>
              <div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v11H3zM14 10h4l3 3v5h-7z" /><circle cx="7.5" cy="19" r="1.8" /><circle cx="17.5" cy="19" r="1.8" /><path d="M16 10v3h5" /></svg><span>Items from different sellers may arrive separately. Follow each seller's order updates in My orders.</span></div>
            </div>
          </div>
        </div>

        <section className="lm-product-details" aria-label="Product information">
          <div className="lm-detail-section">
            <h2>Product specifications</h2>
            {specificationRows.length ? (
              <dl className="lm-spec-list">
                {specificationRows.map((item) => (
                  <div className="lm-spec-row" key={item.label}>
                    <span className="lm-spec-icon"><SpecificationIcon type={item.icon} /></span>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            ) : <p className="lm-sub">The seller hasn't added specifications for this product yet.</p>}
          </div>
          <div className="lm-detail-section lm-description-section">
            <h2>Description</h2>
            <p className="lm-desc">{product.description || "The seller hasn't added a description yet."}</p>
          </div>
        </section>

        <section className="lm-section" id="reviews">
          <h2>Reviews {product.ratingCount ? `(${product.ratingCount})` : ""}</h2>
          <ReviewForm productId={product._id} onChanged={refreshDetail} />
          {reviews.length === 0 ? (
            <p className="lm-sub">No reviews yet. Buyers can review after their order is delivered.</p>
          ) : (
            reviews.map((r) => (
              <article key={r._id} className="lm-review">
                <StarRating value={r.rating} count={1} showCount={false} />
                {r.comment && <p style={{ margin: 0 }}>{r.comment}</p>}
                <span className="lm-review__who">
                  {r.buyer?.name || "Verified buyer"}
                  {r.createdAt ? ` · ${new Date(r.createdAt).toLocaleDateString("en-GH", { dateStyle: "medium" })}` : ""}
                </span>
              </article>
            ))
          )}
        </section>

        {marketplaceRelated.length > 0 && (
          <section className="lm-section">
            <h2>You may also like</h2>
            <div className="lm-related-rail" aria-label="Swipe to browse recommended products">{marketplaceRelated.map((p) => <div className="lm-related-rail__item" key={p._id || p.id}><ProductCard product={p} /></div>)}</div>
          </section>
        )}
      </div>
    </div>
  );
}