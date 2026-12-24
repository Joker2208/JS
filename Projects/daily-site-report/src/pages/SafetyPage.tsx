import PortalLayout from "../components/layout/PortalLayout";
import SiteUpdatesCard from "../components/site/SiteUpdatesCard";
import SafetyOpsCard from "../components/site/SafetyOpsCard";
import SiteMediaCard from "../components/site/SiteMediaCard";
import SiteMapCard from "../components/site/SiteMapCard";
import styles from "../styles/portal.module.scss";

// Safety Officer portal: displays safety requests/approvals, live updates, media, and map
const SafetyPage = () => {
  return (
    <PortalLayout title="Safety Officer">
      <div className={styles.stack}>
        <SiteUpdatesCard />
        <SafetyOpsCard />
        <SiteMediaCard />
        <SiteMapCard />
      </div>
    </PortalLayout>
  );
};

export default SafetyPage;
