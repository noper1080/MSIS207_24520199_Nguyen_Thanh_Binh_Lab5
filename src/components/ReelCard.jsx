import { useEffect, useRef, useState } from 'react';

/**
 * One full-viewport reel. Playback is driven by an IntersectionObserver;
 * `isPlaying` only mirrors the video's own play/pause events.
 * @param {{ reel: { title: string, videoUrl: string, fps: number, verticalRecoilDeg: number } }} props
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

  const telemetry = `SAMPLE DATA · ${reel.fps} fps · vertical recoil ${reel.verticalRecoilDeg}°`;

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
      <div className="reel-overlay">
        <h3 className="reel-title">{reel.title}</h3>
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
