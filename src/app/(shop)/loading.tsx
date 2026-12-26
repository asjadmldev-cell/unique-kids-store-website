import styles from "./loading.module.css";

export default function Loading() {
  return <main id="main" className={styles.loading} aria-busy="true" aria-label="Loading page">
    <p role="status">Loading your next little discovery…</p>
    <div className={styles.heading} aria-hidden="true" />
    <div className={styles.cards} aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => <div className={styles.card} key={index}><div /><span /><span /></div>)}
    </div>
  </main>;
}
