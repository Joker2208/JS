import { useContext, useEffect, useState } from "react"
import { onValue, push, ref, set, update } from "firebase/database"
import { db, createAccountAsAdmin } from "../firebase"
import PortalLayout from "../components/PortalLayout"
import LoadingCones from "../components/LoadingCones"
import PasswordInput from "../components/PasswordInput"
import ConfirmModal from "../components/ConfirmModal"
import { AuthContext } from "../context/AuthContext"
import { SiteContext } from "../context/siteContext"
import styles from "../styles/portal.module.scss"

const ROLES =["supervisor","safety","client","planner","manager","superadmin"];

const SuperAdminPage = () => {
    const { allSites } = useContext(SiteContext);
    const {user} = useContext(AuthContext);
    const [userList, setUserList] = useState([]);
    const [draftRoles, setDraftRoles] = useState({})
    const [loading, setLoading] =useState(true);
    const [error, setError] = useState("");
    const [statusMsg, setStatusMsg] = useState("");
    const [savingUid, setSavingUid] = useState(null);
    const [newEmail, setNewEmail] = useState("");
    const [newPass, setNewPass] = useState("");
    const [newRole, setNewRole] = useState("supervisor");
    const [creating, setCreating] = useState(false);
    // Holds pending { type: "suspend" | "reactivate" | "delete", uid, email } awaiting warning confirmation
    const [pendingAction, setPendingAction] = useState(null);
    const [siteName, setSiteName] = useState("");
    const [siteLocation, setSiteLocation] = useState("");
    const [creatingSite, setCreatingSite] = useState(false);
    const [actionBusy, setActionBusy] = useState(false);

    useEffect(() => {
      const unsubscribe = onValue(ref(db, "users"), (snap) => {
        if (snap.exists()) {
          const users = Object.entries(snap.val())
            .filter(([, data]) => data && typeof data === "object")
            .map(([uid, data]) => ({ uid, ...data }));
          setUserList(users);
          setDraftRoles(Object.fromEntries(users.map(({ uid, role }) => [uid, role || ""])));
        } else {
          setUserList([]);
          setDraftRoles({});
        }
        setLoading(false);
      }, (err) => {
        setError(err.message);
        setLoading(false);
      });

      return () => unsubscribe();
    }, []);

    // Sends an account lifecycle notification email via /api/notify-role and returns a status suffix
    async function sendAccountNotice({ email: targetEmail, role: assignedRole, type = "role" }) {
      if (!targetEmail || (type === "role" && !assignedRole)) {
        return ".";
      }
      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/notify-role", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ email: targetEmail, role: assignedRole, type }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          return ` — email failed: ${payload.error || "Email failed"}.`;
        }
        return " — notification email sent.";
      } catch (err) {
        return ` — email failed: ${err.message}.`;
      }
    }

    async function handleAssignRole(targetUid, targetEmail) {
        const nextRole = draftRoles[targetUid] || "";
        if(targetUid === user.uid && nextRole !== "superadmin"){
            setError("You cannot remove your own superadmin role");
            return;
        }
        setSavingUid(targetUid); 
        setError(""); 
        setStatusMsg("");

        try {
            await Promise.all([
                update(ref(db, "users/" + targetUid), { role: nextRole || null }),
                push(ref(db, "auditLog"), {
                    action: "user_role_updated",
                    actor: user.email,
                    role: "superadmin",
                    itemId: targetUid,
                    note: `${targetEmail || targetUid} -> ${nextRole || "unassigned"}`,
                    timestamp: new Date().toISOString(),
                }),
            ]);
            const baseMsg = `Updated ${targetEmail || targetUid} to ${nextRole || "unassigned"}`;
            if (targetEmail && nextRole) {
                setStatusMsg(`${baseMsg} — sending notification email...`);
                sendAccountNotice({ email: targetEmail, role: nextRole, type: "role" }).then((mailSuffix) => {
                    setStatusMsg(`${baseMsg}${mailSuffix}`);
                });
            } else {
                setStatusMsg(`${baseMsg}.`);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setSavingUid(null);
        }
    }

    async function handleCreateUser(e) {
        e.preventDefault();
        setCreating(true);
        setError("");
        setStatusMsg("");

        try {
            const created =  await createAccountAsAdmin(newEmail.trim(), newPass);
            await Promise.all([
                set(ref(db, "users/" + created.uid), {
                    email: created.email,
                    role: newRole || null,
                    createdAt: Date.now(),
                    createdBy: user.email,
                }),
                push(ref(db, "auditLog"), {
                    action: "user_created",
                    actor: user.email,
                    role: "superadmin",
                    itemId: created.uid,
                    note: `${created.email} (${newRole || "unassigned"})`,
                    timestamp: new Date().toISOString(),
                }),
            ]);
            const baseMsg = `Created ${created.email} (${newRole || "unassigned"})`;
            setNewEmail("");
            setNewPass("");
            if (created.email && newRole) {
                setStatusMsg(`${baseMsg} — sending notification email...`);
                sendAccountNotice({ email: created.email, role: newRole, type: "role" }).then((mailSuffix) => {
                    setStatusMsg(`${baseMsg}${mailSuffix}`);
                });
            } else {
                setStatusMsg(`${baseMsg}.`);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setCreating(false);
        }
    }

    // Executes Suspend, Reactivate, or Delete after the Superadmin confirms the warning popup
    async function handleConfirmAction() {
        if (!pendingAction) return;
        const { type, uid, email } = pendingAction;
        if (uid === user.uid) {
            setError("You cannot suspend or delete your own admin account.");
            setPendingAction(null);
            return;
        }

        setActionBusy(true);
        setError("");
        setStatusMsg("");

        try {
            if (type === "suspend" || type === "reactivate") {
                const nextSuspended = type === "suspend";
                await Promise.all([
                    update(ref(db, "users/" + uid), { suspended: nextSuspended }),
                    push(ref(db, "auditLog"), {
                        action: nextSuspended ? "user_suspended" : "user_reactivated",
                        actor: user.email,
                        role: "superadmin",
                        itemId: uid,
                        note: `${email || uid}`,
                        timestamp: new Date().toISOString(),
                    }),
                ]);
                const baseMsg = nextSuspended
                    ? `Suspended ${email || uid}. They can no longer sign in`
                    : `Reactivated ${email || uid}`;
                setPendingAction(null);
                if (email) {
                    setStatusMsg(`${baseMsg} — sending notification email...`);
                    sendAccountNotice({
                        email,
                        type: nextSuspended ? "suspended" : "reactivated",
                    }).then((mailSuffix) => {
                        setStatusMsg(`${baseMsg}${mailSuffix}`);
                    });
                } else {
                    setStatusMsg(`${baseMsg}.`);
                }
            } else if (type === "delete") {
                // Delete Auth and DB records first (skip inline SMTP wait), then send email in the background
                const token = await user.getIdToken();
                const res = await fetch("/api/delete-user", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ uid, email, sendEmail: false }),
                });
                const payload = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(payload.error || "Failed to delete user account.");
                }
                setPendingAction(null);
                const baseMsg = `Deleted ${email || uid}`;
                push(ref(db, "auditLog"), {
                    action: "user_deleted",
                    actor: user.email,
                    role: "superadmin",
                    itemId: uid,
                    note: `${email || uid}`,
                    timestamp: new Date().toISOString(),
                }).catch(() => {});
                if (email) {
                    setStatusMsg(`${baseMsg} — sending notification email...`);
                    sendAccountNotice({ email, type: "deleted" }).then((mailSuffix) => {
                        setStatusMsg(`${baseMsg}${mailSuffix}`);
                    });
                } else {
                    setStatusMsg(`${baseMsg}.`);
                }
            }
        } catch (err) {
            setError(err.message);
            setPendingAction(null);
        } finally {
            setActionBusy(false);
        }
    }

    async function handleCreateSite(e) {
      e.preventDefault();
      const cleanName = siteName.trim();
      if (!cleanName) return;
      setCreatingSite(true);
      setError("");
      setStatusMsg("");
      try {
        await push(ref(db, "sites"), {
          name: cleanName,
          location: siteLocation.trim(),
          createdAt: Date.now(),
          createdBy: user.email,
        });
        setSiteName("");
        setSiteLocation("");
        setStatusMsg(`Created site "${cleanName}".`);
      } catch (err) {
        setError(err.message);
      } finally {
        setCreatingSite(false);
      }
    }

    async function handleToggleUserSite(targetUid, targetEmail, siteId, currentlyAssigned) {
      setError("");
      try {
        await update(ref(db, `users/${targetUid}/assignedSites`), {
          [siteId]: currentlyAssigned ? null : true,
        });
        setStatusMsg(`Updated site access for ${targetEmail || targetUid}.`);
      } catch (err) {
        setError(err.message);
      }
    }

  return (
    <PortalLayout title="Superadmin">
      {/* Show loader while users list is fetched from Firebase */}
      {loading && <LoadingCones />}

      {/* Show any validation, permission, or Firebase Auth creation error */}
      {error && <p className={styles.calloutDanger}>{error}</p>}

      {/* Show confirmation message after creating a user or updating a role */}
      {statusMsg && <p className={styles.calloutSuccess}>{statusMsg}</p>}

      {!loading && (
        <div className={styles.stack}>
          {/* Card 1: Create a new Firebase user without logging out the Superadmin */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h3 className={styles.sectionTitle}>Add User &amp; Assign Role</h3>
                <p className={styles.cardHint}>Creates a Firebase account while keeping your admin session active</p>
              </div>
            </div>
            <form className={styles.formRow} onSubmit={handleCreateUser}>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="User email"
                required
              />
              <PasswordInput
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Temp password (6+ chars)"
                minLength={6}
              />
              <select value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                <option value="">Unassigned</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button type="submit" disabled={creating}>
                {creating ? "Creating..." : "Create User"}
              </button>
            </form>
          </section>

          {/* Card 2: Live table of all users in DB with role assignment controls */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.sectionTitle}>Registered Users &amp; Roles</h3>
              <span className={styles.badgeNeutral}>{userList.length} users</span>
            </div>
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
                      <th>Account Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userList.map((u) => {
                      const isSelf = u.uid === user.uid;
                      const isSuspended = Boolean(u.suspended);
                      const selectedRole = draftRoles[u.uid] ?? "";
                      const unchanged = selectedRole === (u.role || "");

                      return (
                        <tr key={u.uid}>
                          <td>
                            <div>
                              <strong>{u.email || "No email saved"}</strong>
                            </div>
                            <div className={styles.monoCell}>{u.uid}</div>
                          </td>
                          <td>
                            <span className={isSuspended ? styles.badgeDanger : styles.badgeSuccess}>
                              {isSuspended ? "Suspended" : "Active"}
                            </span>
                          </td>
                          <td>
                            <span className={u.role ? styles.badgeSuccess : styles.badgeWarning}>
                              {u.role || "Unassigned"}
                            </span>
                          </td>
                          <td>
                            <div className={styles.formRow}>
                              <select
                                value={selectedRole}
                                onChange={(e) =>
                                  setDraftRoles((prev) => ({
                                    ...prev,
                                    [u.uid]: e.target.value,
                                  }))
                                }
                                disabled={isSelf}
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
                                onClick={() => handleAssignRole(u.uid, u.email)}
                                disabled={savingUid === u.uid || isSelf || unchanged}
                              >
                                {savingUid === u.uid ? "Saving..." : isSelf ? "Current Admin" : "Save Role"}
                              </button>
                            </div>
                          </td>
                          <td>
                            {!isSelf && (
                              <div className={styles.meta}>
                                <button
                                  type="button"
                                  className={styles.secondaryBtn}
                                  onClick={() =>
                                    setPendingAction({
                                      type: isSuspended ? "reactivate" : "suspend",
                                      uid: u.uid,
                                      email: u.email,
                                    })
                                  }
                                >
                                  {isSuspended ? "Reactivate" : "Suspend"}
                                </button>
                                <button
                                  type="button"
                                  className={styles.secondaryBtn}
                                  onClick={() =>
                                    setPendingAction({
                                      type: "delete",
                                      uid: u.uid,
                                      email: u.email,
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

      {/* Confirmation warning modal before suspending, reactivating, or deleting a user */}
      {pendingAction && (
        <ConfirmModal
          tone={pendingAction.type === "reactivate" ? "warning" : "danger"}
          title={
            pendingAction.type === "delete"
              ? "Delete User Account?"
              : pendingAction.type === "suspend"
              ? "Suspend User Account?"
              : "Reactivate User Account?"
          }
          message={
            pendingAction.type === "delete"
              ? `Permanently delete ${pendingAction.email || pendingAction.uid}? This removes both their Firebase login and role profile and cannot be undone.`
              : pendingAction.type === "suspend"
              ? `Suspend ${pendingAction.email || pendingAction.uid}? They will immediately lose portal access and see a suspended-account notice when trying to sign in.`
              : `Restore portal access for ${pendingAction.email || pendingAction.uid}?`
          }
          confirmLabel={
            pendingAction.type === "delete"
              ? "Delete Account"
              : pendingAction.type === "suspend"
              ? "Suspend Account"
              : "Reactivate Account"
          }
          busy={actionBusy}
          onConfirm={handleConfirmAction}
          onCancel={() => setPendingAction(null)}
        />
      )}
    </PortalLayout>
  )
}

export default SuperAdminPage