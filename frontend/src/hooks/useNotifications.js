import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function useNotifications() {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);
  const [latest, setLatest] = useState(null);
  const socketRef = useRef(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications', { params: { limit: 1 } });
      setUnread(data.unread || 0);
    } catch {
      /* ignore background count errors */
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!user) return undefined;
    const socket = io({ transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    socket.on('connect', () => socket.emit('auth', { userId: user._id }));
    socket.on('notification', (notification) => {
      setUnread((count) => count + 1);
      setLatest(notification);
      toast(notification.title, { icon: '🔔' });
    });
    return () => socket.disconnect();
  }, [user]);

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    setUnread(0);
  };

  return { unread, latest, refresh, markAllRead, setUnread };
}
