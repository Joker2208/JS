import PortalLayout from "../components/PortalLayout";
import SiteUpdatesCard from "../components/SiteUpdatesCard";
import SafetyOpsCard from "../components/SafetyOpsCard";
import SiteMediaCard from "../components/SiteMediaCard";
import SiteMapCard from "../components/SiteMapCard";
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
