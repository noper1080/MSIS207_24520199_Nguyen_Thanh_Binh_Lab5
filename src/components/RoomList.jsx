import { useAppDispatch } from '../context/AppProvider.jsx';
import { ROOMS } from '../lib/rooms.js';
import styles from './RoomList.module.css';

/**
 * Room switcher. Switching dispatches SET_ROOM (clears messages); useRealtimeRoom re-subscribes on roomId.
 * @param {{ activeRoom: string }} props
 */
export function RoomList({ activeRoom }) {
  const dispatch = useAppDispatch();

  return (
    <nav aria-label="Chat rooms">
      <ul className={styles.list}>
        {ROOMS.map((room) => (
          <li key={room.id}>
            <button
              type="button"
              className={styles.button}
              aria-pressed={room.id === activeRoom}
              onClick={() => {
                if (room.id !== activeRoom) dispatch({ type: 'SET_ROOM', payload: room.id });
              }}
            >
              {room.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
