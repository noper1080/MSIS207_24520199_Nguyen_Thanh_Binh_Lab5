import { useMemo } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { filterReels } from '../lib/filterReels.js';
import { EvidenceCard } from './EvidenceCard.jsx';
import styles from './EvidenceGrid.module.css';

/** Leaf state consumer: filtering and pagination are derived during render (zero effects). */
export function EvidenceGrid() {
  const { evidenceList, filterTag, filterStage, currentPage, pageSize } = useAppState();
  const dispatch = useAppDispatch();

  const filtered = useMemo(
    () => filterReels(evidenceList, { tag: filterTag, stage: filterStage }),
    [evidenceList, filterTag, filterStage],
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(currentPage, totalPages);
  const paginated = useMemo(
    () => filtered.slice((page - 1) * pageSize, page * pageSize),
    [filtered, page, pageSize],
  );

  return (
    <section className={styles.section} aria-labelledby="evidence-heading">
      <h2 id="evidence-heading">Evidence clips</h2>
      <ul className={styles.grid}>
        {paginated.map((clip) => (
          <li key={clip._id}>
            <EvidenceCard clip={clip} />
          </li>
        ))}
      </ul>
      <nav className={styles.pager} aria-label="Evidence pages">
        <button
          type="button"
          className={styles.button}
          aria-label="Previous page"
          disabled={page === 1}
          onClick={() => dispatch({ type: 'SET_PAGE', payload: page - 1 })}
        >
          Previous
        </button>
        <output>
          Page {page} of {totalPages}
        </output>
        <button
          type="button"
          className={styles.button}
          aria-label="Next page"
          disabled={page === totalPages}
          onClick={() => dispatch({ type: 'SET_PAGE', payload: page + 1 })}
        >
          Next
        </button>
      </nav>
    </section>
  );
}
