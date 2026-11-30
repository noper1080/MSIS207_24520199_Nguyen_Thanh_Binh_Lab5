import { SAMPLE_REELS } from '../lib/sampleReels.js';
import { ReelCard } from './ReelCard.jsx';
import '../styles/Reels.css';

/** Vertical snap-scrolling feed of sample reels. */
export function ReelsFeed() {
  return (
    <section className="reels-feed" aria-labelledby="reels-heading">
      <h2 id="reels-heading">Evidence reels</h2>
      <ul className="reels-list">
        {SAMPLE_REELS.map((reel) => (
          <li key={reel._id} className="reels-item">
            <ReelCard reel={reel} />
          </li>
        ))}
      </ul>
    </section>
  );
}
