import { useEffect, useRef, useState } from 'react';
import { useAppState } from '../context/AppProvider.jsx';
import { useAuthUser } from '../hooks/useAuthUser.js';
import { useRealtimeRoom } from '../hooks/useRealtimeRoom.js';
import { postChatMessage } from '../lib/api.js';
import { apiErrorMessage } from '../lib/apiError.js';
import { auth, signInWithGoogle, signOutUser } from '../lib/firebase.js';
import { roomLabel } from '../lib/rooms.js';
import { RoomList } from './RoomList.jsx';
import '../styles/ChatWorkspace.css';

const IGNORED_SIGN_IN_ERRORS = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

/**
 * Multi-room chat. Leaf state consumer: room messages arrive over one shared Pusher socket; sending needs Google sign-in.
 * Layout is driven by its own width (@container): rooms sidebar >= 600px, rooms drawer below.
 */
export function ChatWorkspace() {
  const { activeRoom, messages } = useAppState();
  useRealtimeRoom(activeRoom);
  const user = useAuthUser();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const controllerRef = useRef(null);
  const label = roomLabel(activeRoom);

  // Abort an in-flight send when the workspace unmounts.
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
    <section className="chat-workspace" aria-labelledby="chat-heading">
      <h2 id="chat-heading">Support chat</h2>
      <div className="chat-account">
        {user ? (
          <>
            <p>Signed in as {user.displayName ?? user.email}</p>
            <button type="button" className="chat-button" onClick={signOutUser}>
              Sign out
            </button>
          </>
        ) : (
          <button type="button" className="chat-button" onClick={handleSignIn}>
            Sign in with Google
          </button>
        )}
      </div>

      <div className="chat-layout">
        {/* Disclosure: the state lives on the button (aria-expanded + aria-controls), never on the panel. */}
        <button
          type="button"
          className="chat-button drawer-toggle"
          aria-expanded={isDrawerOpen}
          aria-controls="chat-rooms"
          onClick={() => setIsDrawerOpen((open) => !open)}
        >
          Rooms
        </button>
        <div id="chat-rooms" className={isDrawerOpen ? 'chat-drawer chat-drawer--open' : 'chat-drawer'}>
          <RoomList activeRoom={activeRoom} onSelect={() => setIsDrawerOpen(false)} />
        </div>

        <div className="chat-main">
          <h3>Room: {label}</h3>
          {messages.length === 0 && <p className="chat-empty">No new messages in {label} yet.</p>}
          {/* Persistent live region: mounted before any message arrives. */}
          <ol className="chat-messages" aria-live="polite" aria-label={`Messages in ${label}`}>
            {messages.map((message) => (
              <li key={message._id} className="chat-bubble">
                <p className="chat-meta">
                  <strong>{message.senderName}</strong>{' '}
                  <time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString()}</time>
                </p>
                <p>{message.text}</p>
              </li>
            ))}
          </ol>

          {error && (
            <p className="chat-error" role="alert">
              {error}
            </p>
          )}

          {user && (
            <form className="chat-form" onSubmit={handleSubmit}>
              <label htmlFor="chat-input">Message</label>
              <input
                id="chat-input"
                className="chat-input"
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={500}
                autoComplete="off"
                required
              />
              <button type="submit" className="chat-button chat-send-btn" disabled={isSending}>
                Send
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
