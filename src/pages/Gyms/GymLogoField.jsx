import { useEffect, useRef, useState } from "react";
import { Upload, Trash2, Eye, X, AlertCircle } from "lucide-react";
import { Button } from "../../components/ui";
import { processLogoFile } from "../../utils/imageUtils";

/**
 * Reusable gym logo / member photo upload, preview, and clear control.
 */
const GymLogoField = ({
  value,
  onChange,
  disabled = false,
  label = "Gym Logo",
  placeholderIcon = "fa-solid fa-dumbbell",
  uploadLabel = "Upload Logo",
  changeLabel = "Change Logo",
}) => {
  const fileInputRef = useRef(null);
  const [logoError, setLogoError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setPreviewOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setLogoError("");
    try {
      setProcessing(true);
      const dataUrl = await processLogoFile(file);
      onChange(dataUrl);
    } catch (err) {
      setLogoError(err.message || "Failed to process logo");
    } finally {
      setProcessing(false);
    }
  };

  const handleRemove = () => {
    setLogoError("");
    onChange("");
  };

  return (
    <div className="ui-field">
      <label className="ui-field-label">{label}</label>
      <div className="gym-logo-field">
        {value ? (
          <button
            type="button"
            className="gym-logo-preview gym-logo-preview-clickable"
            onClick={() => setPreviewOpen(true)}
            title={`Preview ${label.toLowerCase()}`}
            aria-label={`Preview ${label.toLowerCase()}`}
          >
            <img src={value} alt={`${label} preview`} />
            <span className="gym-logo-eye-badge" aria-hidden="true">
              <Eye size={18} />
            </span>
          </button>
        ) : (
          <div className="gym-logo-preview">
            <i className={placeholderIcon} aria-hidden="true"></i>
          </div>
        )}
        <div className="gym-logo-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleFileChange}
            disabled={disabled || processing}
            hidden
          />
          <div className="gym-logo-buttons">
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={processing}
              icon={<Upload size={14} />}
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || processing}
            >
              {processing ? "Processing..." : value ? changeLabel : uploadLabel}
            </Button>
            {value && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={<Trash2 size={14} />}
                onClick={handleRemove}
                disabled={disabled || processing}
              >
                Remove
              </Button>
            )}
          </div>
          <span className="gym-logo-hint">PNG, JPG, WebP, or SVG (max 2 MB)</span>
        </div>
      </div>
      {logoError && (
        <div className="gym-logo-error">
          <AlertCircle size={13} />
          <span>{logoError}</span>
        </div>
      )}

      {previewOpen && value && (
        <div
          className="gym-logo-lightbox-overlay"
          onClick={() => setPreviewOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${label} preview`}
        >
          <div
            className="gym-logo-lightbox-card"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="gym-logo-lightbox-close"
              onClick={() => setPreviewOpen(false)}
              aria-label="Close preview"
            >
              <X size={16} />
            </button>
            <img src={value} alt={`${label} full preview`} />
          </div>
        </div>
      )}
    </div>
  );
};

export default GymLogoField;
