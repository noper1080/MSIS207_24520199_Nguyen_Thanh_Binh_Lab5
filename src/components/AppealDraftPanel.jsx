import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import styles from './AppealDraftPanel.module.css';

/** Shows the agent-drafted, human-approved appeal. Persistent live region; the draft is plain text. */
export function AppealDraftPanel() {
  const { appealDraft } = useAppState();
  const dispatch = useAppDispatch();

  return (
    <div aria-live="polite">
      {appealDraft && (
        <section className={styles.panel} aria-labelledby="appeal-heading">
          <h2 id="appeal-heading">Community appeal draft</h2>
          <p className={styles.meta}>
            Drafted by an AI agent, approved by you at{' '}
            <time dateTime={appealDraft.stagedAt}>{new Date(appealDraft.stagedAt).toLocaleTimeString()}</time>. Nothing has
            been sent.
          </p>
          <p className={styles.text}>{appealDraft.text}</p>
          <button type="button" className={styles.button} onClick={() => dispatch({ type: 'DISCARD_APPEAL' })}>
            Discard draft
          </button>
        </section>
      )}
    </div>
  );
}
