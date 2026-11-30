import { useEffect, useRef, useSyncExternalStore } from 'react';
import { answerConsent, getPendingConsent, subscribeConsent } from '../agent/consent.js';
import styles from './ConsentDialog.module.css';

/** Native modal <dialog> for agent actions. Payload is shown as plain text; Deny has default focus. */
export function ConsentDialog() {
  const request = useSyncExternalStore(subscribeConsent, getPendingConsent);
  const dialogRef = useRef(null);

  // Sync the external DOM dialog with the pending request.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (request && !dialog.open) dialog.showModal();
    if (!request && dialog.open) dialog.close();
  }, [request]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="consent-heading"
      // Escape and any other close count as Deny; after Allow this is a no-op.
      onClose={() => answerConsent(false)}
    >
      {request && (
        <>
          <h2 id="consent-heading">Agent action needs your approval</h2>
          <p>An AI agent (not you) wants to: {request.reason}.</p>
          <p className={styles.warning}>Content below comes from the agent. Check it before allowing.</p>
          <dl className={styles.details}>
            {request.details.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd className={styles.value}>{value}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.actions}>
            {/* autoFocus: the safe choice is the default. */}
            <button type="button" className={styles.button} autoFocus onClick={() => answerConsent(false)}>
              Deny
            </button>
            <button type="button" className={styles.button} onClick={() => answerConsent(true)}>
              Allow
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
