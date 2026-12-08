import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trackingId, setTrackingId] = useState('');

  const estimatedCharge = Math.round((50 + 20 * Number(weightKg)) *
    (serviceType === 'express' ? 1.5 : 1));

  useEffect(() => {
    const controller = new AbortController();

    async function loadHubs() {
      try {
        const { hubs } = await api('/hubs', { signal: controller.signal });
        setHubs(hubs);
      } catch {
        if (!controller.signal.aborted) setHubsError('Unable to load hubs. Please refresh and try again.');
      } finally {
        if (!controller.signal.aborted) setHubsLoading(false);
      }
    }

    loadHubs();
    return () => controller.abort();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setTrackingId('');

    try {
      const data = await api('/parcels', {
        method: 'POST', token,
        body: { originHubId, destinationCity: destinationCity.trim(), weightKg: Number(weightKg), serviceType }
      });
      setTrackingId(data.trackingId);
      setOriginHubId('');
      setDestinationCity('');
      setWeightKg('');
      setServiceType('standard');
    } catch (error) {
      if (error.status === 401) logout();
      else setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  const hasOperationalHub = hubs.some(hub => hub.isOperational);

  return (
    <section className="book-section">
      <h1>Book a parcel</h1>
      <p className="intro">Choose a pickup hub and enter your shipment details.</p>
      <form className="panel booking-form" onSubmit={handleSubmit}>
        <label>Origin hub
          <select required value={originHubId} disabled={hubsLoading || !hasOperationalHub} onChange={event => setOriginHubId(event.target.value)}>
            <option value="">{hubsLoading ? 'Loading hubs…' : 'Select a hub'}</option>
            {hubs.map(hub => (
              <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                {hub.name} · {hub.city}{hub.isOperational ? '' : ' (unavailable)'}
              </option>
            ))}
          </select>
        </label>
        {hubsError && <p className="message error" role="alert">{hubsError}</p>}
        {!hubsLoading && !hubsError && !hasOperationalHub && <p role="status">No operational hubs are available.</p>}
        <label>Destination city<input required value={destinationCity} onChange={event => setDestinationCity(event.target.value)} /></label>
        <div className="form-row">
          <label>Weight (kg)<input required type="number" min="0.1" max="30" step="any" value={weightKg} onChange={event => setWeightKg(event.target.value)} /></label>
          <label>Service type
            <select value={serviceType} onChange={event => setServiceType(event.target.value)}>
              <option value="standard">Standard</option>
              <option value="express">Express</option>
            </select>
          </label>
        </div>
        <div className="estimate"><span>Estimated charge</span><output>₹{estimatedCharge}</output></div>
        {error && <p className="message error" role="alert">{error}</p>}
        <button className="primary" disabled={loading || hubsLoading || !hasOperationalHub}>
          {loading ? 'Booking…' : 'Book parcel'}
        </button>
      </form>
      {trackingId && (
        <p className="message success" role="status">
          Parcel booked. Tracking ID <strong>{trackingId}</strong>. <Link to="/my-parcels">View my parcels</Link>
        </p>
      )}
    </section>
  );
}
