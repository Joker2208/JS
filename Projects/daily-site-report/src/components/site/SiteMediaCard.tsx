import { useState, useRef, ChangeEvent, FormEvent, DragEvent } from "react";
import { useAppSelector } from "../../store/hooks";
import { push, ref, serverTimestamp, update } from "firebase/database";
import { db } from "../../firebase";
import { selectActiveSite, selectActiveSiteId } from "../../store/siteSlice";
import styles from "../../styles/portal.module.scss";

// Compresses uploaded site photos to <= 1000px JPEG Data URLs so uploads work without Blaze Storage
function compressImage(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read image file."));
        reader.onload = () => {
            if (typeof reader.result !== "string") {
                reject(new Error("Could not read image file."));
                return;
            }
            const img = new Image();
            img.onerror = () => reject(new Error("Invalid image file."));
            img.onload = () => {
                const maxDim = 1000;
                const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                const width = Math.round(img.width * scale);
                const height = Math.round(img.height * scale);
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const context = canvas.getContext("2d");
                if (!context) {
                    reject(new Error("Could not create image canvas."));
                    return;
                }
                context.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL("image/jpeg", 0.8));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
    });
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const BLOCKED_EXT = /\.(exe|bat|cmd|sh|msi|ps1|vbs|js|mjs|html|htm|svg)$/i;

function validateFile(file: File) : string {
    if (BLOCKED_EXT.test(file.name)) {
        return `Blocked file type: ${file.name}`;
    }
    if (file.size > MAX_FILE_BYTES) {
        return `${file.name} is too large (max 5 MB).`;
    }
    return "";
}

