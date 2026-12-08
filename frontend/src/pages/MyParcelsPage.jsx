import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const statuses = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cancelling, setCancelling] = useState({});
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadParcels() {
      try {
        const { parcels } = await api('/parcels/my', { token, signal: controller.signal });
        setParcels(parcels);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.status === 401) logout();
        else setError('Unable to load your parcels. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadParcels();
    return () => controller.abort();
  }, [token, logout]);

  async function cancelParcel(trackingId) {
    setCancelError('');
    setCancelling(current => ({ ...current, [trackingId]: true }));

    try {
      const { parcel } = await api(`/parcels/${encodeURIComponent(trackingId)}/cancel`, {
        method: 'PATCH', token
      });
      setParcels(current => current.map(item => item.trackingId === trackingId ? parcel : item));
    } catch (error) {
      if (error.status === 401) logout();
      else setCancelError(error.message);
    } finally {
      setCancelling(current => ({ ...current, [trackingId]: false }));
    }
  }

  const visibleParcels = statusFilter === 'all' ? parcels : parcels.filter(parcel => parcel.status === statusFilter);

  return (
    <section>
      <div className="page-heading">
        <div><h1>My parcels</h1><p className="intro">Track and manage your shipments.</p></div>
        <label className="status-filter">Filter by status
          <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
            <option value="all">All</option>
            {statuses.map(status => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
      </div>
      {loading && <p role="status">Loading your parcels…</p>}
      {error && <p className="message error" role="alert">{error}</p>}
      {cancelError && <p className="message error" role="alert">{cancelError}</p>}
      {!loading && !error && visibleParcels.length === 0 && (
        <div className="panel empty">
          {parcels.length === 0 ? <>You have no parcels yet. <Link to="/book">Book a parcel</Link></> : 'No parcels match this status.'}
        </div>
      )}
      <div className="parcel-grid">
        {visibleParcels.map(parcel => (
          <ParcelCard key={parcel._id} {...parcel} onCancel={cancelParcel} cancelling={cancelling[parcel.trackingId]} />
        ))}
      </div>
    </section>
  );
}
