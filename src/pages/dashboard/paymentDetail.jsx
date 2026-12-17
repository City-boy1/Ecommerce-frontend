import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPaymentDetail, reconcileBuyerPayment } from "../../services/adminService";
import { PageHeader, EmptyState, RowSkeleton, ErrorState } from "../../components/dashboard/ui";
import { formatPrice } from "../../utils/productHelpers";
import { formatDate } from "../../utils/dateHelpers";
import "../../css/tokens.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";
import "../../css/paymentOversight.css";
import "../../css/paymentDetail.css";

const money = (value) => formatPrice(Number(value) || 0);
const label = (value) => String(value || "—").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const date = (value) => value ? formatDate(value) : "—";

function DetailCard({ title, children }) {
  return <section className="lm-pay-detail-card"><h2>{title}</h2><div className="lm-pay-detail-card__body">{children}</div></section>;
}

function Field({ label: name, value }) {
  return <div className="lm-pay-detail-field"><span>{name}</span><strong>{value || "—"}</strong></div>;
}

export default function PaymentDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [reconciling, setReconciling] = useState(false);
  const [reconcileMessage, setReconcileMessage] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getPaymentDetail(id)
      .then((result) => { if (active) setData(result?.transaction || null); })
      .catch((err) => { if (active) setError(err?.response?.data?.message || "We couldn't load this transaction."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, attempt]);

  if (loading) return <RowSkeleton rows={6} height={72} />;
  if (error) return <div className="lm-pay-detail"><ErrorState text={error} onRetry={() => setAttempt((value) => value + 1)} /></div>;
  if (!data) return <EmptyState title="Transaction not found" text="This transaction may no longer be available." />;

  const { buyer, payment = {}, sellers = [] } = data;
  const canReconcile = ["pending", "cancelled"].includes(payment.status);
  const reconcile = async () => {
    if (reconciling) return;
    setReconciling(true);
    setReconcileMessage("");
    try {
      const result = await reconcileBuyerPayment(id);
      setReconcileMessage(result?.message || "Payment status checked with Paystack.");
      setAttempt((value) => value + 1);
    } catch (err) {
      setReconcileMessage(err?.response?.data?.message || "Paystack could not be checked. No payment status was changed.");
    } finally {
      setReconciling(false);
    }
  };
  return (
    <div className="lm-pay-detail">
      <p className="lm-pay-detail-back"><Link to="/dashboard/payments">← Back to transactions</Link></p>
      <PageHeader title={data.orderNumber || "Transaction details"} subtitle={`Created ${date(data.createdAt)} · Updated ${date(data.updatedAt)}`} />
      <div className="lm-pay-detail-hero">
        <div><span className="lm-pay-eyebrow">Order total</span><strong>{money(data.grandTotal)}</strong><span className={`lm-ao-badge lm-pay-state--${payment.status}`}>{label(payment.status)}</span></div>
        <div className="lm-pay-detail-hero__meta"><span>Paystack reference</span><strong>{payment.reference || "Not available"}</strong><span>{payment.method || payment.channel || "Payment method unavailable"}</span></div>
      </div>

      <div className="lm-pay-detail-grid">
        <DetailCard title="Buyer">
          <Field label="Name" value={buyer?.name} />
          <Field label="Email" value={buyer?.email} />
          <Field label="Phone" value={buyer?.phone || data.phone} />
        </DetailCard>
        <DetailCard title="Payment information">
          <Field label="Provider" value={payment.provider || "Paystack"} />
          <Field label="Method" value={label(payment.method || payment.channel)} />
          <Field label="Payment status" value={label(payment.status)} />
          <Field label="Initialization" value={label(payment.initializationStatus)} />
          <Field label="Gateway transaction ID" value={payment.gatewayTransactionId} />
          <Field label="Paid at" value={date(payment.paidAt)} />
          {canReconcile && <div className="lm-pay-detail-action"><button type="button" className="lm-btn lm-btn--sm" onClick={reconcile} disabled={reconciling}>{reconciling ? "Checking Paystack…" : "Reconcile with Paystack"}</button>{reconcileMessage && <p role="status">{reconcileMessage}</p>}</div>}
        </DetailCard>
        <DetailCard title="Order totals">
          <Field label="Items subtotal" value={money(data.itemsTotal)} />
          <Field label="Delivery fee" value={money(data.deliveryFee)} />
          <Field label="Buyer Paystack processing fee" value={money(payment.processingFee)} />
          <Field label="Paystack actual gateway fee" value={money(payment.gatewayFee)} />
          <Field label="Order total" value={money(data.grandTotal)} />
          <Field label="Refunded" value={money(payment.refundedAmount)} />
          <Field label="Refund reserved" value={money(payment.refundReservedAmount)} />
          <Field label="Remaining refundable" value={money(payment.refundableAmount)} />
        </DetailCard>
        <DetailCard title="Delivery address">
          <p className="lm-pay-detail-address">{[data.address?.fullName, data.address?.line1, data.address?.apartment, data.address?.city, data.address?.region, data.address?.notes].filter(Boolean).join(", ") || "No delivery address recorded."}</p>
          <Field label="Contact phone" value={data.phone || buyer?.phone} />
        </DetailCard>
      </div>

      <DetailCard title={`Seller orders (${sellers.length})`}>
        {sellers.length === 0 ? <p>No seller breakdown is available.</p> : sellers.map((seller) => (
          <article className="lm-pay-detail-seller" key={seller.id}>
            <div className="lm-pay-detail-seller__head">
              <div><strong>{seller.store}</strong><span>{seller.seller?.name} · {seller.seller?.email}</span></div>
              <span className={`lm-ao-badge lm-pay-state--${seller.payoutStatus}`}>{label(seller.payoutStatus)}</span>
            </div>
            <div className="lm-pay-detail-fields">
              <Field label="Order status" value={label(seller.orderStatus)} />
              {seller.cancelledByRole && <Field label="Cancelled by" value={seller.cancelledBy?.name ? `${seller.cancelledBy.name}${seller.cancelledBy.email ? " · " + seller.cancelledBy.email : ""} (${label(seller.cancelledByRole)})` : label(seller.cancelledByRole)} />}
              {seller.cancelledAt && <Field label="Cancelled at" value={date(seller.cancelledAt)} />}
              {seller.cancellationReason && <Field label="Cancellation reason" value={seller.cancellationReason} />}
              <Field label="Subtotal" value={money(seller.subtotal)} />
              <Field label="LUMORA commission (progressive)" value={money(seller.commissionBeforePromo ?? seller.platformFee)} />
              {Number(seller.launchPromoDiscount) > 0 && <Field label="Founding seller commission waived" value={money(seller.launchPromoDiscount)} />}
              <Field label="Net LUMORA fee" value={money(seller.platformFee)} />
              <Field label="Seller net" value={money(seller.sellerAmount)} />
              <Field label="Seller refund" value={money(seller.refundedSellerAmount)} />
              <Field label="Transfer status" value={label(seller.payoutTransferStatus)} />
              <Field label="Transfer reference" value={seller.payoutTransferReference} />
              <Field label="Paid at" value={date(seller.payoutPaidAt)} />
              <Field label="Received at" value={date(seller.receivedAt)} />
              <Field label="Delivered at" value={date(seller.deliveredAt)} />
            </div>
            <div className="lm-pay-detail-items">
              <strong>Items</strong>
              {(seller.items || []).length ? seller.items.map((item, index) => (
                <div key={`${seller.id}-${index}`}><span>{item.title} × {item.quantity}</span><strong>{money(item.lineTotal || item.unitPrice * item.quantity)}</strong></div>
              )) : <p>No item details available.</p>}
            </div>
            <div className="lm-pay-detail-timeline">
              <strong>Order timeline</strong>
              {(seller.timeline || []).length ? seller.timeline.map((entry, index) => (
                <div key={`${seller.id}-timeline-${index}`}><span>{label(entry.status)}</span><time>{date(entry.at)}</time>{entry.note && <p>{entry.note}</p>}</div>
              )) : <p>No timeline events recorded.</p>}
            </div>
          </article>
        ))}
      </DetailCard>

      <DetailCard title={`Refund history (${payment.refunds?.length || 0})`}>
        {(payment.refunds || []).length === 0 ? <p>No refunds have been recorded for this transaction.</p> : payment.refunds.map((refund) => (
          <article className="lm-pay-detail-refund" key={refund.reference}>
            <div className="lm-pay-detail-seller__head"><strong>{money(refund.amount)} · {label(refund.status)}</strong><span>{refund.reference}</span></div>
            <div className="lm-pay-detail-fields">
              <Field label="Paystack refund ID" value={refund.paystackRefundId} />
              <Field label="Reason" value={refund.reason} />
              <Field label="Admin note" value={refund.adminNote} />
              <Field label="Initiated" value={date(refund.initiatedAt)} />
              <Field label="Processed" value={date(refund.processedAt)} />
              <Field label="Delivery portion" value={money(refund.deliveryAmount)} />
            </div>
            {(refund.sellerAllocations || []).length > 0 && <div className="lm-pay-detail-items"><strong>Refund allocation</strong>{refund.sellerAllocations.map((allocation,index)=><div key={index}><span>{allocation.storeName}: {money(allocation.amount)} (seller {money(allocation.sellerAmount)}, fee {money(allocation.platformFee)})</span></div>)}</div>}
          </article>
        ))}
      </DetailCard>
    </div>
  );
}
