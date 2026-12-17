2px 0 14px" }}>You might also like</h2>
                <div className="lm-rail">
                  {data.suggestions.slice(0, 6).map((p) => {
                    const single = (p.variants || []).length === 1;
                    const v = p.variants?.[0];
                    return (
                      <div key={p._id} className="lm-mini">
                        <Link to={`/products/${p._id}`}><img src={getImageUrl(p.imgUrl, 320)} alt="" loading="lazy" /></Link>
                        <div className="lm-mini__body">
                          <Link className="lm-mini__title" to={`/products/${p._id}`}>{p.title}</Link>
                          {p.store?.name && <span className="lm-mini__store">{p.store.name}</span>}
                          <span className="lm-price" style={{ fontSize: 14 }}>
                            {hasPriceRange(p) && <small>From</small>}{formatPrice(getMinPrice(p))}
                          </span>
                          {single ? (
                            <button className="lm-btn lm-btn--ghost lm-btn--sm" onClick={() => addItem({ productId: p._id, variantId: v._id, color: v.color || "", size: v.size || "", quantity: 1, priceAtSelection: v.price })}>
                              Add to cart
                            </button>
                          ) : (
                            <Link className="lm-btn lm-btn--ghost lm-btn--sm" to={`/products/${p._id}`}>Choose options</Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          <aside className="lm-panel lm-summary" aria-label="Order summary">
            <div className="lm-panel__head"><h2>Order summary</h2></div>
            <div className="lm-panel__body">
              <div className="lm-sum-row"><span>Items ({itemCount})</span><span>{formatPrice(subtotal)}</span></div>
              {data.groups.length > 1 && (
                <div className="lm-alert lm-alert--info" style={{ margin: "10px 0", fontSize: 13 }}>
                  Your items come from {data.groups.length} sellers and will ship separately.
                </div>
              )}
              <div className="lm-sum-row"><span>Delivery</span><span>Confirmed at checkout</span></div>
              <div className="lm-sum-total"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
              <button className="lm-btn lm-btn--block" style={{ marginTop: 18 }} disabled={hasProblems || buyable.length === 0} onClick={() => navigate("/checkout")}>
                Proceed to checkout
              </button>
              <Link to="/shop" className="lm-btn lm-btn--ghost lm-btn--block" style={{ marginTop: 10 }}>Continue shopping</Link>
              <p className="lm-secure">🔒 You'll sign in or create an account at checkout</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}