import { useEffect, useRef, useState } from 'react';
import { useAppState } from '../context/AppProvider.jsx';
import { useAuthUser } from '../hooks/useAuthUser.js';
import { useRealtimeRoom } from '../hooks/useRealtimeRoom.js';
import { postChatMessage } from '../lib/api.js';
import { apiErrorMessage } from '../lib/apiError.js';
import { auth, signInWithGoogle, signOutUser } from '../lib/firebase.js';
import { roomLabel } from '../lib/rooms.js';
import { RoomList } from './RoomList.jsx';
import styles from './ChatPanel.module.css';

const IGNORED_SIGN_IN_ERRORS = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

/** Leaf state consumer: room messages arrive over one Pusher socket; sending needs Google sign-in. */
export function ChatPanel() {
  const { activeRoom, messages } = useAppState();
  useRealtimeRoom(activeRoom);
  const user = useAuthUser();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const controllerRef = useRef(null);

  // Abort an in-flight send when the panel unmounts.
  useEffect(() => () => controllerRef.current?.abort(), []);

  async function handleSignIn() {
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      if (!IGNORED_SIGN_IN_ERRORS.includes(err.code)) setError('Sign-in failed. Please try again.');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setIsSending(true);
    setError('');
    try {
      // Fresh token per request; never stored.
      const token = await auth.currentUser.getIdToken();
      await postChatMessage({ roomId: activeRoom, text: trimmed }, token, controller.signal);
      setText('');
    } catch (err) {
      if (err.name !== 'AbortError') setError(apiErrorMessage(err, 'send the message'));
    } finally {
      if (!controller.signal.aborted) setIsSending(false);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="chat-heading">
      <h2 id="chat-heading">Support chat</h2>
      <div className={styles.account}>
        {user ? (
          <>
            <p>Signed in as {user.displayName ?? user.email}</p>
            <button type="button" className={styles.button} onClick={signOutUser}>
              Sign out
            </button>
          </>
        ) : (
          <button type="button" className={styles.button} onClick={handleSignIn}>
            Sign in with Google
          </button>
        )}
      </div>

      <RoomList activeRoom={activeRoom} />
      <h3>Room: {roomLabel(activeRoom)}</h3>

      {messages.length === 0 && <p className={styles.empty}>No new messages in {roomLabel(activeRoom)} yet.</p>}
      {/* Persistent live region: mounted before any message arrives. */}
      <ol className={styles.messages} aria-live="polite" aria-label={`Messages in ${roomLabel(activeRoom)}`}>
        {messages.map((message) => (
          <li key={message._id} className={styles.message}>
            <p className={styles.meta}>
              <strong>{message.senderName}</strong>{' '}
              <time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString()}</time>
            </p>
            <p>{message.text}</p>
          </li>
        ))}
      </ol>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {user && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <label htmlFor="chat-input">Message</label>
          <input
            id="chat-input"
            className={styles.input}
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={500}
            autoComplete="off"
            required
          />
          <button type="submit" className={styles.button} disabled={isSending}>
            Send
          </button>
        </form>
      )}
    </section>
  );
}
