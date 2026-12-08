const STATUS_COLOURS = {
  booked: '#1d4ed8',
  'in-transit': '#ea580c',
  'out-for-delivery': '#7e22ce',
  delivered: '#15803d',
  cancelled: '#6b7280'
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel
}) {
  return (
    <article className="parcel-card">
      <div className="parcel-top">
        <p className="tracking">{trackingId}</p>
        {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
      </div>
      <dl>
        <div>
          <dt>Destination</dt>
          <dd>{destinationCity}</dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd>{weightKg} kg</dd>
        </div>
        <div>
          <dt>Service</dt>
          <dd>{serviceType}</dd>
        </div>
        <div>
          <dt>Charge</dt>
          <dd>₹{charge}</dd>
        </div>
      </dl>
      <div className="parcel-actions">
        <span className="status-pill" style={{ backgroundColor: STATUS_COLOURS[status] || '#6b7280' }}>
          {status}
        </span>
        {status === 'booked' && (
          <button type="button" onClick={() => onCancel(trackingId)}>
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
