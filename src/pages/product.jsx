l="Shopping information">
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