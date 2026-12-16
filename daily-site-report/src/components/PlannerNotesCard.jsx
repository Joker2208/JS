import { useState } from "react";
import styles from "../styles/portal.module.scss";

// Reusable card for Planner notes across Planner, Supervisor, Manager, and Client portals.
const PlannerNotesCard = ({
  notes = [],
  onAddNote = null,
  saving = false,
  actionRole = null,
  onApproveNote = null,
  approvingId = null,
  showApprovalStatus = true,
}) => {
  const [noteText, setNoteText] = useState("");

  // Validates non-empty note text, delegates save to parent, and clears input on success
  async function handleSubmit(e) {
    e.preventDefault();
    const clean = noteText.trim();
    if (!clean || !onAddNote) return;

    const ok = await onAddNote(clean);
    if (ok !== false) {
      setNoteText("");
    }
  }

  return (
    <section className={styles.card}>
      <h3 className={styles.sectionTitle}>Planner Notes</h3>

      {onAddNote && (
        <form className={styles.formRow} onSubmit={handleSubmit}>
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Write a planner note for Supervisor, Manager & Client..."
            required
          />
          <button type="submit" disabled={saving || !noteText.trim()}>
            {saving ? "Saving..." : "Add Note"}
          </button>
        </form>
      )}

      {notes.length === 0 ? (
        <p>No planner notes yet.</p>
      ) : (
        <ul className={styles.itemList}>
          {notes.map((item, idx) => {
            const supApproved = Boolean(item.supervisorApproved);
            const mgrApproved = Boolean(item.managerApproved);
            const canSupervisorApprove =
              actionRole === "supervisor" && !supApproved && onApproveNote;
            const canManagerApprove =
              actionRole === "manager" && !mgrApproved && onApproveNote;

            return (
              <li key={item.id || idx} className={styles.itemRow}>
                <strong>{item.text}</strong>
                <div className={styles.meta}>
                  <span className={styles.sourcePill}>Planner</span>
                  {item.author && <span>{item.author}</span>}
                  {item.createdAt && (
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                  )}
                </div>

                {showApprovalStatus && (
                  <div className={styles.meta}>
                    <span className={styles.sourcePill}>
                      Supervisor:{" "}
                      {supApproved
                        ? `Approved (${item.supervisorBy || "Supervisor"})`
                        : "Pending"}
                    </span>
                    <span className={styles.sourcePill}>
                      Manager:{" "}
                      {mgrApproved
                        ? `Approved (${item.managerBy || "Manager"})`
                        : "Pending"}
                    </span>
                  </div>
                )}

                {canSupervisorApprove && (
                  <div className={styles.formRow}>
                    <button
                      type="button"
                      onClick={() => onApproveNote(item)}
                      disabled={approvingId === item.id}
                    >
                      {approvingId === item.id
                        ? "Approving..."
                        : "Approve Note"}
                    </button>
                  </div>
                )}

                {canManagerApprove && (
                  <div className={styles.formRow}>
                    <button
                      type="button"
                      onClick={() => onApproveNote(item)}
                      disabled={!supApproved || approvingId === item.id}
                    >
                      {approvingId === item.id
                        ? "Approving..."
                        : supApproved
                        ? "Approve for Client"
                        : "Waiting for Supervisor Approval"}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default PlannerNotesCard;
