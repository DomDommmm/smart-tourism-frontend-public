import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { getAuthToken } from '../utils/api';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState('');
  const [authRevision, setAuthRevision] = useState(0);

  useEffect(() => {
    const syncAuthSession = () => {
      setAuthRevision((current) => current + 1);
    };

    window.addEventListener('smartplace:user-updated', syncAuthSession);
    window.addEventListener('storage', syncAuthSession);

    return () => {
      window.removeEventListener('smartplace:user-updated', syncAuthSession);
      window.removeEventListener('storage', syncAuthSession);
    };
  }, []);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      const resetSocketTimer = window.setTimeout(() => {
        setSocket(null);
        setIsConnected(false);
        setConnectionError('');
      }, 0);

      return () => window.clearTimeout(resetSocketTimer);
    }

    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
    const socketUrl = import.meta.env.VITE_SOCKET_URL || apiBaseUrl.replace(/\/api\/?$/, '');

    const newSocket = io(socketUrl, {
      auth: { token },
      autoConnect: true,
      reconnection: true,
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      setConnectionError('');
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      setIsConnected(false);
      setConnectionError(error?.message || 'Socket connection failed');
    });

    const socketStateTimer = window.setTimeout(() => {
      setSocket(newSocket);
    }, 0);

    return () => {
      window.clearTimeout(socketStateTimer);
      setSocket(null);
      setIsConnected(false);
      newSocket.disconnect();
    };
  }, [authRevision]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, connectionError }}>
      {children}
    </SocketContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSocket = () => useContext(SocketContext);
