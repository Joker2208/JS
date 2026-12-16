import { useEffect, useState } from "react";
import { onValue, ref } from "firebase/database";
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

  // Fetch reports/published once on mount (Client does NOT read raw internal siteData)
  useEffect(() => {
    const unsubscribe = onValue(
      ref(db, "reports/published"),
      (snap) => {
        if (snap.exists()) {
          setPublished(snap.val());
        } else {
          setPublished(null);
        }
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => {
      unsubscribe();
    }
  }, []);

  return (
    <PortalLayout title="Client">
      {/* Show loading animation while reading reports/published */}
      {loading && <LoadingCones />}
      {/* Show error message if fetch failed */}
      {error && <p>{error}</p>}

      {/* Waiting state shown before the Site Manager presses Approve & Issue */}
      {!loading && !error && !published && (
        <section className={styles.card}>
          <h3 className={styles.sectionTitle}>Pending Report Approval</h3>
          <p>The Site Manager has not approved and issued today&apos;s report yet.</p>
        </section>
      )}

      {/* Full approved report shown once published exists */}
      {!loading && !error && published && (
        <div className={styles.stack}>
          {/* Header card: report metadata, Manager summary note, and Print / Save PDF button */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h3 className={styles.sectionTitle}>Daily Site Report — Riverside Tower</h3>
                <div className={styles.meta}>
                  <span>Date: {published.reportDate}</span>
                  <span>· Approved by: {published.approvedBy}</span>
                  {published.approvedAt && (
                    <span>· Issued: {new Date(published.approvedAt).toLocaleString()}</span>
                  )}
                </div>
              </div>
              <div className={styles.rowTop}>
                <span className={styles.badgeSuccess}>Approved</span>
                <div className={styles.formRow}>
                  {/* Uses browser print dialog to export a clean PDF (navbar/buttons hidden via @media print) */}
                  <button type="button" onClick={() => window.print()}>
                    Print / Save PDF
                  </button>
                </div>
              </div>
            </div>
            {published.managerNote && (
              <div className={styles.verbatim}>
                <strong>Manager Note:</strong> {published.managerNote}
              </div>
            )}
          </section>

          {/* 2-column operational summary: Completed Progress alongside Planned Tomorrow */}
          <div className={styles.twoCol}>
            {/* Completed progress items and supporting source pills */}
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.sectionTitle}>Progress Today</h3>
              </div>
              <ul className={styles.itemList}>
                {(published.progress || []).map((item, idx) => (
                  <li key={idx} className={styles.itemRow}>
                    <span className={styles.itemTitle}>{item.text}</span>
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

            {/* Planned work items scheduled for tomorrow */}
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.sectionTitle}>Planned Tomorrow</h3>
              </div>
              <ul className={styles.itemList}>
                {(published.planned || []).map((item, idx) => (
                  <li key={idx} className={styles.itemRow}>
                    <span className={styles.itemTitle}>{item.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Gate-verified labour headcounts displayed as a clean structured table */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.sectionTitle}>Labour by Trade</h3>
              <p className={styles.cardHint}>Gate attendance log (primary record)</p>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Trade</th>
                    <th>Gate Headcount</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {(published.labour || []).map((row) => (
                    <tr key={row.trade}>
                      <td><strong>{row.trade}</strong></td>
                      <td className={styles.numCell}>{row.gateCount} workers</td>
                      <td>
                        <span className={styles.sourcePill}>attendance.csv</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 2-column site blockers & materials */}
          <div className={styles.twoCol}>
            {/* Reported work stoppages and causes */}
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.sectionTitle}>Delays &amp; Causes</h3>
              </div>
              <ul className={styles.itemList}>
                {(published.delays || []).map((item, idx) => (
                  <li key={idx} className={styles.itemRow}>
                    <span className={styles.itemTitle}>{item.cause}</span>
                    <span className={styles.meta}>{item.text}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Materials delivered and shortfall statuses */}
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.sectionTitle}>Materials &amp; Deliveries</h3>
              </div>
              <ul className={styles.itemList}>
                {(published.materials || []).map((item, idx) => (
                  <li key={idx} className={styles.itemRow}>
                    <div className={styles.rowTop}>
                      <span className={styles.itemTitle}>{item.text}</span>
                      <span className={item.status === "ambiguous" ? styles.badgeWarning : styles.badgeSuccess}>
                        {item.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* PII-redacted safety summaries showing who acknowledged each item */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.sectionTitle}>Safety Observations</h3>
              <p className={styles.cardHint}>PII redacted · Reviewed by Safety Officer</p>
            </div>
            <ul className={styles.itemList}>
              {(published.safety || []).map((item) => (
                <li key={item.id} className={styles.itemRow}>
                  <div className={styles.rowTop}>
                    <span className={styles.badgeWarning}>{item.severity}</span>
                    <span className={styles.badgeSuccess}>Acknowledged by {item.acknowledgedBy}</span>
                  </div>
                  <span className={styles.itemTitle}>{item.text}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Schedule comparison (E3) rendered as a clean structured table */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.sectionTitle}>Schedule Status (E3)</h3>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Trade</th>
                    <th>Planned Activity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(published.scheduleComparison || []).map((row, idx) => (
                    <tr key={idx}>
                      <td className={styles.monoCell}>{row.activity_id}</td>
                      <td>{row.trade}</td>
                      <td>{row.planned_activity}</td>
                      <td>
                        <span
                          className={
                            row.actualStatus === "Completed"
                              ? styles.badgeSuccess
                              : row.actualStatus === "Delayed" || row.actualStatus.includes("No update")
                                ? styles.badgeDanger
                                : styles.badgeWarning
                          }
                        >
                          {row.actualStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Planner notes approved by both Supervisor & Manager (approval badges hidden from Client) */}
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
