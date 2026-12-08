import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, token, role } = useAuth();
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (token) return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');

    try {
      if (registering) {
        await api('/auth/register', {
          method: 'POST', body: { name, email, password, phone: phone || undefined }
        });
        setRegistering(false);
        setPassword('');
        setNotice('Account created. Log in to start booking parcels.');
      } else {
        await login(email, password);
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  function switchForm() {
    setRegistering(!registering);
    setPassword('');
    setError('');
    setNotice('');
  }

  return (
    <section className="panel auth-panel">
      <h1>{registering ? 'Create an account' : 'Log in'}</h1>
      <p className="intro">Book shipments and track your parcels with SwiftParcel.</p>
      <form onSubmit={handleSubmit}>
        {registering && (
          <>
            <label>Full name<input required autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label>
            <label>Phone (optional)<input type="tel" autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} /></label>
          </>
        )}
        <label>Email<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
        <label>Password<input required type="password" autoComplete={registering ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} /></label>
        {error && <p className="message error" role="alert">{error}</p>}
        {notice && <p className="message success" role="status">{notice}</p>}
        <button className="primary" disabled={loading}>
          {loading ? 'Please wait…' : registering ? 'Create account' : 'Log in'}
        </button>
      </form>
      <button className="text-button" type="button" disabled={loading} onClick={switchForm}>
        {registering ? 'Back to log in' : 'Create a customer account'}
      </button>
    </section>
  );
}
