const STATUS_COLOURS = {
  booked:              { cls: 'status-booked',           label: 'Booked' },
  'in-transit':        { cls: 'status-in-transit',       label: 'In Transit' },
  'out-for-delivery':  { cls: 'status-out-for-delivery', label: 'Out for Delivery' },
  delivered:           { cls: 'status-delivered',        label: 'Delivered' },
  cancelled:           { cls: 'status-cancelled',        label: 'Cancelled' },
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  originHub,
  onCancel,
}) {
  const statusInfo = STATUS_COLOURS[status] || { cls: 'status-cancelled', label: status };

  return (
    <article className="parcel-card">
      {/* Top row: tracking ID + express tag */}
      <div className="parcel-top">
        <span className="tracking">{trackingId}</span>
        {serviceType === 'express' && (
          <span className="express-tag">⚡ EXPRESS</span>
        )}
      </div>

      {/* Route */}
      <div className="parcel-route">
        <span className="city">{originHub || '—'}</span>
        <span className="arrow">→</span>
        <span className="city">{destinationCity}</span>
      </div>

      {/* Meta grid */}
      <div className="parcel-meta">
        <div className="meta-item">
          <span className="meta-label">Weight</span>
          <span className="meta-value">{weightKg} kg</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Service</span>
          <span className="meta-value">{serviceType}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Charge</span>
          <span className="meta-value charge">₹{charge}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Status</span>
          <span className={`status-pill ${statusInfo.cls}`}>{statusInfo.label}</span>
        </div>
      </div>

      {/* Footer: status badge + cancel button */}
      {status === 'booked' && (
        <div className="parcel-footer">
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>Parcel not yet picked up</span>
          <button
            type="button"
            className="btn-danger btn-sm"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
