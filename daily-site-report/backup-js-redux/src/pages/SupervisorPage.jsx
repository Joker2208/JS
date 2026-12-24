import PortalLayout from "../components/PortalLayout";
import SiteUpdatesCard from "../components/SiteUpdatesCard";
import SiteProgressCard from "../components/SiteProgressCard";
import SiteMediaCard from "../components/SiteMediaCard";
import SiteMapCard from "../components/SiteMapCard";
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
