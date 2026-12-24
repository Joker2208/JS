import { useAppSelector } from "../store/hooks";
import PortalLayout from "../components/layout/PortalLayout";
import LoadingCones from "../components/common/LoadingCones";
import SiteUpdatesCard from "../components/site/SiteUpdatesCard";
import SiteMediaCard from "../components/site/SiteMediaCard";
import SiteMapCard from "../components/site/SiteMapCard";
import {
  selectActiveSite,
  selectActiveSiteId,
  selectSitesLoading,
} from "../store/siteSlice";
import styles from "../styles/portal.module.scss";

// Client Viewer portal: shows real-time approved site updates, media, map, and Manager-published daily report
const ClientPage = () => {
  const published = useAppSelector((state) => state.data.publishedReport);
  const activeSite = useAppSelector(selectActiveSite);
  const activeSiteId = useAppSelector(selectActiveSiteId);
  const sitesLoading = useAppSelector(selectSitesLoading);

  return (
    <PortalLayout title="Client">
      {sitesLoading && <LoadingCones />}

      <div className={styles.stack}>
        {/* Real-time per-site public updates, Manager-approved photos/files, and interactive map */}
        <SiteUpdatesCard />
        <SiteMediaCard />
        <SiteMapCard />

        {/* Waiting state shown before the Site Manager issues a report for this site */}
        {!sitesLoading && activeSiteId && !published && (
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Pending Report Approval</h3>
            <p className={styles.emptyState}>
              The Site Manager has not approved and issued {activeSite?.name ? `${activeSite.name}'s` : "today's"} daily report yet.
            </p>
          </section>
        )}

        {/* Manager-issued daily report for the active site */}
        {!sitesLoading && activeSiteId && published && (
          <div className={styles.stack}>
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h3 className={styles.sectionTitle}>
                    Daily Site Report — {published.siteName || activeSite?.name || "Project Site"}
                  </h3>
                  <div className={styles.meta}>
                    <span>Date: {published.reportDate}</span>
                    <span>· Approved by: {published.approvedBy}</span>
                    {published.approvedAt && (
                      <span>· Issued: {new Date(published.approvedAt).toLocaleString()}</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className={`${styles.secondaryBtn} ${styles.noPrint}`}
                  onClick={() => window.print()}
                >
                  Print / Save PDF
                </button>
              </div>
              <div className={styles.verbatim}>{published.managerNote}</div>
            </section>

            {(published.labourAndProgress || []).length > 0 && (
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.sectionTitle}>Labour &amp; Work Progress</h3>
                </div>
                <div className={styles.tableWrap}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>Trade</th>
                        <th>Workers</th>
                        <th>Activity</th>
                        <th>Progress</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(published.labourAndProgress || []).map((row, idx) => (
                        <tr key={idx}>
                          <td><strong>{row.trade}</strong></td>
                          <td className={styles.numCell}>{row.workersCount}</td>
                          <td>{row.activity}</td>
                          <td className={styles.numCell}>{row.percentComplete}%</td>
                          <td>
                            <span
                              className={
                                row.status === "Completed"
                                  ? styles.badgeSuccess
                                  : row.status === "Delayed"
                                  ? styles.badgeDanger
                                  : styles.badgeWarning
                              }
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {(published.safetySummary || []).length > 0 && (
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.sectionTitle}>Safety Clearances</h3>
                  <p className={styles.cardHint}>Verified &amp; approved by Safety Officer</p>
                </div>
                <ul className={styles.itemList}>
                  {(published.safetySummary || []).map((item) => (
                    <li key={item.id} className={styles.itemRow}>
                      <div className={styles.rowTop}>
                        <span className={styles.itemTitle}>{item.title}</span>
                        <span className={styles.badgeSuccess}>Approved ({item.approvedBy})</span>
                      </div>
                      {item.decision && <span className={styles.meta}>{item.decision}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </PortalLayout>
  );
};

export default ClientPage;
