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

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleLogin(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password })
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message || 'Login failed');
      }
      login({ customer: body.customer, token: body.token, role: body.customer.role });
      navigate(body.customer.role === 'agent' ? '/agent' : '/my-parcels');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          phone: form.phone,
          role: 'admin'
        })
      });
      const body = await response.json();
      if (!response.ok) {
        const message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
        throw new Error(message || 'Registration failed');
      }

      const loginResponse = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password })
      });
      const loginBody = await loginResponse.json();
      if (!loginResponse.ok) {
        throw new Error('Account created. Please log in.');
      }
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
      <section className="panel narrow">
        <h1>You are already signed in</h1>
        <button type="button" onClick={() => navigate(role === 'agent' ? '/agent' : '/my-parcels')}>
          Continue
        </button>
      </section>
    );
  }

  return (
    <section className="panel narrow">
      <p className="eyebrow">SwiftParcel desk</p>
      <h1>{mode === 'login' ? 'Sign in' : 'Create a customer account'}</h1>
      <div className="mode-switch">
        <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
          Login
        </button>
        <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>
          Register
        </button>
      </div>
      <form onSubmit={mode === 'login' ? handleLogin : handleRegister}>
        {mode === 'register' && (
          <>
            <label>
              Name
              <input name="name" value={form.name} onChange={update} required />
            </label>
            <label>
              Phone
              <input name="phone" value={form.phone} onChange={update} />
            </label>
          </>
        )}
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={update} required />
        </label>
        <label>
          Password
          <input name="password" type="password" value={form.password} onChange={update} required />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Register'}</button>
      </form>
      <p className="hint">Seeded customer: customer@swiftparcel.test / Customer@123. Agent: agent@swiftparcel.test / Agent@123.</p>
    </section>
  );
}
