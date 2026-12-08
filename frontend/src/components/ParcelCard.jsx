const statusColours = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey'
};

export default function ParcelCard({
  trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel,
  cancelling = false
}) {
  return (
    <article className="panel parcel-card">
      <div className="card-top">
        <h2>{destinationCity}</h2>
        <span className={`badge ${statusColours[status]}`}>{status.replaceAll('-', ' ')}</span>
      </div>
      <p className="tracking">{trackingId}</p>
      <dl className="parcel-details">
        <div><dt>Weight</dt><dd>{weightKg} kg</dd></div>
        <div><dt>Service</dt><dd>{serviceType === 'express' ? <span className="badge blue">EXPRESS</span> : 'Standard'}</dd></div>
        <div><dt>Charge</dt><dd>₹{charge}</dd></div>
      </dl>
      {status === 'booked' && (
        <button className="secondary cancel" type="button" disabled={cancelling} onClick={() => onCancel(trackingId)}>
          {cancelling ? 'Cancelling…' : 'Cancel parcel'}
        </button>
      )}
    </article>
  );
}
