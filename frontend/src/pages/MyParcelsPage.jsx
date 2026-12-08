import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const FILTERS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

const STATUS_DOT = {
  booked:             '#1d4ed8',
  'in-transit':       '#c2410c',
  'out-for-delivery': '#7e22ce',
  delivered:          '#15803d',
  cancelled:          '#64748b',
};

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels,      setParcels]      = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionError,  setActionError]  = useState('');

  useEffect(() => {
    let ignore = false;
    async function loadParcels() {
      setLoading(true); setError('');
      try {
        const res = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) { logout(); navigate('/'); return; }
        if (!res.ok) throw new Error('load failed');
        const body = await res.json();
        if (!ignore) setParcels(body.data || []);
      } catch {
        if (!ignore) setError('Unable to load your parcels. Please try again.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    loadParcels();
    return () => { ignore = true; };
  }, [token, logout, navigate]);

  async function handleCancel(trackingId) {
    const parcel = parcels.find(p => p.trackingId === trackingId);
    if (!parcel) return;
    setActionError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${parcel._id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { logout(); navigate('/'); return; }
      const body = await res.json();
      if (!res.ok) {
        throw new Error(Array.isArray(body.message) ? body.message.join(', ') : body.message || 'Cancel failed');
      }
      setParcels(cur => cur.map(p =>
        p.trackingId === trackingId ? { ...p, ...body.data, originHubId: p.originHubId } : p
      ));
    } catch (err) {
      setActionError(err.message);
    }
  }

  const visibleParcels = statusFilter === 'All'
    ? parcels
    : parcels.filter(p => p.status === statusFilter);

  // Stats for the strip
  const counts = FILTERS.slice(1).reduce((acc, s) => {
    acc[s] = parcels.filter(p => p.status === s).length;
    return acc;
  }, {});

  return (
    <section>
      {/* Page header */}
      <div className="page-head">
        <div>
          <p className="eyebrow">Your consignments</p>
          <h1>My Parcels</h1>
        </div>
        <a href="/book">
          <button type="button">+ Book New Parcel</button>
        </a>
      </div>

      {/* Stats strip */}
      {!loading && !error && parcels.length > 0 && (
        <div className="stats-strip">
          <div className="stat-chip" style={{ fontWeight: 700 }}>
            📦 {parcels.length} total
          </div>
          {Object.entries(counts).filter(([, v]) => v > 0).map(([status, count]) => (
            <div
              key={status}
              className="stat-chip"
              onClick={() => setStatusFilter(status)}
              style={{ cursor: 'pointer' }}
            >
              <span className="dot" style={{ background: STATUS_DOT[status] }} />
              {count} {status}
            </div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      {!loading && !error && parcels.length > 0 && (
        <div className="filter-bar" style={{ marginBottom: '1.25rem' }}>
          <span className="filter-label">Filter:</span>
          <div className="filter-tabs">
            {FILTERS.map(f => (
              <button
                key={f}
                type="button"
                className={`filter-tab ${statusFilter === f ? 'active' : ''}`}
                onClick={() => setStatusFilter(f)}
              >
                {f === 'All' ? `All (${parcels.length})` : f}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="loading-wrap">
          <div className="spinner" />
          <p>Loading your parcels…</p>
        </div>
      )}

      {/* Errors */}
      {error        && <p className="form-error">⚠ {error}</p>}
      {actionError  && <p className="form-error" style={{ marginTop: '0.5rem' }}>⚠ {actionError}</p>}

      {/* Empty state */}
      {!loading && !error && visibleParcels.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon">📭</span>
          <p>{statusFilter === 'All' ? 'No parcels booked yet.' : `No parcels with status "${statusFilter}".`}</p>
          {statusFilter === 'All' && (
            <button type="button" onClick={() => navigate('/book')}>Book your first parcel →</button>
          )}
        </div>
      )}

      {/* Card grid */}
      {!loading && !error && visibleParcels.length > 0 && (
        <div className="card-grid">
          {visibleParcels.map(parcel => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              originHub={parcel.originHubId?.name || parcel.originHubId?.city || '—'}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
