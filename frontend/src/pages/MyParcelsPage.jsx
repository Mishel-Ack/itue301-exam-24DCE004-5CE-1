import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const FILTERS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadParcels() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (!response.ok) {
          throw new Error('load failed');
        }
        const body = await response.json();
        if (!ignore) {
          setParcels(body.data || []);
        }
      } catch {
        if (!ignore) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadParcels();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  async function handleCancel(trackingId) {
    const parcel = parcels.find((item) => item.trackingId === trackingId);
    if (!parcel) return;
    setActionError('');
    try {
      const response = await fetch(`${API_URL}/api/v1/parcels/${parcel._id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const body = await response.json();
      if (!response.ok) {
        const message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
        throw new Error(message || 'Cancel failed');
      }
      setParcels((current) =>
        current.map((item) =>
          item.trackingId === trackingId ? { ...item, ...body.data, originHubId: item.originHubId } : item
        )
      );
    } catch (err) {
      setActionError(err.message);
    }
  }

  const visibleParcels = statusFilter === 'All' ? parcels : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section>
      <div className="page-head">
        <div>
          <p className="eyebrow">Your consignments</p>
          <h1>My parcels</h1>
        </div>
        <label className="filter">
          Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            {FILTERS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
      </div>
      {loading && <p className="loading">Loading your parcels…</p>}
      {error && <p className="form-error">{error}</p>}
      {actionError && <p className="form-error">{actionError}</p>}
      {!loading && !error && visibleParcels.length === 0 && <p>No parcels to show.</p>}
      <div className="card-grid">
        {!loading && !error && visibleParcels.map((parcel) => (
          <ParcelCard
            key={parcel._id}
            trackingId={parcel.trackingId}
            destinationCity={parcel.destinationCity}
            weightKg={parcel.weightKg}
            serviceType={parcel.serviceType}
            status={parcel.status}
            charge={parcel.charge}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </section>
  );
}
