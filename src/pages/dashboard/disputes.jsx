otelabel">
                    Seller's side{d.sellerReply.repliedAt ? ` · ${formatShort(d.sellerReply.repliedAt)}` : ""}
                  </span>
                  <blockquote className="lm-ao-quote lm-ao-quote--seller">{d.sellerReply.message}</blockquote>
                </>
              ) : (
                d.status === "open" && <p className="lm-ao-note">The seller hasn't replied yet.</p>
              )}

              {d.images?.length > 0 && (
                <div className="lm-ao-imgs">
                  {d.images.map((src, i) => (
                    <a key={i} href={getImageUrl(src)} target="_blank" rel="noreferrer">
                      <img src={getImageUrl(src, 800)} alt={`Evidence ${i + 1}`} loading="lazy" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                    </a>
                  ))}
                </div>
              )}

              {d.status !== "open" && d.adminNote && (
                <p className="lm-ao-note">
                  <strong>Decision:</strong> {d.adminNote}
                  {d.resolvedAt ? ` (${formatShort(d.resolvedAt)})` : ""}
                </p>
              )}

              {d.resolution?.outcome && <p className="lm-ao-note">Outcome: {d.resolution.outcome.replace(/_/g, " ")}{Number(d.resolution.refundAmount || 0) > 0 ? ` · Buyer refund ${formatPrice(d.resolution.refundAmount)}` : ""}{Number(d.resolution.sellerNetPayout || 0) > 0 ? ` · Seller net ${formatPrice(d.resolution.sellerNetPayout)} after progressive commission` : ""}{d.resolution.returnRequired ? ` · Return: ${d.resolution.returnDirection.replace(/_/g, " ")}` : " · No product return recorded"}{d.resolution.returnNote ? ` · ${d.resolution.returnNote}` : ""}</p>}
              {(d.status === "open" || d.status === "resolving_refund" || d.status === "resolving_split" || (d.status === "resolved_refund" && d.subOrder?.refundStatus === "failed")) && (
                <div className="lm-ao-dfoot">
                  <button className="lm-btn lm-btn--sm" onClick={() => setTarget(d)}>{d.status === "resolving_split" ? "View split progress" : (d.status === "resolving_refund" || d.status === "resolved_refund") ? "Retry refund" : "Resolve"}</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {pages > 1 && !loading && !error && (
        <div className="lm-ao-pager">
          <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}

      {target && (
        <ResolveDialog
          dispute={target}
          onClose={() => setTarget(null)}
          onDone={() => {
            setTarget(null);
            reload();
          }}
        />
      )}
    </div>
  );
}