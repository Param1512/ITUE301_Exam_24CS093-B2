import { createContext, useCallback, useContext, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);
const sessionKey = 'swiftparcel-session';

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(sessionKey));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  async function login(email, password) {
    const { customer, token } = await api('/auth/login', {
      method: 'POST', body: { email, password }
    });
    localStorage.setItem(sessionKey, JSON.stringify({ customer, token }));
    setSession({ customer, token });
    return customer;
  }

  const logout = useCallback(() => {
    localStorage.removeItem(sessionKey);
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      customer: session?.customer,
      token: session?.token,
      role: session?.customer?.role,
      login,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// The provider and its hook share the same context.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
