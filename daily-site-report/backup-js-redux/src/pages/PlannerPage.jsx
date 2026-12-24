import PortalLayout from "../components/PortalLayout";
import SiteUpdatesCard from "../components/SiteUpdatesCard";
import SiteProgressCard from "../components/SiteProgressCard";
import SiteMediaCard from "../components/SiteMediaCard";
import SiteMapCard from "../components/SiteMapCard";
import styles from "../styles/portal.module.scss";

// Project Planner portal: real-time per-site updates, progress, media, and site map
const PlannerPage = () => {
  return (
    <PortalLayout title="Project Planner">
      <div className={styles.stack}>
        <SiteUpdatesCard />
        <SiteProgressCard />
        <SiteMediaCard />
        <SiteMapCard />
      </div>
    </PortalLayout>
  );
};

export default PlannerPage;
