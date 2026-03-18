import React, { useMemo } from 'react';

interface Props {
  username: string;
  isConnected: boolean;
  onLogout: () => void;
}

// Converted from class component to functional component
export default function Header({ username, isConnected, onLogout }: Props) {
  // Using useMemo instead of component state for derived value
  const statusText = useMemo(() => {
    return isConnected ? 'Connected' : 'Disconnected';
  }, [isConnected]);

  const statusColor = useMemo(() => {
    return isConnected ? 'green' : 'gray';
  }, [isConnected]);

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
