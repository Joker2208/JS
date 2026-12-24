import { FormEvent, useState } from "react";
import { push, ref, serverTimestamp, update } from "firebase/database";
import { db } from "../../firebase";
import { selectActiveSite, selectActiveSiteId } from "../../store/siteSlice";
import styles from "../../styles/portal.module.scss";
import { useAppSelector } from "../../store/hooks";
import type { SiteUpdate } from "../../types/models";

export default function SiteUpdatesCard() {
    const user = useAppSelector((state) => state.auth.user);
    const role = useAppSelector((state) => state.auth.role);
    const displayName = useAppSelector((state) => state.auth.displayName);
    const activeSiteId = useAppSelector(selectActiveSiteId);
    const activeSite = useAppSelector(selectActiveSite);
    const siteUpdates = useAppSelector((state) => state.data.siteUpdates);

    const [message, setMessage] = useState("");
    const [sensitive, setSensitive] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editText, setEditText] = useState("");
    const [dateFilter, setDateFilter] = useState(""); 

    async function handlePostUpdate(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const clean = message.trim();
        if(!clean || !activeSiteId || role === "client"){
            return;
        }
        setSaving(true);
        try {
            await push(ref(db, `siteContent/${activeSiteId}/updates`), {
                text: clean,
                authorName: displayName || user?.email || "",
                authorEmail: user?.email || "",
                authorUid: user?.uid || "",
                authorRole: role,
                sensitive,
                createdAt: Date.now()
            });
            setMessage("");
            setSensitive(false);

        } finally {
            setSaving(false);
        }
    }

    function isNoteMaker(note: SiteUpdate) {
        if (!user) return false;
        if (note.authorUid && note.authorUid === user.uid) return true;
        return Boolean(note.authorEmail && note.authorEmail === user.email);
    }

    async function handleRequestEdit(note: SiteUpdate) {
        const clean = editText.trim();
        if (!clean || !activeSiteId || role === "client") return;
        if (clean === note.text) {
            setEditingId(null);
            setEditText("");
            return;
        }

        const makerApproved = isNoteMaker(note);
        const mgrApproved = role === "manager";
        const requester = displayName || user?.email || "";

        if (makerApproved && mgrApproved) {
            await update(ref(db, `siteContent/${activeSiteId}/updates/${note.id}`), {
                text: clean,
                editedAt: serverTimestamp(),
                editedBy: requester,
                pendingEdit: null,
            });
            await push(ref(db, "auditLog"), {
                action: "site_update_edited",
                actor: requester,
                role,
                itemId: note.id,
                note: activeSite?.name || activeSiteId,
                timestamp: new Date().toISOString(),
            });
        } else {
            await update(ref(db, `siteContent/${activeSiteId}/updates/${note.id}`), {
                pendingEdit: {
                    text: clean,
                    requestedBy: requester,
                    requestedRole: role,
                    requestedAt: serverTimestamp(),
                    authorApproved: makerApproved,
                    managerApproved: mgrApproved,
                },
            });
        }

        setEditingId(null);
        setEditText("");
    }

    async function handleApproveEdit(note: SiteUpdate, approvalType: "author" | "manager") {
        if (!activeSiteId || !note?.pendingEdit) return;
        const nextAuthorApproved =
            approvalType === "author" ? true : Boolean(note.pendingEdit.authorApproved);
        const nextManagerApproved =
            approvalType === "manager" ? true : Boolean(note.pendingEdit.managerApproved);

        if (nextAuthorApproved && nextManagerApproved) {
            await update(ref(db, `siteContent/${activeSiteId}/updates/${note.id}`), {
                text: note.pendingEdit.text,
                editedAt: serverTimestamp(),
                editedBy: note.pendingEdit.requestedBy || "",
                pendingEdit: null,
            });
            await push(ref(db, "auditLog"), {
                action: "site_update_edit_approved",
                actor: displayName || user?.email || "",
                role,
                itemId: note.id,
                note: activeSite?.name || activeSiteId,
                timestamp: new Date().toISOString(),
            });
        } else {
            await update(ref(db, `siteContent/${activeSiteId}/updates/${note.id}/pendingEdit`), {
                authorApproved: nextAuthorApproved,
                managerApproved: nextManagerApproved,
            });
        }
    }

    async function handleRejectEdit(noteId: string) {
        if (!activeSiteId || !noteId) return;
        await update(ref(db, `siteContent/${activeSiteId}/updates/${noteId}`), {
            pendingEdit: null,
        });
    }

    if (!activeSiteId) {
        return (
            <section className={styles.card}>
                <p className={styles.emptyState}>No site assigned yet. Ask your Superadmin to assign a project site.</p>
            </section>
        );
    }

    const visibleUpdates = dateFilter
        ? siteUpdates.filter((u) => u.createdAt && new Date(u.createdAt).toISOString().slice(0, 10) === dateFilter)
        : siteUpdates;

    return (
        <section className={styles.card}>
            <div className={styles.cardHeader}>
                <div>
                    <h3 className={styles.sectionTitle}>Live Site Updates — {activeSite?.name}</h3>
                    <p className={styles.cardHint}>Real-time updates shared across site roles</p>
                </div>
                <div className={styles.meta}>
                    <input
                        type="date"
                        aria-label="Filter updates by date"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                        style={{
                            padding: "4px 8px",
                            borderRadius: "6px",
                            border: "1px solid var(--color-border-strong)",
                            background: "var(--color-bg-subtle)",
                            color: "var(--color-text)",
                            font: "inherit",
                            fontSize: "0.8rem",
                        }}
                    />
                    {dateFilter && (
                        <button type="button" className={styles.secondaryBtn} onClick={() => setDateFilter("")}>
                            All
                        </button>
                    )}
                    <span className={styles.badgeNeutral}>{visibleUpdates.length} updates</span>
                </div>
            </div>

            {role !== "client" && (
                <form className={styles.formRow} onSubmit={handlePostUpdate}>
                    <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Post a real-time site update..."
                        required
                    />
                    <label className={styles.meta} style={{ cursor: "pointer" }}>
                        <input
                            type="checkbox"
                            checked={sensitive}
                            onChange={(e) => setSensitive(e.target.checked)}
                        />
                        <span>Internal only (hide from Client)</span>
                    </label>
                    <button type="submit" disabled={saving}>
                        {saving ? "Posting..." : "Post Update"}
                    </button>
                </form>
            )}

            {visibleUpdates.length === 0 ? (
                <p className={styles.emptyState}>
                    {dateFilter ? `No updates posted on ${dateFilter}.` : "No live updates posted for this site yet."}
                </p>
            ) : (
                <ul className={styles.itemList}>
                    {visibleUpdates.map((u) => {
                        const maker = isNoteMaker(u);
                        const pending = u.pendingEdit;
                        const canApproveAuthor = Boolean(pending && maker && !pending.authorApproved);
                        const canApproveManager = Boolean(pending && role === "manager" && !pending.managerApproved);
                        const canReject = Boolean(pending && (maker || role === "manager"));

                        return (
                            <li key={u.id} className={styles.itemRow}>
                                <div className={styles.rowTop}>
                                    <span className={styles.itemTitle}>{u.text}</span>
                                    <div className={styles.meta}>
                                        {u.editedAt && <span className={styles.badgeNeutral}>Edited</span>}
                                        {u.sensitive && <span className={styles.badgeWarning}>Internal only</span>}
                                        {role !== "client" && !pending && editingId !== u.id && (
                                            <button
                                                type="button"
                                                className={styles.secondaryBtn}
                                                onClick={() => {
                                                    setEditingId(u.id);
                                                    setEditText(u.text || "");
                                                }}
                                            >
                                                Edit
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className={styles.meta}>
                                    <span className={styles.sourcePill}>{u.authorRole}</span>
                                    <span>{u.authorName || u.authorEmail}</span>
                                    {u.createdAt && <span>· {new Date(u.createdAt).toLocaleString()}</span>}
                                </div>

                                {role !== "client" && editingId === u.id && (
                                    <form
                                        className={styles.formRow}
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            handleRequestEdit(u);
                                        }}
                                    >
                                        <input
                                            type="text"
                                            value={editText}
                                            onChange={(e) => setEditText(e.target.value)}
                                            placeholder="Propose corrected note..."
                                            required
                                        />
                                        <button type="submit">Submit Edit</button>
                                        <button
                                            type="button"
                                            className={styles.secondaryBtn}
                                            onClick={() => {
                                                setEditingId(null);
                                                setEditText("");
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    </form>
                                )}

                                {role !== "client" && pending && (
                                    <div className={styles.calloutWarning}>
                                        <div>
                                            <strong>Pending Edit</strong> (by {pending.requestedBy}): &ldquo;{pending.text}&rdquo;
                                        </div>
                                        <div className={styles.meta} style={{ marginTop: 6 }}>
                                            <span className={pending.authorApproved ? styles.badgeSuccess : styles.badgeWarning}>
                                                Note Maker: {pending.authorApproved ? "Approved" : "Pending"}
                                            </span>
                                            <span className={pending.managerApproved ? styles.badgeSuccess : styles.badgeWarning}>
                                                Manager: {pending.managerApproved ? "Approved" : "Pending"}
                                            </span>
                                        </div>
                                        {(canApproveAuthor || canApproveManager || canReject) && (
                                            <div className={styles.formRow} style={{ marginTop: 8 }}>
                                                {canApproveAuthor && (
                                                    <button type="button" onClick={() => handleApproveEdit(u, "author")}>
                                                        Approve (Note Maker)
                                                    </button>
                                                )}
                                                {canApproveManager && (
                                                    <button type="button" onClick={() => handleApproveEdit(u, "manager")}>
                                                        Approve (Manager)
                                                    </button>
                                                )}
                                                {canReject && (
                                                    <button
                                                        type="button"
                                                        className={styles.secondaryBtn}
                                                        onClick={() => handleRejectEdit(u.id)}
                                                    >
                                                        Reject Edit
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}