import { useState } from "react";
import { useAppSelector } from "../../store/hooks";
import { updateUserProfile } from "./authActions";
import styles from "../../styles/Modal.module.scss";
import type { ChangeEvent } from "react";
import type { FormEvent } from "react";


export interface ProfileModalProps {
  onClose: () => void
}
// Compresses a chosen avatar image to a 160x160 JPEG Data URL for instant RTDB storage
function resizeAvatar(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if(!ctx) {reject(new Error("Canvas not supported."));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

// Modal for updating the signed-in user's display name and profile picture
export default function ProfileModal({ onClose }: ProfileModalProps) {
  const user = useAppSelector((state) => state.auth.user);
  const displayName = useAppSelector((state) => state.auth.displayName);
  const photoUrl = useAppSelector((state) => state.auth.photoUrl);
  const [name, setName] = useState(displayName || "");
  const [previewPhoto, setPreviewPhoto] = useState(photoUrl || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>)  {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setError("");
    try {
      const dataUrl = await resizeAvatar(selected);
      setPreviewPhoto(dataUrl);
    } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load image.");
    }
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await updateUserProfile({
        displayName: name,
        photoUrl: previewPhoto,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load image.");
    } finally {
      setSaving(false);
    }
  }

  const initial = (name.trim() || user?.email || "U")[0].toUpperCase();

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
      <div className={`${styles.dialog} ${styles.dialogWarning}`}>
        <div className={styles.header}>
          <div>
            <h3 id="profile-modal-title" className={styles.title}>Edit Profile</h3>
            <p className={styles.subtitle}>{user?.email}</p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form className={styles.body} onSubmit={handleSave}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {previewPhoto ? (
              <img
                src={previewPhoto}
                alt="Profile preview"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "2px solid var(--color-primary)",
                }}
              />
            ) : (
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  background: "var(--color-primary-soft)",
                  color: "var(--color-link)",
                  border: "2px solid var(--color-primary-border-soft)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "1.2rem",
                }}
              >
                {initial}
              </div>
            )}
            <label className={styles.field} style={{ flex: 1 }}>
              Profile Picture
              <input type="file" accept="image/*" onChange={handleFileChange} />
            </label>
          </div>

          <label className={styles.field}>
            Display Name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name (replaces email)"
            />
          </label>

          {error && <p style={{ color: "var(--color-danger)", margin: 0, fontSize: "0.85rem" }}>{error}</p>}

          <div className={styles.actions}>
            <button type="button" className={styles.cancelBtn} onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className={styles.primaryBtn} disabled={saving}>
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
