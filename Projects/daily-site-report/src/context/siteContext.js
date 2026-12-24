import { createContext } from "react";

export const SiteContext = createContext({
  allSites: [],
  accessibleSites: [],
  activeSite: null,
  activeSiteId: "",
  setActiveSiteId: () => {},
  sitesLoading: true,
});
