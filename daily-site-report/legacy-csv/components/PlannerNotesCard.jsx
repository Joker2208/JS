// Import useState to control the new-note input field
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
  // Controlled text state for the "Add Note" input shown on PlannerPage
  const [noteText, setNoteText] = useState("");

  // Validates non-empty note text, delegates save to parent, and clears input on success
  async function handleSubmit(e) {
    // Stop browser page reload on form submit
    e.preventDefault();
    const clean = noteText.trim();
    // Guard: ignore blank notes or pages where adding notes is disabled
    if (!clean || !onAddNote) return;

    // Ask parent (PlannerPage) to write the note to Firebase
    const ok = await onAddNote(clean);
    // Clear the input field unless parent explicitly returned false on failure
    if (ok !== false) {
      setNoteText("");
    }
  }

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <h3 className={styles.sectionTitle}>Planner Notes</h3>
        <span className={styles.badgeNeutral}>{notes.length} {notes.length === 1 ? "note" : "notes"}</span>
      </div>

      {/* Only show the create-note form on PlannerPage (where onAddNote prop is passed) */}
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

      {/* Show empty state if there are no notes, otherwise render the note list */}
      {notes.length === 0 ? (
        <p className={styles.emptyState}>No planner notes yet.</p>
      ) : (
        <ul className={styles.itemList}>
          {/* Loop over each planner note and determine which approval badges/buttons apply */}
          {notes.map((item, idx) => {
            // Check whether Supervisor and Manager have already approved this note
            const supApproved = Boolean(item.supervisorApproved);
            const mgrApproved = Boolean(item.managerApproved);
            // Supervisor only gets "Approve Note" button while supervisorApproved is still false
            const canSupervisorApprove =
              actionRole === "supervisor" && !supApproved && onApproveNote;
            // Manager sees "Approve for Client" button while managerApproved is false (enabled after Supervisor)
            const canManagerApprove =
              actionRole === "manager" && !mgrApproved && onApproveNote;

            return (
              <li key={item.id || idx} className={styles.itemRow}>
                {/* Note message body */}
                <span className={styles.itemTitle}>{item.text}</span>
                {/* Author and creation timestamp */}
                <div className={styles.meta}>
                  <span className={styles.sourcePill}>Planner</span>
                  {item.author && <span>{item.author}</span>}
                  {item.createdAt && (
                    <span>· {new Date(item.createdAt).toLocaleString()}</span>
                  )}
                </div>

                {/* Internal roles see semantic green/amber Supervisor & Manager approval badges; Client hides this noise */}
                {showApprovalStatus && (
                  <div className={styles.meta}>
                    <span className={supApproved ? styles.badgeSuccess : styles.badgeWarning}>
                      Supervisor:{" "}
                      {supApproved
                        ? `Approved (${item.supervisorBy || "Supervisor"})`
                        : "Pending"}
                    </span>
                    <span className={mgrApproved ? styles.badgeSuccess : styles.badgeWarning}>
                      Manager:{" "}
                      {mgrApproved
                        ? `Approved (${item.managerBy || "Manager"})`
                        : "Pending"}
                    </span>
                  </div>
                )}

                {/* Step 1 approval button rendered on SupervisorPage */}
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

                {/* Step 2 final-release button rendered on ManagerPage (locked until Supervisor approves) */}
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
