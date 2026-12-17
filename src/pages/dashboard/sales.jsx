ddr.city, addr.region].filter(Boolean).join(", ")}
                  {addr.notes && <><br /><em>Note: {addr.notes}</em></>}
                </div>
                                {o.cancelRequest?.status === "pending" && (
                  <div className="lm-ao-confirm lm-ao-confirm--open">
                    <div>
                      The buyer asked to cancel: {o.cancelRequest.reason}
                      <small>Answer by {formatDate(o.cancelRequest.autoApproveAt)}, or it is approved automatically.</small>
                    </div>
                    <div className="lm-ao-confirm__btns">
                      <button className="lm-btn lm-btn--sm" disabled={!!pending[o._id]} onClick={() => answerRequest(o, "approve")}>Approve</button>
                      <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={!!pending[o._id]} onClick={() => setRefusing(o)}>Refuse</button>
                    </div>
                  </div>
                )}
                {(next || canCancel(o.status)) && (
                  <div className="lm-sub__actions">
                    {next && o.cancelRequest?.status !== "pending" && (
                      <button className="lm-btn lm-btn--sm" disabled={!!pending[o._id]} onClick={() => move(o, next)}>
                        {pending[o._id] ? "Updating…" : SELLER_ACTION_LABEL[next]}
                      </button>
                    )}
                    {canCancel(o.status) && (
                      <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={!!pending[o._id]} onClick={() => setDeclining(o)}>
                        {o.status === "placed" ? "Decline order" : "Cancel order"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

            <CancelDialog
        open={!!declining}
        title={declining?.status === "confirmed" ? "Cancel this confirmed order?" : "Decline this order?"}
        message="The buyer is told and the items return to your stock."
        warning={declining?.status === "confirmed" ? "You already confirmed this order, so cancelling it counts against your cancel rate." : ""}
        reasons={SELLER_REASONS}
        confirmLabel={declining?.status === "confirmed" ? "Cancel order" : "Decline order"}
        busy={declining ? !!pending[declining._id] : false}
        onConfirm={sellerCancel}
        onClose={() => setDeclining(null)}
      />

      <ConfirmDialog
        open={!!refusing}
        title="Refuse this cancellation request?"
        message="Tell the buyer why you can't cancel. The order stays confirmed and you need to ship it."
        confirmLabel="Refuse request"
        cancelLabel="Back"
        danger
        askReason
        busy={refusing ? !!pending[refusing._id] : false}
        onConfirm={(note) => answerRequest(refusing, "refuse", note)}
        onClose={() => setRefusing(null)}
      />
    </div>
  );
}