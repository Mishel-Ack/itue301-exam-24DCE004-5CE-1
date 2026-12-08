import { useState } from 'react';
import { API_URL } from '../api';
import { useAuth } from '../context/AuthContext';

export default function AgentPanel() {
  const { token } = useAuth();
  const [parcelId, setParcelId] = useState('');
  const [status, setStatus] = useState('in-transit');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/v1/parcels/${parcelId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const body = await response.json();
      if (!response.ok) {
        const text = Array.isArray(body.message) ? body.message.join(', ') : body.message;
        throw new Error(text || 'Update failed');
      }
      setMessage(`${body.data.trackingId} is now ${body.data.status}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="panel">
      <p className="eyebrow">Hub floor</p>
      <h1>Agent Panel</h1>
      <p>Status updates</p>
      <form onSubmit={handleSubmit} className="book-form">
        <label>
          Parcel id
          <input value={parcelId} onChange={(event) => setParcelId(event.target.value)} required />
        </label>
        <label>
          Next status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="in-transit">in-transit</option>
            <option value="out-for-delivery">out-for-delivery</option>
            <option value="delivered">delivered</option>
          </select>
        </label>
        {message && <p className="success">{message}</p>}
        {error && <p className="form-error">{error}</p>}
        <button type="submit">Update status</button>
      </form>
    </section>
  );
}
