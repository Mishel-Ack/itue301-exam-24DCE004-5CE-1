import { createContext, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

function readStoredCustomer() {
  try {
    const raw = localStorage.getItem('sp_customer');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(readStoredCustomer);
  const [token, setToken] = useState(() => localStorage.getItem('sp_token') || '');
  const [role, setRole] = useState(() => localStorage.getItem('sp_role') || '');

  const value = useMemo(() => {
    function login({ customer: nextCustomer, token: nextToken, role: nextRole }) {
      const resolvedRole = nextRole || nextCustomer?.role || '';
      setCustomer(nextCustomer);
      setToken(nextToken);
      setRole(resolvedRole);
      localStorage.setItem('sp_customer', JSON.stringify(nextCustomer));
      localStorage.setItem('sp_token', nextToken);
      localStorage.setItem('sp_role', resolvedRole);
    }

    function logout() {
      setCustomer(null);
      setToken('');
      setRole('');
      localStorage.removeItem('sp_customer');
      localStorage.removeItem('sp_token');
      localStorage.removeItem('sp_role');
    }

    return { customer, token, role, login, logout };
  }, [customer, token, role]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
