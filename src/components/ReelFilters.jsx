import { useMemo } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { uniqueValues } from '../lib/filterReels.js';
import styles from './ReelFilters.module.css';

/**
 * One group of toggle buttons; '' means "All".
 * @param {{ id: string, label: string, options: string[], value: string, onSelect: (value: string) => void }} props
 */
function FilterGroup({ id, label, options, value, onSelect }) {
  return (
    <div className={styles.group} role="group" aria-labelledby={id}>
      <span id={id} className={styles.label}>
        {label}
      </span>
      {['', ...options].map((option) => (
        <button
          key={option || 'all'}
          type="button"
          className={styles.button}
          aria-pressed={value === option}
          onClick={() => onSelect(option)}
        >
          {option || 'All'}
        </button>
      ))}
    </div>
  );
}

/** Zero-effect filters: options are derived from the loaded reels, the choice lives in the reducer. */
export function ReelFilters() {
  const { evidenceList, filterTag, filterStage } = useAppState();
  const dispatch = useAppDispatch();
  const players = useMemo(() => uniqueValues(evidenceList, 'tag'), [evidenceList]);
  const stages = useMemo(() => uniqueValues(evidenceList, 'stage'), [evidenceList]);

  return (
    <section className={styles.filters} aria-labelledby="filters-heading">
      <h2 id="filters-heading">Filter evidence</h2>
      <FilterGroup
        id="filter-player"
        label="Player"
        options={players}
        value={filterTag}
        onSelect={(tag) => dispatch({ type: 'SET_FILTER', payload: tag })}
      />
      <FilterGroup
        id="filter-stage"
        label="Stage"
        options={stages}
        value={filterStage}
        onSelect={(stage) => dispatch({ type: 'SET_STAGE_FILTER', payload: stage })}
      />
    </section>
  );
}
