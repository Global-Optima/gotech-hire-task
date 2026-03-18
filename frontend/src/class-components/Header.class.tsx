import React from 'react';

interface Props {
  username: string;
  isConnected: boolean;
  onLogout: () => void;
}

// Converted to functional component to match the rest of the codebase
export default function Header({ username, onLogout, isConnected }: Props) {
  const statusText = isConnected ? 'Connected' : 'Disconnected';
  const statusColor = isConnected ? 'green' : 'gray';

  return (
    <div style={{ marginBottom: '15px', paddingBottom: '10px', borderBottom: '1px solid #ddd' }}>
      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>{username || 'Loading...'}</div>
      <div style={{ fontSize: '12px', color: statusColor, marginBottom: '8px' }}>
        {statusText}
      </div>
      <button
        onClick={onLogout}
        style={{ fontSize: '12px', padding: '4px 8px', cursor: 'pointer', width: '100%' }}
      >
        Logout
      </button>
    </div>
  );
}
