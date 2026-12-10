import { useEffect } from 'react';
import { useAppDispatch } from '../context/AppProvider.jsx';
import { acquirePusher, releasePusher } from '../lib/pusherClient.js';

/**
 * Subscribes to `room-<roomId>` and appends incoming messages to the reducer.
 * Deps are exactly [roomId, dispatch]: new messages never tear down the socket, and a room switch
 * only swaps the channel on the one shared WebSocket.
 * @param {string} roomId
 */
export function useRealtimeRoom(roomId) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const channelName = `room-${roomId}`;
    const pusher = acquirePusher();
    const channel = pusher.subscribe(channelName);
    channel.bind('chat-message', (data) => {
      dispatch({ type: 'APPEND_MESSAGE', payload: data });
    });

    // Full teardown, in order: handlers, channel, then the socket once no room uses it.
    return () => {
      channel.unbind_all();
      pusher.unsubscribe(channelName);
      releasePusher();
    };
  }, [roomId, dispatch]);
}
