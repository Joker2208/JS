import { useEffect, useState } from "react";
import { get, ref } from "firebase/database";
import { db } from "../firebase";
import PortalLayout from "../components/PortalLayout";
import LoadingCones from "../components/LoadingCones";
import PlannerNotesCard from "../components/PlannerNotesCard";
import styles from "../styles/portal.module.scss";

// Client Viewer portal: reads only Manager-approved, PII-redacted reports/published and supports Print/PDF (D-016)
const ClientPage = () => {
  const [published, setPublished] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function finalReport() {
      try {
        const address = ref(db, "reports/published");
        const snap = await get(address);
        if (snap.exists()) {
          setPublished(snap.val());
        } else {
          setPublished(null);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    finalReport();
  }, []);

  return (
    <PortalLayout title="Client">
      {loading && <LoadingCones />}
      {error && <p>{error}</p>}

      {!loading && !error && !published && (
        <section className={styles.card}>
          <h3 className={styles.sectionTitle}>Pending Report Approval</h3>
          <p>The Site Manager has not approved and issued today&apos;s report yet.</p>
        </section>
      )}

      {!loading && !error && published && (
        <div className={styles.stack}>
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Daily Site Report — Riverside Tower (Approved)</h3>
            <div className={styles.meta}>
              <span>Date: {published.reportDate}</span>
              <span>Approved by: {published.approvedBy}</span>
              {published.approvedAt && (
                <span>Issued: {new Date(published.approvedAt).toLocaleString()}</span>
              )}
            </div>
            {published.managerNote && <p>{published.managerNote}</p>}
            <div className={styles.formRow}>
              <button type="button" onClick={() => window.print()}>
                Print / Save PDF
              </button>
            </div>
          </section>

          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Progress Today</h3>
            <ul className={styles.itemList}>
              {(published.progress || []).map((item, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <strong>{item.text}</strong>
                  <div className={styles.meta}>
                    {(item.sources || []).map((src) => (
                      <span key={src} className={styles.sourcePill}>
                        {src}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Planned Tomorrow</h3>
            <ul className={styles.itemList}>
              {(published.planned || []).map((item, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <strong>{item.text}</strong>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Labour by Trade</h3>
            <ul className={styles.itemList}>
              {(published.labour || []).map((row) => (
                <li key={row.trade} className={styles.itemRow}>
                  <div className={styles.meta}>
                    <span className={styles.sourcePill}>{row.trade}</span>
                    <span>{row.gateCount} workers on site (gate log)</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Delays &amp; Causes</h3>
            <ul className={styles.itemList}>
              {(published.delays || []).map((item, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <strong>{item.cause}</strong>
                  <span className={styles.meta}>{item.text}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Materials &amp; Deliveries</h3>
            <ul className={styles.itemList}>
              {(published.materials || []).map((item, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <strong>{item.text}</strong>
                  <span className={styles.meta}>Status: {item.status}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Safety Observations</h3>
            <ul className={styles.itemList}>
              {(published.safety || []).map((item) => (
                <li key={item.id} className={styles.itemRow}>
                  <div className={styles.meta}>
                    <span className={styles.sourcePill}>{item.severity}</span>
                    <span>Acknowledged by {item.acknowledgedBy}</span>
                  </div>
                  <strong>{item.text}</strong>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Schedule Status (E3)</h3>
            <ul className={styles.itemList}>
              {(published.scheduleComparison || []).map((row, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <div className={styles.meta}>
                    <span className={styles.sourcePill}>{row.activity_id}</span>
                    <span className={styles.sourcePill}>{row.trade}</span>
                    <span>{row.actualStatus}</span>
                  </div>
                  <strong>{row.planned_activity}</strong>
                </li>
              ))}
            </ul>
          </section>

          <PlannerNotesCard
            notes={published.plannerNotes || []}
            showApprovalStatus={false}
          />
        </div>
      )}
    </PortalLayout>
  );
};

export default ClientPage;
