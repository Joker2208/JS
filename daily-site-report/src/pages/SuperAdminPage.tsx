import { useEffect, useState } from "react"
import { useAppSelector } from "../store/hooks"
import { onValue, push, ref, set, update } from "firebase/database"
import { auth, db, createAccountAsAdmin } from "../firebase"
import PortalLayout from "../components/layout/PortalLayout"
import LoadingCones from "../components/common/LoadingCones"
import PasswordInput from "../components/common/PasswordInput"
import ConfirmModal from "../components/common/ConfirmModal"
import { selectAllSites } from "../store/siteSlice"
import styles from "../styles/portal.module.scss"
import type { FormEvent } from "react"
import type { Site } from "../types/models"

interface AdminUser {
  uid: string;
  email?: string;
  role?: string;
  suspended?: boolean;
  displayName?: string;
  assignedSites?: Record<string, boolean>;
}

interface Location_Suggestion {
  display_name: string;
  lat: string;
  lon: string;
  place_id: string | number;
}

interface PendingAction {
  type: "suspend" | "reactivate" | "delete";
  uid: string;
  email: string;
}

const ROLES =["supervisor","safety","client","planner","manager","superadmin"];

const SuperAdminPage = () => {
   
    const allSites = useAppSelector(selectAllSites);
    const user = useAppSelector((state) => state.auth.user);
    const [userList, setUserList] = useState <AdminUser[]>([]);            
    const [draftRoles, setDraftRoles] = useState<Record <string, string>>({})         
    const [loading, setLoading] = useState(true);             
    const [error, setError] = useState("");                  
    const [savingUid, setSavingUid] = useState<string | null>(null);        
    const [statusMsg, setStatusMsg] = useState("");          
    const [newEmail, setNewEmail] = useState("");            
    const [newPass, setNewPass] = useState("");              
    const [newRole, setNewRole] = useState("supervisor");    
    const [creating, setCreating] = useState(false);         
    const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
    const [siteName, setSiteName] = useState("");
    const [siteLocation, setSiteLocation] = useState("");
    const [siteLat, setSiteLat] = useState("");
    const [siteLng, setSiteLng] = useState("");
    const [locationSuggestions, setLocationSuggestions] = useState<Location_Suggestion[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [creatingSite, setCreatingSite] = useState(false);
    const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
    const [editSiteName, setEditSiteName] = useState("");
    const [editSiteLocation, setEditSiteLocation] = useState("");
    const [actionBusy, setActionBusy] = useState(false);    

    // ACTION 1: LOAD THE LIVE LIST OF USERS AS SOON AS THE PAGE OPENS
    // useEffect with [] means "run only one time, when the page opens"
    useEffect(() => {
      // onValue = like putting a CCTV camera on the "users" folder of the database.
      // Whenever anything changes there, this function runs again (live updates).
      const unsubscribe = onValue(ref(db, "users"), (snap) => {
        if (snap.exists()) {
          // snap.val() gives an object like {uid1: {...}, uid2: {...}}.
          // Object.entries breaks it into a list like [[uid, data], [uid, data]]
          const users = Object.entries(snap.val())
            // Keep only entries whose data is a proper object (throw away broken or empty ones)
            .filter(([, data]) => data && typeof data === "object")
            // Merge the uid into the data so everything sits in one object: {uid, email, role...}
            .map(([uid, data]) => ({ uid, ...data as object }));
          setUserList(users); // save the list in state
          // Set the starting dropdown value for every user, like { uid1: "manager", uid2: "" ... }
          setDraftRoles(Object.fromEntries(users.map((user) => [user.uid, (user as { role?: string }).role || ""])));
        } else {
          // No users exist in the database, so clear everything
          setUserList([]);
          setDraftRoles({});
        }
        setLoading(false); // data has arrived, so stop the loader
      }, (err) => {
        // If reading the database fails (for example no permission), show the error
        setError(err.message);
        setLoading(false);
      });

      // CLEANUP: when the page closes, switch the CCTV off
      // (otherwise it keeps listening for nothing and wastes memory)
      return () => unsubscribe();
    }, []);

    // Fetch free OpenStreetMap Nominatim address suggestions as Superadmin types a location
    useEffect(() => {
      const query = siteLocation.trim();
      if (!showSuggestions || query.length < 3) {
        return;
      }
      const controller = new AbortController();
      const timer = setTimeout(async () => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`,
            { signal: controller.signal }
          );
          const data = await res.json();
          if (Array.isArray(data)) {
            setLocationSuggestions(data);
          }
        } catch {
          // Ignore abort or network errors during typing
        }
      }, 350);

      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }, [siteLocation, showSuggestions]);

  
    async function sendAccountNotice({ 
          email: targetEmail, 
          role: assignedRole, 
          type = "role" 
        }: {
          email?: string,
          role?: string | null,
          type?: string    
          }) {
      // If there is no email, or it is a "role" email without a role, there is nothing to send
      if (!targetEmail || (type === "role" && !assignedRole)) {
        return ".";
      }
      try {
        // Token = the Superadmin's "ID card". The server checks it to be sure a real admin sent this.
        if(!auth.currentUser){
          return "- email failed: Not signed in.";
        }
        const token = await auth.currentUser.getIdToken();
        // fetch = sending a letter to the server (POST = we are sending some data along)
        const res = await fetch("/api/notify-role", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",     // "the letter is written in JSON format"
            Authorization: `Bearer ${token}`,       // the ID card is attached
          },
          // Content of the letter: who to email, which role, which type of email
          body: JSON.stringify({ email: targetEmail, role: assignedRole, type }),
        });
        // Read the server's reply; if the reply is broken, use an empty object {} so nothing crashes
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          // The server said "failed", so return a failure text
          return ` — email failed: ${payload.error || "Email failed"}.`;
        }
        return " — notification email sent."; // everything worked
      } catch (err) {
        // A problem like no internet or network error
        const msg = err instanceof Error ? err.message : "Unknown Error.";
        return `-email failed: ${msg}.`;
      }
    }

    async function handleAssignRole(targetUid: string, targetEmail: string) {
        // Take the role picked in the dropdown (from the draft)
        const nextRole = draftRoles[targetUid] || "";
        // SAFETY: an admin cannot remove their own superadmin role (they would lock themselves out)
        if(targetUid === user?.uid && nextRole !== "superadmin"){
            setError("You cannot remove your own superadmin role");
            return; // stop right here
        }
        setSavingUid(targetUid);  // this user's button will show "Saving..."
        setError("");             // clear old messages
        setStatusMsg("");

        try {
            // Promise.all = start BOTH jobs at the same time and wait until both are finished
            await Promise.all([
                // Job 1: update the user's role in the database (empty means null = the field is deleted)
                update(ref(db, "users/" + targetUid), { role: nextRole || null }),
                // Job 2: write an entry in the audit log (a security register of "who did what and when")
                push(ref(db, "auditLog"), {
                    action: "user_role_updated",
                    actor: user?.email,                         // who did it
                    role: "superadmin",                        // with which role they did it
                    itemId: targetUid,                         // who it was done to
                    note: `${targetEmail || targetUid} -> ${nextRole || "unassigned"}`,
                    timestamp: new Date().toISOString(),       // when it was done
                }),
            ]);
            const baseMsg = `Updated ${targetEmail || targetUid} to ${nextRole || "unassigned"}`;
            if (targetEmail && nextRole) {
                // Show the message immediately, then send the email in the background
                setStatusMsg(`${baseMsg} — sending notification email...`);
                // There is no await here, so the screen is not blocked while the email is sent;
                // when the email finishes, .then updates the message
                sendAccountNotice({ email: targetEmail, role: nextRole, type: "role" }).then((mailSuffix) => {
                    setStatusMsg(`${baseMsg}${mailSuffix}`);
                });
            } else {
                setStatusMsg(`${baseMsg}.`); // no email to send, so just show the message
            }
        } catch (err) {
            setError(err instanceof Error ? err.message: ""); // if anything failed, show the error
        } finally {
            setSavingUid(null); // success or fail, stop showing "Saving..."
        }
    }

    async function handleCreateUser(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();  
        setCreating(true);
        setError("");
        setStatusMsg("");

        try {
            // Step 1: create the new login account in Firebase Auth (the admin stays logged in)
            const created =  await createAccountAsAdmin(newEmail.trim(), newPass);
            await Promise.all([
                // Step 2: create the user's profile in the database (set = write a brand new full record)
                set(ref(db, "users/" + created.uid), {
                    email: created.email,
                    role: newRole || null,
                    createdAt: Date.now(),        // when it was created (a number timestamp)
                    createdBy: user?.email,        // who created it
                }),
                // Step 3: write an entry in the audit log
                push(ref(db, "auditLog"), {
                    action: "user_created",
                    actor: user?.email,
                    role: "superadmin",
                    itemId: created.uid,
                    note: `${created.email} (${newRole || "unassigned"})`,
                    timestamp: new Date().toISOString(),
                }),
            ]);
            const baseMsg = `Created ${created.email} (${newRole || "unassigned"})`;
            // Clear the form so the next user can be added
            setNewEmail("");
            setNewPass("");
            if (created.email && newRole) {
                setStatusMsg(`${baseMsg} — sending notification email...`);
                // Step 4: send the new user a role email in the background
                sendAccountNotice({ email: created.email, role: newRole, type: "role" }).then((mailSuffix) => {
                    setStatusMsg(`${baseMsg}${mailSuffix}`);
                });
            } else {
                setStatusMsg(`${baseMsg}.`);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));   // for example "email already in use"
        } finally {
            setCreating(false);
        }
    }

    async function handleConfirmAction() {
        if (!pendingAction) return; // nothing is on hold, so do nothing
        // Take 3 things out of the action that was on hold
        const { type, uid, email } = pendingAction;
        // SAFETY: an admin cannot suspend or delete themselves
        if (uid === user?.uid) {
            setError("You cannot suspend or delete your own admin account.");
            setPendingAction(null); // close the popup
            return;
        }

        setActionBusy(true);  // make the popup button look busy
        setError("");
        setStatusMsg("");

        try {
            // ----- Case A: Suspend or Reactivate (an account ON/OFF switch) -----
            if (type === "suspend" || type === "reactivate") {
                const nextSuspended = type === "suspend"; // suspend = true, reactivate = false
                const token = await auth.currentUser?.getIdToken();
                const res = await fetch("/api/suspend-user", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ uid, suspended: nextSuspended }),
                });
                const payload = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(payload.error || "Failed to update account suspension.");
                }
                push(ref(db, "auditLog"), {
                    action: nextSuspended ? "user_suspended" : "user_reactivated",
                    actor: user?.email,
                    role: "superadmin",
                    itemId: uid,
                    note: `${email || uid}`,
                    timestamp: new Date().toISOString(),
                }).catch(() => {});
                const baseMsg = nextSuspended
                    ? `Suspended ${email || uid}. They can no longer sign in`
                    : `Reactivated ${email || uid}`;
                setPendingAction(null); // the job is done, so close the popup
                if (email) {
                    setStatusMsg(`${baseMsg} — sending notification email...`);
                    // Email the user: "your account was suspended / reactivated"
                    sendAccountNotice({
                        email,
                        type: nextSuspended ? "suspended" : "reactivated",
                    }).then((mailSuffix) => {
                        setStatusMsg(`${baseMsg}${mailSuffix}`);
                    });
                } else {
                    setStatusMsg(`${baseMsg}.`);
                }
            // ----- Case B: Delete (permanent, cannot be undone) -----
            } else if (type === "delete") {
                // Delete Auth and DB records first (skip inline SMTP wait), then send email in the background
                // (First the server deletes the user; the email goes later in the background so the admin does not have to wait)
                const token = await auth.currentUser?.getIdToken(); // the admin's ID card
                // Ask the server to remove this user from both Auth and the Database
                // (deleting from Auth is not safe from the browser, so the server does it)
                const res = await fetch("/api/delete-user", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    // sendEmail: false = the server should not send the email, we send it ourselves below
                    body: JSON.stringify({ uid, email, sendEmail: false }),
                });
                const payload = await res.json().catch(() => ({}));
                if (!res.ok) {
                    // If it failed, "throw" an error, which jumps straight to the catch block below
                    throw new Error(payload.error || "Failed to delete user account.");
                }
                setPendingAction(null); // close the popup
                const baseMsg = `Deleted ${email || uid}`;
                // Write the audit log entry. .catch(() => {}) = if the log fails, stay quiet, because the main job is already done
                push(ref(db, "auditLog"), {
                    action: "user_deleted",
                    actor: user?.email,
                    role: "superadmin",
                    itemId: uid,
                    note: `${email || uid}`,
                    timestamp: new Date().toISOString(),
                }).catch(() => {});
                if (email) {
                    setStatusMsg(`${baseMsg} — sending notification email...`);
                    // The account is already gone, so just send the "your account was deleted" email
                    sendAccountNotice({ email, type: "deleted" }).then((mailSuffix) => {
                        setStatusMsg(`${baseMsg}${mailSuffix}`);
                    });
                } else {
                    setStatusMsg(`${baseMsg}.`);
                }
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
            setPendingAction(null);
        } finally {
            setActionBusy(false); // stop looking busy
        }
    }

    async function handleCreateSite(e: FormEvent<HTMLFormElement>) {
      e.preventDefault();
      const cleanName = siteName.trim();   // trim = remove extra spaces at the start and end
      if (!cleanName) return;              // if the name is empty, do nothing
      setCreatingSite(true);
      setError("");
      setStatusMsg("");
      try {
        // push = add a new item inside the "sites" folder with an auto-generated unique ID
        await push(ref(db, "sites"), {
          name: cleanName,
          location: siteLocation.trim(),
          lat: siteLat.trim() ? Number(siteLat.trim()) : null,
          lng: siteLng.trim() ? Number(siteLng.trim()) : null,
          createdAt: Date.now(),
          createdBy: user?.email,
        });
        // Clear the form
        setSiteName("");
        setSiteLocation("");
        setSiteLat("");
        setSiteLng("");
        setStatusMsg(`Created site "${cleanName}".`);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setCreatingSite(false);
      }
    }

    async function handleToggleUserSite(targetUid: string, targetEmail: string, siteId: string, currentlyAssigned: boolean) {
      setError("");
      try {
        // If the site was already assigned, set it to null (remove it); if not, set it to true (add it)
        await update(ref(db, `users/${targetUid}/assignedSites`), {
          [siteId]: currentlyAssigned ? null : true,
        });
        setStatusMsg(`Updated site access for ${targetEmail || targetUid}.`);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    }

    async function handleSaveSiteEdit(siteId: string) {
      const cleanName = editSiteName.trim();
      if (!cleanName) return;
      setError("");
      try {
        await update(ref(db, `sites/${siteId}`), {
          name: cleanName,
          location: editSiteLocation.trim(),
        });
        setEditingSiteId(null);
        setStatusMsg(`Updated site "${cleanName}".`);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    }

    async function handleDeleteSite(site: Site) {
      if (!site?.id) return;
      if (!window.confirm(`Delete site "${site.name}"? This removes it from the site switcher.`)) {
        return;
      }
      setError("");
      try {
        await set(ref(db, `sites/${site.id}`), null);
        setStatusMsg(`Deleted site "${site.name}".`);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    }

  return (
    // PortalLayout = the common page frame (header/sidebar), with the title "Superadmin"
    <PortalLayout title="Superadmin">
      {loading && <LoadingCones />}

      {/* Show any validation, permission, or Firebase Auth creation error */}
      {error && <p className={styles.calloutDanger}>{error}</p>}

      {/* Show confirmation message after creating a user or updating a role */}
      {statusMsg && <p className={styles.calloutSuccess}>{statusMsg}</p>}

      {/* Show the cards only after the data has arrived */}
      {!loading && (
        <div className={styles.stack}>
          {/* ---------- CARD 0: create and list project sites ---------- */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h3 className={styles.sectionTitle}>Project Sites</h3>
                <p className={styles.cardHint}>Create sites and assign them to contractors or clients below</p>
              </div>
              <span className={styles.badgeNeutral}>{allSites.length} sites</span>
            </div>
            <form className={styles.formRow} onSubmit={handleCreateSite}>
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                placeholder="Site name (e.g. Riverside Tower)"
                required
              />
              <div style={{ position: "relative", flex: "1 1 200px", display: "flex" }}>
                <input
                  type="text"
                  value={siteLocation}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setSiteLocation(nextVal);
                    if (nextVal.trim().length < 3) {
                      setLocationSuggestions([]);
                      setShowSuggestions(false);
                    } else {
                      setShowSuggestions(true);
                    }
                  }}
                  placeholder="Location / address (e.g. 143 Park...)"
                  style={{ width: "100%" }}
                />
                {showSuggestions && locationSuggestions.length > 0 && (
                  <ul
                    style={{
                      position: "absolute",
                      top: "calc(100% + 4px)",
                      left: 0,
                      right: 0,
                      zIndex: 40,
                      margin: 0,
                      padding: "4px 0",
                      listStyle: "none",
                      background: "var(--color-surface)",
                      border: "1px solid var(--color-border-strong)",
                      borderRadius: "6px",
                      boxShadow: "var(--shadow-dialog)",
                      maxHeight: "220px",
                      overflowY: "auto",
                    }}
                  >
                    {locationSuggestions.map((item) => (
                      <li key={item.place_id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSiteLocation(item.display_name);
                            setSiteLat(String(item.lat));
                            setSiteLng(String(item.lon));
                            setLocationSuggestions([]);
                            setShowSuggestions(false);
                          }}
                          style={{
                            width: "100%",
                            textAlign: "left",
                            background: "transparent",
                            color: "var(--color-text)",
                            border: "none",
                            borderRadius: 0,
                            padding: "8px 12px",
                            fontSize: "0.84rem",
                            fontWeight: 500,
                            whiteSpace: "normal",
                            cursor: "pointer",
                          }}
                        >
                          {item.display_name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <input
                type="number"
                step="any"
                value={siteLat}
                onChange={(e) => setSiteLat(e.target.value)}
                placeholder="Lat (optional)"
              />
              <input
                type="number"
                step="any"
                value={siteLng}
                onChange={(e) => setSiteLng(e.target.value)}
                placeholder="Lng (optional)"
              />
              <button type="submit" disabled={creatingSite}>
                {creatingSite ? "Adding..." : "Add Site"}
              </button>
            </form>
            {allSites.length > 0 && (
              <ul className={styles.itemList}>
                {allSites.map((site) => (
                  <li key={site.id} className={styles.itemRow}>
                    <div className={styles.rowTop}>
                      <div>
                        <span className={styles.itemTitle}>{site.name}</span>
                        {site.location && <div className={styles.meta}>{site.location}</div>}
                      </div>
                      <div className={styles.meta}>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => {
                            setEditingSiteId(site.id);
                            setEditSiteName(site.name || "");
                            setEditSiteLocation(site.location || "");
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => handleDeleteSite(site)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    {editingSiteId === site.id && (
                      <form
                        className={styles.formRow}
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSaveSiteEdit(site.id);
                        }}
                      >
                        <input
                          type="text"
                          value={editSiteName}
                          onChange={(e) => setEditSiteName(e.target.value)}
                          placeholder="Site name"
                          required
                        />
                        <input
                          type="text"
                          value={editSiteLocation}
                          onChange={(e) => setEditSiteLocation(e.target.value)}
                          placeholder="Location / address"
                        />
                        <button type="submit">Save</button>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => setEditingSiteId(null)}
                        >
                          Cancel
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
          {/* ---------- CARD 1: form to create a new user ---------- */}
          {/* Card 1: Create a new Firebase user without logging out the Superadmin */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h3 className={styles.sectionTitle}>Add User &amp; Assign Role</h3>
                <p className={styles.cardHint}>Creates a Firebase account while keeping your admin session active</p>
              </div>
            </div>
            {/* Clicking submit runs handleCreateUser */}
            <form className={styles.formRow} onSubmit={handleCreateUser}>
              {/* Email box: whatever you type is saved into newEmail (this is called a controlled input) */}
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="User email"
                required
              />
              {/* Password box (a custom component with show/hide), at least 6 characters */}
              <PasswordInput
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Temp password (6+ chars)"
                minLength={6}
              />
              {/* Role dropdown: makes one option for every role in the ROLES list */}
              <select value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                <option value="">Unassigned</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {/* While creating, the button is disabled and its text changes (protects from double clicks) */}
              <button type="submit" disabled={creating}>
                {creating ? "Creating..." : "Create User"}
              </button>
            </form>
          </section>

          {/* ---------- CARD 2: table of all users ---------- */}
          {/* Card 2: Live table of all users in DB with role assignment controls */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.sectionTitle}>Registered Users &amp; Roles</h3>
              {/* Total number of users */}
              <span className={styles.badgeNeutral}>{userList.length} users</span>
            </div>
            {/* If there are no users show an "empty" message, otherwise show the table */}
            {userList.length === 0 ? (
              <p className={styles.emptyState}>No user profiles found yet.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Status</th>
                      <th>Current Role</th>
                      <th>Assign Role</th>
                      <th>Assigned Sites</th>
                      <th>Account Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* map = make one table row for every user */}
                    {userList.map((u) => {
                      // Small helper values for each row:
                      const isSelf = u.uid === user?.uid;                  // is this row me (the logged-in admin)?
                      const isSuspended = Boolean(u.suspended);           // is this user suspended (true/false)
                      const selectedRole = draftRoles[u.uid] ?? "";       // the role currently picked in the dropdown
                      const unchanged = selectedRole === (u.role || "");  // is the picked role the same as the saved one? (if yes, the Save button stays off)

                      return (
                        // key = a unique ID so React can tell each row apart
                        <tr key={u.uid}>
                          {/* Column 1: user's email and uid */}
                          <td>
                            <div>
                              <strong>{u.email || "No email saved"}</strong>
                            </div>
                            <div className={styles.monoCell}>{u.uid}</div>
                          </td>
                          {/* Column 2: Active (green) / Suspended (red) badge */}
                          <td>
                            <span className={isSuspended ? styles.badgeDanger : styles.badgeSuccess}>
                              {isSuspended ? "Suspended" : "Active"}
                            </span>
                          </td>
                          {/* Column 3: the currently saved role (or a yellow "Unassigned" badge) */}
                          <td>
                            <span className={u.role ? styles.badgeSuccess : styles.badgeWarning}>
                              {u.role || "Unassigned"}
                            </span>
                          </td>
                          {/* Column 4: dropdown to change the role + Save button */}
                          <td>
                            <div className={styles.formRow}>
                              <select
                                value={selectedRole}
                                // When the dropdown changes, only this user's draft role is updated
                                // (...prev = keep everything old, [u.uid] = change only this user's value)
                                onChange={(e) =>
                                  setDraftRoles((prev) => ({
                                    ...prev,
                                    [u.uid]: e.target.value,
                                  }))
                                }
                                disabled={isSelf}  // the admin cannot change their own role from here
                              >
                                <option value="">Unassigned</option>
                                {ROLES.map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => handleAssignRole(u.uid, u.email || "")}
                                // Disabled when: it is saving, or it is my own row, or the role has not changed
                                disabled={savingUid === u.uid || isSelf || unchanged}
                              >
                                {savingUid === u.uid ? "Saving..." : isSelf ? "Current Admin" : "Save Role"}
                              </button>
                            </div>
                          </td>
                          {/* Column 5: Multi-site access checkboxes for contractors and clients */}
                          <td>
                            {u.role === "superadmin" ? (
                              <span className={styles.badgeNeutral}>All sites</span>
                            ) : allSites.length === 0 ? (
                              <span className={styles.cardHint}>No sites yet</span>
                            ) : (
                              <div className={styles.meta}>
                                {allSites.map((site) => {
                                  const checked = Boolean(u.assignedSites?.[site.id]);
                                  return (
                                    <label
                                      key={site.id}
                                      style={{ display: "inline-flex", alignItems: "center", gap: 4, cursor: "pointer" }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => handleToggleUserSite(u.uid, u.email || "", site.id, checked)}
                                      />
                                      <span>{site.name}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                          {/* Column 6: Suspend/Reactivate + Delete buttons (hidden on my own row) */}
                          <td>
                            {!isSelf && (
                              <div className={styles.meta}>
                                <button
                                  type="button"
                                  className={styles.secondaryBtn}
                                  // Clicking does NOT act directly; it first puts the action "on hold" in pendingAction, which opens the popup
                                  onClick={() =>
                                    setPendingAction({
                                      type: isSuspended ? "reactivate" : "suspend",
                                      uid: u.uid,
                                      email: u.email || "",
                                    })
                                  }
                                >
                                  {isSuspended ? "Reactivate" : "Suspend"}
                                </button>
                                <button
                                  type="button"
                                  className={styles.secondaryBtn}
                                  // Delete is also confirmed through the popup first
                                  onClick={() =>
                                    setPendingAction({
                                      type: "delete",
                                      uid: u.uid,
                                      email: u.email || "",
                                    })
                                  }
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ---------- CONFIRM POPUP: "Are you sure?" ---------- */}
      {/* Confirmation warning modal before suspending, reactivating, or deleting a user */}
      {/* The popup shows only when pendingAction has something in it */}
      {pendingAction && (
        <ConfirmModal
          // Reactivate = yellow (warning), everything else = red (danger)
          tone={pendingAction.type === "reactivate" ? "warning" : "danger"}
          // Popup title depends on the type of action
          title={
            pendingAction.type === "delete"
              ? "Delete User Account?"
              : pendingAction.type === "suspend"
              ? "Suspend User Account?"
              : "Reactivate User Account?"
          }
          // Popup warning message
          message={
            pendingAction.type === "delete"
              ? `Permanently delete ${pendingAction.email || pendingAction.uid}? This removes both their Firebase login and role profile and cannot be undone.`
              : pendingAction.type === "suspend"
              ? `Suspend ${pendingAction.email || pendingAction.uid}? They will immediately lose portal access and see a suspended-account notice when trying to sign in.`
              : `Restore portal access for ${pendingAction.email || pendingAction.uid}?`
          }
          // Text on the confirm button
          confirmLabel={
            pendingAction.type === "delete"
              ? "Delete Account"
              : pendingAction.type === "suspend"
              ? "Suspend Account"
              : "Reactivate Account"
          }
          busy={actionBusy}                          // if the job is running, the button looks busy
          onConfirm={handleConfirmAction}            // "Yes" -> run the real job (Action 5)
          onCancel={() => setPendingAction(null)}    // "Cancel" -> drop the action on hold and close the popup
        />
      )}
    </PortalLayout>
  )
}

// Send this component out so other files (like the router) can use it
export default SuperAdminPage