import { AgentTools } from './components/AgentTools.jsx';
import { AppealDraftPanel } from './components/AppealDraftPanel.jsx';
import { ChatWorkspace } from './components/ChatWorkspace.jsx';
import { ConsentDialog } from './components/ConsentDialog.jsx';
import { EvidenceGrid } from './components/EvidenceGrid.jsx';
import { ReelFilters } from './components/ReelFilters.jsx';
import { ReelsFeed } from './components/ReelsFeed.jsx';
import { ThemeToggle } from './components/ThemeToggle.jsx';
import styles from './App.module.css';

/** App shell: consumes no context, so it never re-renders on state changes. */
export default function App() {
  return (
    <div className={styles.shell}>
      <AgentTools />
      <ConsentDialog />
      <a className={styles.skipLink} href="#main">
        Skip to main content
      </a>
      <header className={styles.header}>
        <h1 className={styles.title}>UIT S3T Lab 5</h1>
        <ThemeToggle />
      </header>
      <main id="main" className={styles.main} tabIndex={-1}>
        <ReelFilters />
        <EvidenceGrid />
        <ReelsFeed />
        <AppealDraftPanel />
        <ChatWorkspace />
      </main>
    </div>
  );
}
