import { useEffect, useState } from 'react';
import { API_URL } from '../api';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token } = useAuth();
  const [hubs,            setHubs]            = useState([]);
  const [originHubId,     setOriginHubId]     = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg,        setWeightKg]        = useState('');
  const [serviceType,     setServiceType]     = useState('standard');
  const [trackingId,      setTrackingId]      = useState('');
  const [error,           setError]           = useState('');
  const [busy,            setBusy]            = useState(false);
  const [hubsLoading,     setHubsLoading]     = useState(true);

  // Derived estimate — not stored in state
  const estimate = Math.round(
    (50 + 20 * (Number(weightKg) || 0)) * (serviceType === 'express' ? 1.5 : 1)
  );

  useEffect(() => {
    let ignore = false;
    async function loadHubs() {
      try {
        const res  = await fetch(`${API_URL}/api/v1/hubs`);
        const body = await res.json();
        if (!ignore && res.ok) setHubs(body.data || []);
      } catch {
        if (!ignore) setError('Could not load hubs.');
      } finally {
        if (!ignore) setHubsLoading(false);
      }
    }
    loadHubs();
    return () => { ignore = true; };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true); setError(''); setTrackingId('');
    try {
      const res  = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ originHubId, destinationCity, weightKg: Number(weightKg), serviceType }),
      });
      const body = await res.json();
      if (res.status === 401) throw new Error('Session expired. Please log in again.');
      if (!res.ok) throw new Error(Array.isArray(body.message) ? body.message.join(', ') : body.message || 'Booking failed');
      setTrackingId(body.data.trackingId);
      setDestinationCity(''); setWeightKg(''); setServiceType('standard'); setOriginHubId('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const operationalHubs = hubs.filter(h => h.isOperational);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '1.5rem', alignItems: 'start' }}>

      {/* Form panel */}
      <div className="panel">
        <p className="eyebrow">New consignment</p>
        <h1>Book a Parcel</h1>

        {trackingId && (
          <div className="success-box" style={{ marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '1.5rem' }}>✅</span>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--ok)' }}>Parcel booked successfully!</div>
              <div className="success-id">{trackingId}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.2rem' }}>Save this tracking ID</div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="book-form">
          <label>
            Origin hub
            {hubsLoading ? (
              <select disabled><option>Loading hubs…</option></select>
            ) : (
              <select value={originHubId} onChange={e => setOriginHubId(e.target.value)} required>
                <option value="">— Select a hub —</option>
                {hubs.map(hub => (
                  <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                    {hub.isOperational ? '✅' : '❌'} {hub.name} — {hub.city} ({hub.pincode})
                    {!hub.isOperational ? ' [Closed]' : ''}
                  </option>
                ))}
              </select>
            )}
          </label>

          <label>
            Destination city
            <input
              placeholder="e.g. Delhi"
              value={destinationCity}
              onChange={e => setDestinationCity(e.target.value)}
              required
            />
          </label>

          <label>
            Weight (kg)
            <span className="hint">Between 0.1 kg and 30 kg</span>
            <input
              type="number"
              min="0.1" max="30" step="0.1"
              placeholder="e.g. 2.5"
              value={weightKg}
              onChange={e => setWeightKg(e.target.value)}
              required
            />
          </label>

          <label>
            Service type
            <select value={serviceType} onChange={e => setServiceType(e.target.value)}>
              <option value="standard">Standard — regular delivery</option>
              <option value="express">⚡ Express — faster, priority handling</option>
            </select>
          </label>

          {/* Live estimate */}
          <div className="estimate-box">
            <div>
              <div className="est-label">Estimated Charge</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                {serviceType === 'express' ? '(₹50 + ₹20×kg) × 1.5' : '₹50 + ₹20 × kg'}
              </div>
            </div>
            <div className="est-value">₹{estimate}</div>
          </div>

          {error && <p className="form-error">⚠ {error}</p>}

          <button type="submit" disabled={busy || !originHubId}>
            {busy ? '⏳ Booking…' : '📦 Confirm Booking'}
          </button>
        </form>
      </div>

      {/* Info sidebar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

        {/* Hubs overview */}
        <div className="panel" style={{ padding: '1.25rem' }}>
          <p className="agent-section-title">Available Hubs</p>
          {operationalHubs.length === 0 && !hubsLoading && (
            <p className="text-muted">No operational hubs available.</p>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {hubs.map(hub => (
              <div
                key={hub._id}
                className={`hub-card ${hub.isOperational ? 'operational' : 'closed'}`}
                style={{ padding: '0.75rem 0.9rem' }}
              >
                <div className="hub-name">{hub.name}</div>
                <div className="hub-city">{hub.city} · {hub.pincode}</div>
                <span className={`hub-status-badge ${hub.isOperational ? 'open' : 'closed'}`}>
                  {hub.isOperational ? '● Open' : '● Closed'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Charge guide */}
        <div className="panel" style={{ padding: '1.25rem' }}>
          <p className="agent-section-title">Charge Guide</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">1 kg standard</span>
              <strong>₹70</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">1 kg express</span>
              <strong>₹105</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">5 kg standard</span>
              <strong>₹150</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">5 kg express</span>
              <strong>₹225</strong>
            </div>
            <div className="divider" />
            <p className="text-muted" style={{ fontSize: '0.78rem' }}>
              Formula: (₹50 + ₹20×kg) × 1.5 for express
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
