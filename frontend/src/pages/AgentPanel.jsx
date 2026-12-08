import { useEffect, useState } from 'react';
import { API_URL } from '../api';
import { useAuth } from '../context/AuthContext';

const NEXT_STATUS = {
  'booked':           'in-transit',
  'in-transit':       'out-for-delivery',
  'out-for-delivery': 'delivered',
};

export default function AgentPanel() {
  const { token } = useAuth();

  // Status update
  const [parcelId, setParcelId] = useState('');
  const [message,  setMessage]  = useState('');
  const [updateError, setUpdateError] = useState('');
  const [updating, setUpdating] = useState(false);

  // Hubs
  const [hubs,        setHubs]        = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [togglingHub, setTogglingHub] = useState('');

  useEffect(() => {
    async function loadHubs() {
      try {
        const res  = await fetch(`${API_URL}/api/v1/hubs`);
        const body = await res.json();
        if (res.ok) setHubs(body.data || []);
      } catch { /* silent */ } finally {
        setHubsLoading(false);
      }
    }
    loadHubs();
  }, []);

  async function handleStatusUpdate(e) {
    e.preventDefault();
    setMessage(''); setUpdateError(''); setUpdating(true);
    try {
      // First get the parcel to find current status
      // We use the parcelId as MongoDB _id
      const statusOptions = ['in-transit', 'out-for-delivery', 'delivered'];
      // Try each possible next status
      let succeeded = false;
      for (const nextStatus of statusOptions) {
        const res = await fetch(`${API_URL}/api/v1/parcels/${parcelId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ status: nextStatus }),
        });
        const body = await res.json();
        if (res.ok) {
          setMessage(`✅ ${body.data.trackingId} → ${body.data.status}`);
          succeeded = true;
          break;
        }
        if (res.status !== 400) {
          throw new Error(Array.isArray(body.message) ? body.message.join(', ') : body.message);
        }
      }
      if (!succeeded) setUpdateError('Could not advance status. Parcel may already be delivered or cancelled.');
    } catch (err) {
      setUpdateError(err.message);
    } finally {
      setUpdating(false);
    }
  }

  async function toggleHub(hubId) {
    setTogglingHub(hubId);
    try {
      const res  = await fetch(`${API_URL}/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (res.ok) {
        setHubs(cur => cur.map(h => h._id === hubId ? body.data : h));
      }
    } catch { /* silent */ } finally {
      setTogglingHub('');
    }
  }

  return (
    <section>
      <p className="eyebrow">Operations centre</p>
      <h1>🛠 Agent Panel</h1>

      <div className="agent-grid">

        {/* ── Status updater ── */}
        <div className="panel">
          <p className="agent-section-title">Advance Parcel Status</p>
          <p className="text-muted" style={{ marginBottom: '1rem' }}>
            Paste a parcel's MongoDB ID to move it one step forward in the delivery flow.
          </p>
          <form onSubmit={handleStatusUpdate} className="book-form">
            <label>
              Parcel ID (MongoDB _id)
              <input
                value={parcelId}
                onChange={e => setParcelId(e.target.value)}
                placeholder="6682a1b2c3d4e5f678901234"
                required
              />
            </label>
            {message      && <div className="success-box"><span>✅</span><span>{message}</span></div>}
            {updateError  && <p className="form-error">⚠ {updateError}</p>}
            <button type="submit" disabled={updating || !parcelId.trim()}>
              {updating ? '⏳ Updating…' : '→ Advance Status'}
            </button>
          </form>

          <div className="divider" />
          <p className="agent-section-title" style={{ marginTop: 0 }}>Delivery Flow</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            {['booked', 'in-transit', 'out-for-delivery', 'delivered'].map((s, i, arr) => (
              <span key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span className={`status-pill status-${s}`}>{s}</span>
                {i < arr.length - 1 && <span style={{ color: 'var(--muted)' }}>→</span>}
              </span>
            ))}
          </div>
        </div>

        {/* ── Hub management ── */}
        <div className="panel">
          <p className="agent-section-title">Hub Management</p>
          {hubsLoading && (
            <div className="loading-wrap" style={{ padding: '1rem 0' }}>
              <div className="spinner" />
            </div>
          )}
          <div className="hub-grid" style={{ gridTemplateColumns: '1fr' }}>
            {hubs.map(hub => (
              <div key={hub._id} className={`hub-card ${hub.isOperational ? 'operational' : 'closed'}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div className="hub-name">{hub.name}</div>
                    <div className="hub-city">{hub.city}</div>
                    <div className="hub-pin">{hub.pincode}</div>
                  </div>
                  <button
                    type="button"
                    className={hub.isOperational ? 'btn-danger btn-sm' : 'btn-sm'}
                    style={!hub.isOperational ? { background: 'linear-gradient(135deg,var(--teal-mid),var(--teal-dark))' } : {}}
                    onClick={() => toggleHub(hub._id)}
                    disabled={togglingHub === hub._id}
                  >
                    {togglingHub === hub._id ? '⏳' : hub.isOperational ? 'Close' : 'Open'}
                  </button>
                </div>
                <span className={`hub-status-badge ${hub.isOperational ? 'open' : 'closed'}`}>
                  {hub.isOperational ? '● Operational' : '● Closed'}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
