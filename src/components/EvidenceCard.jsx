import styles from './EvidenceCard.module.css';

/**
 * One evidence clip (sample data).
 * @param {{ clip: { _id: string, title: string, tag: string, stage: string } }} props
 */
export function EvidenceCard({ clip }) {
  return (
    <article className={styles.card}>
      <h3 className={styles.title}>{clip.title}</h3>
      <p>Player: {clip.tag}</p>
      <p>Stage: {clip.stage}</p>
      <p className={styles.note}>Sample data</p>
    </article>
  );
}
