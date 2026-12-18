import { useContext, useState } from "react";
import { push, ref, serverTimestamp, update } from "firebase/database";
import { db } from "../firebase";
import { AuthContext } from "../context/AuthContext";
import { DataContext } from "../context/DataContext";
import { SiteContext } from "../context/siteContext";
import styles from "../styles/portal.module.scss";

// Compresses uploaded site photos to <= 1000px JPEG Data URLs so uploads work without Blaze Storage
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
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
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

const SiteMediaCard = () => {
    const { user, role, displayName } = useContext(AuthContext);
    const { activeSiteId, activeSite} = useContext(SiteContext);
    const { siteMedia} = useContext(DataContext);
    const [files, setFiles] = useState([]);
    const [caption, setCaption] = useState("");
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");

    function handleFileSelect(e) {
        const picked = Array.from(e.target.files || []);
        if (!picked.length) return;
        setUploadError("");
        setFiles((prev) => {
            const seen = new Set(prev.map((f) => `${f.name}-${f.size}`));
            const next = [...prev];
            for (const f of picked) {
                const key = `${f.name}-${f.size}`;
                if (!seen.has(key)) {
                    seen.add(key);
                    next.push(f);
                }
            }
            return next;
        });
        e.target.value = "";
    }

    function handleRemoveQueuedFile(index) {
        setFiles((prev) => prev.filter((_, i) => i !== index));
    }

    async function handleUpload(e) {
        e.preventDefault();
        if (files.length === 0 || !activeSiteId || role === "client") {
            return;
        }
        const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
        const MAX_DOC_BYTES = 2 * 1024 * 1024;
        const blockedExt = /\.(exe|bat|cmd|sh|msi|ps1|vbs|js|mjs|html|htm|svg)$/i;

        for (const f of files) {
            const isImage = f.type?.startsWith("image/");
            if (blockedExt.test(f.name)) {
                setUploadError(`Blocked file type: ${f.name}`);
                return;
            }
            if (isImage && f.size > MAX_IMAGE_BYTES) {
                setUploadError(`${f.name} is too large (max 10 MB for images).`);
                return;
            }
            if (!isImage && f.size > MAX_DOC_BYTES) {
                setUploadError(`${f.name} is too large (max 2 MB for non-image files).`);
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
          setUploadError(error.message);
        } finally {
          setUploading(false);
        }
    }

    async function handleApproveMedia (id) {
        if(!activeSiteId || !id || role !== "manager"){
            return;
        }
        await update(ref(db,`siteContent/${activeSiteId}/media/${id}`), {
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
                    <form className={styles.formRow} onSubmit={handleUpload}>
                        <input
                            type="file"
                            multiple
                            onChange={handleFileSelect}
                        />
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