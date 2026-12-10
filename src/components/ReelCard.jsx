import { useEffect, useRef, useState } from 'react';
import { useAppDispatch } from '../context/AppProvider.jsx';
import { useAuthUser } from '../hooks/useAuthUser.js';
import { endorseReel } from '../lib/api.js';
import { apiErrorMessage } from '../lib/apiError.js';
import { auth } from '../lib/firebase.js';
import { RecoilTelemetryHud } from './RecoilTelemetryHud.jsx';

/**
 * Endorse button: Google sign-in required; disabled only while its own request is pending.
 * The count shown always comes from the server response (REEL_ENDORSED).
 * @param {{ reelId: string, endorsements: number }} props
 */
function EndorseControl({ reelId, endorsements }) {
  const user = useAuthUser();
  const dispatch = useAppDispatch();
  const [isPending, setIsPending] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const controllerRef = useRef(null);

  // Abort an in-flight endorse when the card unmounts.
  useEffect(() => () => controllerRef.current?.abort(), []);

  async function handleEndorse() {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setIsPending(true);
    setNote('');
    setError('');
    try {
      const token = await auth.currentUser.getIdToken();
      const updated = await endorseReel(reelId, token, controller.signal);
      dispatch({ type: 'REEL_ENDORSED', payload: { _id: updated._id, endorsements: updated.endorsements } });
      setNote('Endorsed. Thank you!');
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (err.status === 409) setNote('Already endorsed: one vote per account.');
      else setError(apiErrorMessage(err, 'endorse'));
    } finally {
      if (!controller.signal.aborted) setIsPending(false);
    }
  }

  return (
    <div className="reel-endorse">
      <button
        type="button"
        className="reel-button"
        disabled={!user || isPending}
        onClick={handleEndorse}
      >
        {user ? `Endorse (${endorsements})` : `Sign in to endorse (${endorsements})`}
      </button>
      {/* Persistent live regions: mounted before any result arrives. */}
      <p className="reel-note" role="status">
        {note}
      </p>
      {error && (
        <p className="reel-note" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * One full-viewport reel. Playback is driven by an IntersectionObserver;
 * `isPlaying` only mirrors the video's own play/pause events.
 * @param {{ reel: { _id: string, title: string, videoUrl: string, tag: string, stage: string,
 *   fps: number, verticalRecoilDeg: number, syncOffsetMs: number, endorsements: number } }} props
 */
export function ReelCard({ reel }) {
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Sync with the external IntersectionObserver: play when >= 75% visible, pause otherwise.
  useEffect(() => {
    const card = cardRef.current;
    const video = videoRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Autoplay can be rejected by the browser: stay muted, never crash.
          video.play().catch(() => {
            video.muted = true;
          });
        } else {
          video.pause();
        }
      },
      { threshold: 0.75 },
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  function handleToggle() {
    const video = videoRef.current;
    if (video.paused) {
      video.play().catch(() => {
        video.muted = true;
      });
    } else {
      video.pause();
    }
  }

  const telemetry = `SAMPLE DATA · ${reel.tag} · ${reel.stage} · ${reel.fps} fps · vertical recoil ${reel.verticalRecoilDeg}° · sync offset ${reel.syncOffsetMs} ms`;

  return (
    <article ref={cardRef} className="reel-card">
      <video
        ref={videoRef}
        className="reel-video"
        src={reel.videoUrl}
        width={576}
        height={1024}
        aria-label={reel.title}
        muted
        playsInline
        loop
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
      <RecoilTelemetryHud telemetry={reel} zone={reel.stage} />
      <div className="reel-overlay">
        <h3 className="reel-title">{reel.title}</h3>
        <EndorseControl reelId={reel._id} endorsements={reel.endorsements} />
        <p className="reel-ticker">
          <span className="ticker-track">
            <span>{telemetry}</span>
            <span aria-hidden="true">{telemetry}</span>
          </span>
        </p>
        <button
          type="button"
          className="reel-toggle"
          aria-pressed={isPlaying}
          aria-label="Toggle reel playback"
          onClick={handleToggle}
        >
          <span aria-hidden="true">{isPlaying ? '❚❚' : '▶'}</span>
        </button>
      </div>
    </article>
  );
}
