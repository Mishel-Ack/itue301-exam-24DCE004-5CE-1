import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, token, role } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function update(e) {
    setForm(c => ({ ...c, [e.target.name]: e.target.value }));
  }

  async function handleLogin(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const res  = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Login failed');
      login({ customer: body.customer, token: body.token, role: body.customer.role });
      navigate(body.customer.role === 'agent' ? '/agent' : '/my-parcels');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const res  = await fetch(`${API_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password, phone: form.phone }),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(Array.isArray(body.message) ? body.message.join(', ') : body.message || 'Registration failed');
      }
      // Auto-login after registration
      const loginRes  = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const loginBody = await loginRes.json();
      if (!loginRes.ok) throw new Error('Account created. Please log in.');
      login({ customer: loginBody.customer, token: loginBody.token, role: loginBody.customer.role });
      navigate('/my-parcels');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (token) {
    return (
      <section className="panel narrow" style={{ marginTop: '3rem' }}>
        <p className="eyebrow">Already signed in</p>
        <h1>Welcome back 👋</h1>
        <button onClick={() => navigate(role === 'agent' ? '/agent' : '/my-parcels')}>
          Continue →
        </button>
      </section>
    );
  }

  return (
    <div className="login-wrap">
      {/* Hero side */}
      <div className="login-hero">
        <p className="eyebrow">SwiftParcel Platform</p>
        <h2>Ship smarter,<br /><span>track faster.</span></h2>
        <p>Book parcels, get live status updates, and manage deliveries — all in one place.</p>
        <ul className="feature-list">
          <li>
            <span className="feat-icon">📦</span>
            Book a parcel in under 60 seconds
          </li>
          <li>
            <span className="feat-icon">📍</span>
            Real-time status from hub to door
          </li>
          <li>
            <span className="feat-icon">⚡</span>
            Express delivery for urgent shipments
          </li>
          <li>
            <span className="feat-icon">🔒</span>
            Secure JWT-based authentication
          </li>
        </ul>
      </div>

      {/* Form side */}
      <div className="panel" style={{ alignSelf: 'center' }}>
        <p className="eyebrow">Get started</p>
        <h1 style={{ fontSize: '1.4rem' }}>
          {mode === 'login' ? 'Sign in to your account' : 'Create a customer account'}
        </h1>

        <div className="mode-switch">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
            Sign In
          </button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>
            Register
          </button>
        </div>

        <form onSubmit={mode === 'login' ? handleLogin : handleRegister}>
          {mode === 'register' && (
            <>
              <label>
                Full name
                <input name="name" placeholder="Asha Patel" value={form.name} onChange={update} required />
              </label>
              <label>
                Phone <span className="hint">(optional)</span>
                <input name="phone" placeholder="9123456780" value={form.phone} onChange={update} />
              </label>
            </>
          )}
          <label>
            Email address
            <input name="email" type="email" placeholder="you@example.com" value={form.email} onChange={update} required />
          </label>
          <label>
            Password
            <input name="password" type="password" placeholder="••••••••" value={form.password} onChange={update} required />
          </label>

          {error && <p className="form-error">⚠ {error}</p>}

          <button type="submit" disabled={busy} style={{ marginTop: '0.25rem' }}>
            {busy ? '⏳ Please wait…' : mode === 'login' ? '→ Sign In' : '→ Create Account'}
          </button>
        </form>

        <div className="divider" />
        <p className="text-muted">
          <strong>Demo:</strong> customer@swiftparcel.test / Customer@123
        </p>
        <p className="text-muted" style={{ marginTop: '0.25rem' }}>
          <strong>Agent:</strong> agent@swiftparcel.test / Agent@123
        </p>
      </div>
    </div>
  );
}
