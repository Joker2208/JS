import PortalLayout from "../components/layout/PortalLayout";
import SiteUpdatesCard from "../components/site/SiteUpdatesCard";
import SiteProgressCard from "../components/site/SiteProgressCard";
import SiteMediaCard from "../components/site/SiteMediaCard";
import SiteMapCard from "../components/site/SiteMapCard";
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
