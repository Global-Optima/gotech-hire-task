import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { CONNECTION_STATUS } from '../constants';

export default function Header(): JSX.Element {
  const { user, logout } = useAuth();
  const { connectionStatus } = useSocket();

  const isConnected = connectionStatus === CONNECTION_STATUS.CONNECTED;

  return (
    <div style={{ marginBottom: '15px', paddingBottom: '10px', borderBottom: '1px solid #ddd' }}>
      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>
        {user?.username || 'Loading...'}
      </div>
      <div style={{ 
        fontSize: '12px', 
        color: isConnected ? 'green' : 'gray', 
        marginBottom: '8px' 
      }}>
        {isConnected ? 'Connected' : 'Disconnected'}
      </div>
      <button
        onClick={logout}
        style={{ fontSize: '12px', padding: '4px 8px', cursor: 'pointer', width: '100%' }}
      >
        Logout
      </button>
    </div>
  );
}
