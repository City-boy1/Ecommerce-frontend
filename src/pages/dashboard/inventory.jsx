om({ length: galleryCount }, (_, imageIndex) => (
                                <option key={imageIndex} value={String(imageIndex)}>Image {imageIndex + 1}{imageIndex === 0 ? " · Main" : ""}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}

                    <button type="button" className="inventory-add-variant" onClick={addVariant}>
                      <Icon name="plus" size={16} /> Add another variant
                    </button>
                  </div>
                )}
              </div>

              <section className="inventory-commission-preview" aria-live="polite">
                <div className="inventory-commission-preview__heading"><div><strong>Your estimated earnings</strong><span>See your commission and earnings before submitting this product for review.</span></div><span className="inventory-commission-preview__tag">Progressive rates</span></div>
                {usesVariantPricing ? <div className="inventory-commission-preview__variants">{form.variants.map((variant,index)=>{const estimate=estimateSellerCommission(variant.price);return <div key={index}><span>{variant.color||variant.size||`Variant ${index+1}`}</span><strong>Price {formatPrice(Number(variant.price||0))}</strong><b>You earn {formatPrice(estimate.net)}</b><small>Lumora fee: {formatPrice(estimate.fee)}</small></div>;})}</div> : (()=>{const estimate=estimateSellerCommission(form.price);return <div className="inventory-commission-preview__totals"><div><span>Product price</span><strong>{formatPrice(Number(form.price||0))}</strong></div><div><span>Lumora commission</span><strong>{formatPrice(estimate.fee)}</strong></div><div className="is-net"><span>Your estimated earnings</span><strong>{formatPrice(estimate.net)}</strong></div></div>;})()}
                <p>Commission is calculated progressively per item: 10% on the first GHS 100, 8% on the next GHS 400, 6% on the next GHS 1,500, and 5% on any amount above GHS 2,000. You keep the remaining amount. Payment-provider charges, delivery and separately disclosed adjustments are not included in this estimate.</p>
              </section>
              <footer className="inventory-form-footer">
                <p><Icon name="check" size={15} /> New and edited products are reviewed before going live.</p>
                <div>
                  <button type="button" className="inventory-secondary-btn" onClick={closeForm} disabled={saving}>Cancel</button>
                  <button type="submit" className="inventory-primary-btn" disabled={saving || categories.length === 0}>
                    <Icon name="upload" size={16} />
                    {saving ? "Saving…" : editing ? "Save changes" : "Submit for approval"}
                  </button>
                </div>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}