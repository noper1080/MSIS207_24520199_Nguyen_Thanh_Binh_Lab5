import { useEffect } from 'react';
import Pusher from 'pusher-js';
import { useAppDispatch } from '../context/AppProvider.jsx';

/**
 * Subscribes to `room-<roomId>` and appends incoming messages to the reducer.
 * Deps are exactly [roomId, dispatch]: new messages never tear down the socket.
 * @param {string} roomId
 */
export function useRealtimeRoom(roomId) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const channelName = `room-${roomId}`;
    const pusher = new Pusher(import.meta.env.VITE_PUSHER_KEY, {
      cluster: import.meta.env.VITE_PUSHER_CLUSTER,
    });
    const channel = pusher.subscribe(channelName);
    channel.bind('chat-message', (data) => {
      dispatch({ type: 'APPEND_MESSAGE', payload: data });
    });

    // Full teardown, in order, so no socket or handler outlives this room.
    return () => {
      channel.unbind_all();
      pusher.unsubscribe(channelName);
      pusher.disconnect();
    };
  }, [roomId, dispatch]);
}
