import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthForm } from '../hooks/useAuthForm';
import { ROUTES } from '../constants';

export default function LoginPage(): JSX.Element {
  const {
    username,
    password,
    loading,
    error,
    setUsername,
    setPassword,
    handleLogin,
    clearError,
  } = useAuthForm();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleLogin();
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <form 
        onSubmit={onSubmit} 
        style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '300px' }}
      >
        <h2>Login</h2>
        
        {error && (
          <div style={{ color: 'red', fontSize: '14px', padding: '8px', backgroundColor: '#fee', borderRadius: '4px' }}>
            {error}
          </div>
        )}
        
        <input
          placeholder="Username"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            clearError();
          }}
          style={{ padding: '8px', fontSize: '16px' }}
          disabled={loading}
        />
        
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearError();
          }}
          style={{ padding: '8px', fontSize: '16px' }}
          disabled={loading}
        />
        
        <button 
          type="submit" 
          style={{ padding: '10px', fontSize: '16px', cursor: loading ? 'not-allowed' : 'pointer' }}
          disabled={loading}
        >
          {loading ? 'Loading...' : 'Login'}
        </button>
        
        <Link to={ROUTES.REGISTER}>Don't have an account? Register</Link>
      </form>
    </div>
  );
}
