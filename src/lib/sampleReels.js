/**
 * SAMPLE DATA: fictional reels backed by small local clips in /public/videos.
 * Telemetry values are made up for the UI only.
 * @type {ReadonlyArray<{ _id: string, title: string, videoUrl: string, fps: number, verticalRecoilDeg: number }>}
 */
export const SAMPLE_REELS = Object.freeze([
  { _id: 'reel-01', title: 'Sample reel 01: spray control drill', videoUrl: '/videos/reel-01.mp4', fps: 60, verticalRecoilDeg: 1.2 },
  { _id: 'reel-02', title: 'Sample reel 02: long-range peek', videoUrl: '/videos/reel-02.mp4', fps: 59.8, verticalRecoilDeg: 0.9 },
  { _id: 'reel-03', title: 'Sample reel 03: vehicle rotation', videoUrl: '/videos/reel-03.mp4', fps: 57.4, verticalRecoilDeg: 1.6 },
  { _id: 'reel-04', title: 'Sample reel 04: compound hold', videoUrl: '/videos/reel-04.mp4', fps: 60, verticalRecoilDeg: 1.1 },
  { _id: 'reel-05', title: 'Sample reel 05: zone edge fight', videoUrl: '/videos/reel-05.mp4', fps: 54.2, verticalRecoilDeg: 2.3 },
  { _id: 'reel-06', title: 'Sample reel 06: scope swap timing', videoUrl: '/videos/reel-06.mp4', fps: 59.5, verticalRecoilDeg: 1.4 },
  { _id: 'reel-07', title: 'Sample reel 07: ridge line trade', videoUrl: '/videos/reel-07.mp4', fps: 60, verticalRecoilDeg: 0.8 },
  { _id: 'reel-08', title: 'Sample reel 08: final circle hold', videoUrl: '/videos/reel-08.mp4', fps: 56.1, verticalRecoilDeg: 1.9 },
]);
