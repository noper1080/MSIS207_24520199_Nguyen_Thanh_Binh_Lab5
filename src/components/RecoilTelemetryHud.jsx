import { fpsBadge } from '../lib/fpsBadge.js';

/**
 * Recoil telemetry overlay for one reel. The badge is text first; color only reinforces it.
 * @param {{ telemetry: { fps: number, verticalRecoilDeg: number, syncOffsetMs: number }, zone: string }} props
 */
export function RecoilTelemetryHud({ telemetry, zone }) {
  const { fps, verticalRecoilDeg, syncOffsetMs } = telemetry;
  const badge = fpsBadge(fps);

  return (
    <div className="hud">
      <p className={`hud-badge hud-badge--${badge.toLowerCase()}`}>
        <span className="visually-hidden">Frame rate status: </span>
        {badge}
      </p>
      <dl className="hud-metrics">
        <div>
          <dt>FPS</dt>
          <dd>{fps.toFixed(1)}</dd>
        </div>
        <div>
          <dt>Recoil</dt>
          <dd>{verticalRecoilDeg}°</dd>
        </div>
        <div>
          <dt>Sync</dt>
          <dd>{syncOffsetMs} ms</dd>
        </div>
        <div>
          <dt>Stage</dt>
          <dd>{zone}</dd>
        </div>
      </dl>
    </div>
  );
}
