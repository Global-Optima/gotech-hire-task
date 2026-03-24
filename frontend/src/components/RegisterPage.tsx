import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthForm } from '../hooks/useAuthForm';
import { ROUTES } from '../constants';

export default function RegisterPage(): JSX.Element {
  const {
    username,
    password,
    loading,
    error,
    setUsername,
    setPassword,
    handleRegister,
    clearError,
  } = useAuthForm();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleRegister();
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <form 
        onSubmit={onSubmit} 
        style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '300px' }}
      >
        <h2>Register</h2>
        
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
          {loading ? 'Loading...' : 'Register'}
        </button>
        
        <Link to={ROUTES.LOGIN}>Already have an account? Login</Link>
      </form>
    </div>
  );
}
