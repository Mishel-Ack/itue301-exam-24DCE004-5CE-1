import { useEffect, useState } from 'react';
import { API_URL } from '../api';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [trackingId, setTrackingId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const estimate = Math.round((50 + 20 * (Number(weightKg) || 0)) * (serviceType === 'express' ? 1.5 : 1));

  useEffect(() => {
    let ignore = false;
    async function loadHubs() {
      try {
        const response = await fetch(`${API_URL}/api/v1/hubs`);
        const body = await response.json();
        if (!ignore && response.ok) {
          setHubs(body.data || []);
        }
      } catch {
        if (!ignore) setError('Could not load hubs.');
      }
    }
    loadHubs();
    return () => {
      ignore = true;
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setTrackingId('');
    try {
      const response = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType
        })
      });
      const body = await response.json();
      if (response.status === 401) {
        throw new Error('Your session has expired. Please log in again.');
      }
      if (!response.ok) {
        const message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
        throw new Error(message || 'Booking failed');
      }
      setTrackingId(body.data.trackingId);
      setDestinationCity('');
      setWeightKg('');
      setServiceType('standard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <p className="eyebrow">New consignment</p>
      <h1>Book a parcel</h1>
      <form onSubmit={handleSubmit} className="book-form">
        <label>
          Origin hub
          <select value={originHubId} onChange={(event) => setOriginHubId(event.target.value)} required>
            <option value="">Select a hub</option>
            {hubs.map((hub) => (
              <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                {hub.name} — {hub.city} ({hub.pincode}){hub.isOperational ? '' : ' — closed'}
              </option>
            ))}
          </select>
        </label>
        <label>
          Destination city
          <input value={destinationCity} onChange={(event) => setDestinationCity(event.target.value)} required />
        </label>
        <label>
          Weight (kg)
          <input
            type="number"
            min="0.1"
            max="30"
            step="0.1"
            value={weightKg}
            onChange={(event) => setWeightKg(event.target.value)}
            required
          />
        </label>
        <label>
          Service type
          <select value={serviceType} onChange={(event) => setServiceType(event.target.value)}>
            <option value="standard">standard</option>
            <option value="express">express</option>
          </select>
        </label>
        <p className="estimate">Estimated charge: ₹{estimate}</p>
        {error && <p className="form-error">{error}</p>}
        {trackingId && <p className="success">Parcel booked. Tracking ID: {trackingId}</p>}
        <button type="submit" disabled={busy}>{busy ? 'Booking…' : 'Book parcel'}</button>
      </form>
    </section>
  );
}
