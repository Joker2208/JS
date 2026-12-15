import { useContext } from "react";
import PortalLayout from "../components/PortalLayout";
import LoadingCones from "../components/LoadingCones";
import { DataContext } from "../context/DataContext";
import { extractByRules } from "../utils/ruleExtractor";
import styles from "../styles/portal.module.scss"

const PlannerPage = () => {
    const {data,loading,error} = useContext(DataContext);
    let report  = null;
     if (data) {
       report = extractByRules(data)
    }

  return (
    <PortalLayout title="Project Planner">
        {loading && 
        <LoadingCones /> }
        {error && 
        <p>{error}</p> }
        {!loading && !error && report && 
        <div className={styles.stack}>
            <section className={styles.card}>
              <h3 className={styles.sectionTitle}>Data Quality Issues</h3>
              <ul className={styles.itemList}>
                {report.issues.map((item) => (
                  <li key={item.id} className={styles.itemRow}>
                    <div className={styles.meta}>
                      <span className={styles.sourcePill}>{item.id}</span>
                      <span>{item.type}</span>
                    </div>
                    <strong>{item.reason}</strong>
                  </li>
                ))}
              </ul>
            </section>

            <section className={styles.card}>
                <h3 className={styles.sectionTitle}>Silent Trade Gaps</h3>
                <ul className={styles.itemList}>
                  {report.silentGaps.map((gap) => (
                    <li key={gap.trade} className={styles.itemRow}>
                        <div className={styles.meta}>
                            <span className={styles.sourcePill}>{gap.trade}</span>
                            <span>At gate {gap.gate_count}</span>
                        </div>
                      <strong>{gap.planned_activity}</strong>
                    </li>
                  ))}
                </ul>
            </section>

            <section className={styles.card}>
                <h3 className={styles.sectionTitle}>Schedule vs Actual</h3>
                <ul className={styles.itemList}>
                    {report.scheduleComparison.map((row,idx) => (
                        <li className={styles.itemRow} key={idx}>
                            <div className={styles.meta}>
                                <span className={styles.sourcePill}>{row.activity_id}-{row.actualStatus}</span>
                                <span className={styles.sourcePill}>{row.trade}</span>
                                {row.evidence.map((src) => (
                                    <span key={src} className={styles.sourcePill}>{src}</span>
                                ))}
                            </div>
                            <strong>{row.planned_activity}</strong>
                        </li>
                    ))}
                </ul>
            </section>
        </div> }
    </PortalLayout>
  )
}

export default PlannerPage