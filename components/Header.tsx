import React from 'react';
import { ConnectionState } from '../types';

interface HeaderProps {
  connectionState: ConnectionState;
}

const Header: React.FC<HeaderProps> = ({ connectionState }) => {
  const statusColor = {
    [ConnectionState.Idle]: 'text-gray-400',
    [ConnectionState.Connecting]: 'text-yellow-400',
    [ConnectionState.Connected]: 'text-green-400',
    [ConnectionState.Disconnecting]: 'text-yellow-400',
    [ConnectionState.Error]: 'text-red-400',
  }[connectionState];

  return (
    <header className="bg-[#202c33] p-3 flex items-center shadow-md z-10">
      <div className="w-12 h-12 rounded-full bg-gray-500 flex items-center justify-center mr-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
        </svg>
      </div>
      <div>
        <h1 className="text-lg font-medium text-white">Voice Assistant</h1>
        <p className={`text-sm ${statusColor} transition-colors duration-300`}>{connectionState}</p>
      </div>
    </header>
  );
};

export default Header;