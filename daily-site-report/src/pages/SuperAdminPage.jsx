import { useContext, useEffect,useState } from "react"
import { onValue, push, ref, set, update } from "firebase/database"
import { db, createAccountAsAdmin } from "../firebase"
import PortalLayout from "../components/PortalLayout"
import LoadingCones from "../components/LoadingCones"
import { AuthContext } from "../context/AuthContext"
import styles from "../styles/portal.module.scss"

const ROLES =["supervisor","safety","client","planner","manager","superadmin"];

const SuperAdminPage = () => {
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
            await update(ref (db,"users/" + targetUid), {role: nextRole || null});
            await push(ref(db,"auditLog"), {
                action: "user_role_updated", 
                actor: user.email, 
                role: "superadmin",
                itemId: targetUid,
                note: `${targetEmail || targetUid} -> ${nextRole || "unassigned"}`,
                timestamp: new Date().toISOString()
            });
            setStatusMsg(`Updated ${targetEmail || targetUid} to ${nextRole || "unassigned"}.`);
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
            await set(ref(db,"users/" + created.uid),
            {
                email: created.email,
                role: newRole || null,
                createdAt: Date.now(),
                createdBy: user.email
            })
            await push(ref(db, "auditLog"), 
            { 
                action: "user_created", 
                actor: user.email, 
                role: "superadmin", 
                itemId: created.uid, 
                note:`${created.email} (${newRole || "unassigned"})`, 
                timestamp: new Date().toISOString() });
                setNewEmail("");
                setNewPass("");
                setStatusMsg(`Created ${created.email} (${newRole || "unassigned"}).`);
        } catch (err) {
            setError(err.message);
        } finally {
            setCreating(false);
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
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Temp password (6+ chars)"
                minLength={6}
                required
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
                      <th>Current Role</th>
                      <th>Assign Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userList.map((u) => {
                      const isSelf = u.uid === user.uid;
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
    </PortalLayout>
  )
}

export default SuperAdminPage