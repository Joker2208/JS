import PortalLayout from "../components/layout/PortalLayout";
import SiteUpdatesCard from "../components/site/SiteUpdatesCard";
import SiteProgressCard from "../components/site/SiteProgressCard";
import SiteMediaCard from "../components/site/SiteMediaCard";
import SiteMapCard from "../components/site/SiteMapCard";
import styles from "../styles/portal.module.scss";

// Site Supervisor portal: live per-site updates, progress, media uploads, and site map
const SupervisorPage = () => {
  return (
    <PortalLayout title="Site Supervisor">
      <div className={styles.stack}>
        <SiteUpdatesCard />
        <SiteProgressCard />
        <SiteMediaCard />
        <SiteMapCard />
      </div>
    </PortalLayout>
  );
};

export default SupervisorPage;