const SiteMediaCard = () => {
    const user = useAppSelector((state) => state.auth.user);
    const role = useAppSelector((state) => state.auth.role);
    const displayName = useAppSelector((state) => state.auth.displayName);
    const activeSiteId = useAppSelector(selectActiveSiteId);
    const activeSite = useAppSelector(selectActiveSite);
    const siteMedia = useAppSelector((state) => state.data.siteMedia);
    const [files, setFiles] = useState<File[]>([]);
    const [caption, setCaption] = useState("");
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    function enqueueFiles(picked: File[]) {
        if (!picked.length) return;
        const valid: File[] = [];
        const errors: string[] = [];
        for (const f of picked) {
            const err = validateFile(f);
            if (err) errors.push(err);
            else valid.push(f);
        }
        setUploadError(errors.join(" "));
        if (!valid.length) return;
        setFiles((prev) => {
            const seen = new Set(prev.map((f) => `${f.name}-${f.size}`));
            const next = [...prev];
            for (const f of valid) {
                const key = `${f.name}-${f.size}`;
                if (!seen.has(key)) {
                    seen.add(key);
                    next.push(f);
                }
            }
            return next;
        });
    }

    function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
        enqueueFiles(Array.from(e.target.files || []));
        e.target.value = "";
    }

    function handleDragOver(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        setIsDragging(true);
    }

    function handleDragLeave(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        setIsDragging(false);
    }

    function handleDrop(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        setIsDragging(false);
        enqueueFiles(Array.from(e.dataTransfer.files || []));
    }

    function handleRemoveQueuedFile(index: number) {
        setFiles((prev) => prev.filter((_, i) => i !== index));
    }

    async function handleUpload(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (files.length === 0 || !activeSiteId || role === "client") {
            return;
        }
        for (const f of files) {
            const err = validateFile(f);
            if (err) {
                setUploadError(err);
                return;
            }
        }

        setUploading(true);
        setUploadError("");
        try {
            for (const f of files) {
                const isImage = f.type?.startsWith("image/");
                const url = isImage ? await compressImage(f) : await readFileAsDataUrl(f);

                await push(ref(db, `siteContent/${activeSiteId}/media`), {
                    url,
                    fileName: f.name,
                    fileType: f.type || "",
                    caption: caption.trim(),
                    uploadedBy: displayName || user?.email || "",
                    uploadedRole: role,
                    managerApproved: role === "manager",
                    createdAt: serverTimestamp(),
                });
            }
            setFiles([]);
            setCaption("");
        } catch (error) {
            setUploadError(error instanceof Error ? error.message : "Upload failed.");
        } finally {
            setUploading(false);
        }
    }

    async function handleApproveMedia(id: string) {
        if (!activeSiteId || !id || role !== "manager") {
            return;
        }
        await update(ref(db, `siteContent/${activeSiteId}/media/${id}`), {
            managerApproved: true,
            approvedBy: displayName || user?.email || "",
            approvedAt: serverTimestamp()
        })
        await push(ref(db, "auditLog"), {
            action: "site_media_approved",
            actor: user?.email || "",
            role,
            itemId: id,
            note: activeSite?.name || activeSiteId,
            timestamp: new Date().toISOString(),
        });
    }

    if (!activeSiteId) {
        return null;
    }

    return (
        <section className={styles.card}>
            <div className={styles.cardHeader}>
                <div>
                    <h3 className={styles.sectionTitle}>Site Photos &amp; Files — {activeSite?.name}</h3>
                    <p className={styles.cardHint}>
                        {role === "client"
                            ? "Approved project images and files"
                            : "Uploads become visible to Client only after Site Manager approval"}
                    </p>
                </div>
                <span className={styles.badgeNeutral}>{siteMedia.length} files</span>
            </div>

            {role !== "client" && (
                <>
                    <form onSubmit={handleUpload}>
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    fileInputRef.current?.click();
                                }
                            }}
                            style={{
                                border: `2px dashed ${isDragging ? "var(--color-accent)" : "var(--color-border)"}`,
                                borderRadius: 10,
                                padding: "18px 14px",
                                textAlign: "center",
                                cursor: "pointer",
                                marginBottom: 10,
                                background: isDragging ? "rgba(249, 115, 22, 0.08)" : "transparent",
                                transition: "border-color 0.15s ease, background 0.15s ease",
                            }}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                onChange={handleFileSelect}
                                style={{ display: "none" }}
                            />
                            <p style={{ margin: 0, fontWeight: 600 }}>
                                {isDragging ? "Drop files here" : "Drag & drop files or photos here, or click to browse"}
                            </p>
                            <p className={styles.cardHint} style={{ margin: "4px 0 0" }}>
                                Max 5 MB per file or image · Multiple files allowed
                            </p>
                        </div>

                        <div className={styles.formRow}>
                            <input
                                type="text"
                                value={caption}
                                onChange={(e) => setCaption(e.target.value)}
                                placeholder="Caption or update note (optional)"
                            />
                            <button type="submit" disabled={uploading || files.length === 0}>
                                {uploading
                                    ? "Uploading..."
                                    : files.length > 1
                                        ? `Upload ${files.length} Files`
                                        : "Upload File"}
                            </button>
                        </div>
                    </form>

                    {files.length > 0 && (
                        <div className={styles.meta} style={{ marginTop: 10 }}>
                            {files.map((f, idx) => (
                                <span
                                    key={`${f.name}-${f.size}`}
                                    className={styles.sourcePill}
                                    style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 8px" }}
                                >
                                    <span>{f.name}</span>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveQueuedFile(idx)}
                                        aria-label={`Remove ${f.name}`}
                                        title={`Remove ${f.name}`}
                                        style={{
                                            background: "none",
                                            border: "none",
                                            color: "var(--color-danger)",
                                            cursor: "pointer",
                                            fontWeight: 700,
                                            fontSize: "0.9rem",
                                            lineHeight: 1,
                                            padding: "0 2px",
                                        }}
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </>
            )}

            {uploadError && <p className={styles.calloutDanger}>{uploadError}</p>}

            {siteMedia.length === 0 ? (
                <p className={styles.emptyState}>
                    {role === "client"
                        ? "No approved photos or files for this site yet."
                        : "No photos or files uploaded for this site yet."}
                </p>
            ) : (
                <ul className={styles.itemList}>
                    {siteMedia.map((item) => {
                        const isImage = item.fileType?.startsWith("image/");
                        return (
                            <li key={item.id} className={styles.itemRow}>
                                <div className={styles.rowTop}>
                                    <span className={styles.itemTitle}>
                                        {item.caption || item.fileName}
                                    </span>
                                    {role !== "client" && (
                                        <span className={item.managerApproved ? styles.badgeSuccess : styles.badgeWarning}>
                                            {item.managerApproved ? "Manager Approved" : "Pending Manager Approval"}
                                        </span>
                                    )}
                                </div>

                                {isImage ? (
                                    <a href={item.url} target="_blank" rel="noopener noreferrer">
                                        <img
                                            src={item.url}
                                            alt={item.caption || item.fileName}
                                            style={{
                                                maxWidth: "260px",
                                                width: "100%",
                                                maxHeight: "180px",
                                                objectFit: "cover",
                                                borderRadius: "8px",
                                                border: "1px solid var(--color-border)",
                                            }}
                                        />
                                    </a>
                                ) : (
                                    <div className={styles.meta}>
                                        <a href={item.url} download={item.fileName} target="_blank" rel="noopener noreferrer">
                                            Download: {item.fileName}
                                        </a>
                                    </div>
                                )}

                                <div className={styles.meta}>
                                    <span className={styles.sourcePill}>{item.uploadedRole}</span>
                                    <span>{item.uploadedBy}</span>
                                    {item.approvedBy && <span>· Approved by: {item.approvedBy}</span>}
                                </div>

                                {!item.managerApproved && role === "manager" && (
                                    <div className={styles.formRow}>
                                        <button type="button" onClick={() => handleApproveMedia(item.id)}>
                                            Approve for Client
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
}

export default SiteMediaCard