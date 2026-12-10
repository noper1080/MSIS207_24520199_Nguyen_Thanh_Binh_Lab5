import { useMemo } from 'react';
import { useAppState } from '../context/AppProvider.jsx';
import { useReels } from '../hooks/useReels.js';
import { filterReels } from '../lib/filterReels.js';
import { ReelCard } from './ReelCard.jsx';
import '../styles/Reels.css';

/** Vertical snap-scrolling feed of reels loaded from the API, filtered during render. */
export function ReelsFeed() {
  const { status, error } = useReels();
  const { evidenceList, filterTag, filterStage } = useAppState();
  const reels = useMemo(
    () => filterReels(evidenceList, { tag: filterTag, stage: filterStage }),
    [evidenceList, filterTag, filterStage],
  );

  return (
    <section className="reels-feed" aria-labelledby="reels-heading">
      <h2 id="reels-heading">Evidence reels</h2>
      {status === 'loading' && <p role="status">Loading reels…</p>}
      {status === 'error' && <p role="alert">Could not load reels: {error}</p>}
      {status === 'ready' && reels.length === 0 && <p>No reels match the selected filters.</p>}
      {reels.length > 0 && (
        <ul className="reels-list">
          {reels.map((reel) => (
            <li key={reel._id} className="reels-item">
              <ReelCard reel={reel} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
