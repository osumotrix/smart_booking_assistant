import React from 'react';
import { ConnectionState } from '../types';

interface MicButtonProps {
  connectionState: ConnectionState;
  onClick: () => void;
}

const MicIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8h-1a6 6 0 11-12 0H3a7.001 7.001 0 006 6.93V17H7v1h6v-1h-2v-2.07z" clipRule="evenodd" />
  </svg>
);

const StopIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 10h6v4H9z" />
    </svg>
);

const LoadingSpinner = () => (
    <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-white"></div>
);


const MicButton: React.FC<MicButtonProps> = ({ connectionState, onClick }) => {
  const isConnecting = connectionState === ConnectionState.Connecting || connectionState === ConnectionState.Disconnecting;
  const isConnected = connectionState === ConnectionState.Connected;

  const buttonClass = `
    w-16 h-16 rounded-full flex items-center justify-center text-white transition-all duration-300 ease-in-out
    focus:outline-none focus:ring-4 focus:ring-opacity-50
    ${isConnecting ? 'bg-yellow-500 cursor-not-allowed' : ''}
    ${isConnected ? 'bg-red-500 hover:bg-red-600 focus:ring-red-400 animate-pulse' : ''}
    ${!isConnected && !isConnecting ? 'bg-green-500 hover:bg-green-600 focus:ring-green-400' : ''}
  `;

  return (
    <div className="p-4 bg-[#111b21] flex justify-center">
      <button
        onClick={onClick}
        disabled={isConnecting}
        className={buttonClass}
        aria-label={isConnected ? 'Stop session' : 'Start session'}
      >
        {isConnecting ? <LoadingSpinner /> : (isConnected ? <StopIcon /> : <MicIcon />)}
      </button>
    </div>
  );
};

export default MicButton;
