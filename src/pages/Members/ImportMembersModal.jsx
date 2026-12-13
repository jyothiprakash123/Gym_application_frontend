import React, { useState, useEffect, useContext, useRef } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import "./ImportMembersModal.css";

// Robust CSV row parser handling quotes, escaped quotes, and commas
const parseCSVRow = (text) => {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const next = text[i + 1];
    if (c === '"') {
      if (inQuotes && next === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === "," && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += c;
    }
  }
  result.push(cur.trim());
  return result;
};

// Robust CSV text splitter into lines, respecting quoted multi-line content
const splitCSVLines = (text) => {
  const lines = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const next = text[i + 1];
    if (c === '"') {
      if (inQuotes && next === '"') {
        cur += '""';
        i++;
      } else {
        inQuotes = !inQuotes;
        cur += c;
      }
    } else if ((c === "\r" || c === "\n") && !inQuotes) {
      if (c === "\r" && next === "\n") {
        i++;
      }
      if (cur.trim().length > 0) {
        lines.push(cur);
      }
      cur = "";
    } else {
      cur += c;
    }
  }
  if (cur.trim().length > 0) {
    lines.push(cur);
  }
  return lines;
};

const ImportMembersModal = ({
  isOpen,
  onClose,
  onSuccess,
  selectedBranchId = "",
  selectedGymId = "",
}) => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";

  const fileInputRef = useRef(null);

  const [branches, setBranches] = useState([]);
  const [targetBranchId, setTargetBranchId] = useState("");
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [parsedRows, setParsedRows] = useState([]);
  const [validRows, setValidRows] = useState([]);
  const [invalidRows, setInvalidRows] = useState([]);

  const [importResult, setImportResult] = useState(null);

  // Fetch branches accessible to the user
  useEffect(() => {
    if (isOpen) {
      const fetchBranches = async () => {
        try {
          const res = await api.get("/branches", { params: { limit: 1000 } });
          const branchList = res.data?.data?.branches || [];
          setBranches(branchList);

          if (selectedBranchId && branchList.some((b) => b.id === selectedBranchId)) {
            setTargetBranchId(selectedBranchId);
          } else if (branchList.length > 0) {
            setTargetBranchId(branchList[0].id);
          }
        } catch (err) {
          console.error("Failed to fetch branches for import:", err);
        }
      };

      fetchBranches();
      resetState();
    }
  }, [isOpen, selectedBranchId]);

  const resetState = () => {
    setFile(null);
    setFileName("");
    setFileSize("");
    setError("");
    setParsedRows([]);
    setValidRows([]);
    setInvalidRows([]);
    setImportResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Keyboard shortcut for Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isOpen && e.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  // Download Sample Template CSV
  const handleDownloadSample = () => {
    const defaultBranchName =
      branches.find((b) => b.id === targetBranchId)?.name || "Erode Branch 1";
    const sampleRows = [
      "Name,Email,Phone,Gender,Date of Birth,Address,Emergency Contact Name,Emergency Contact Phone,Join Date,Branch,Status",
      `"Arun Kumar","arun.kumar@example.com","9876543210","Male","1995-04-12","12 Nehru St, City","Priya Kumar","9876543211","2026-01-15","${defaultBranchName}","Active"`,
      `"Pooja Sharma","pooja.sharma@example.com","9123456780","Female","1998-09-20","45 Cross Road, City","Ramesh Sharma","9123456789","2026-02-01","${defaultBranchName}","Active"`,
      `"Vijay Raj","","9845612345","Male","","","","","2026-03-01","${defaultBranchName}","Active"`,
    ];

    const blob = new Blob([sampleRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "Members_Import_Sample_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Process and Parse CSV File Content
  const processCSVFile = (selectedFile) => {
    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a valid CSV (.csv) file.");
      return;
    }

    setFile(selectedFile);
    setFileName(selectedFile.name);
    setFileSize(
      selectedFile.size > 1024 * 1024
        ? `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB`
        : `${(selectedFile.size / 1024).toFixed(1)} KB`
    );
    setError("");
    setParsing(true);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const lines = splitCSVLines(text);

        if (lines.length < 2) {
          setError("The CSV file must contain a header row and at least one member row.");
          setParsing(false);
          return;
        }

        const rawHeaders = parseCSVRow(lines[0]).map((h) =>
          h.toLowerCase().replace(/[^a-z0-9]/g, "")
        );

        // Header mapping
        const nameIdx = rawHeaders.findIndex((h) =>
          ["name", "fullname", "membername"].includes(h)
        );
        const phoneIdx = rawHeaders.findIndex((h) =>
          ["phone", "contact", "mobile", "cell", "phonenumber"].includes(h)
        );
        const emailIdx = rawHeaders.findIndex((h) =>
          ["email", "mail", "emailaddress"].includes(h)
        );
        const genderIdx = rawHeaders.findIndex((h) =>
          ["gender", "sex"].includes(h)
        );
        const dobIdx = rawHeaders.findIndex((h) =>
          ["dob", "dateofbirth", "birthdate"].includes(h)
        );
        const addressIdx = rawHeaders.findIndex((h) =>
          ["address", "location"].includes(h)
        );
        const emergencyNameIdx = rawHeaders.findIndex((h) =>
          ["emergencycontactname", "emergencyname", "contactperson"].includes(h)
        );
        const emergencyPhoneIdx = rawHeaders.findIndex((h) =>
          ["emergencycontactphone", "emergencyphone"].includes(h)
        );
        const healthNotesIdx = rawHeaders.findIndex((h) =>
          ["healthnotes", "medicalnotes", "notes"].includes(h)
        );
        const joinDateIdx = rawHeaders.findIndex((h) =>
          ["joindate", "dateofjoin", "joiningdate"].includes(h)
        );
        const branchIdx = rawHeaders.findIndex((h) =>
          ["branch", "branchname"].includes(h)
        );
        const statusIdx = rawHeaders.findIndex((h) =>
          ["status", "state"].includes(h)
        );

        if (nameIdx === -1 && phoneIdx === -1) {
          setError(
            "Could not detect required columns. Please ensure the CSV contains 'Name' and 'Phone' headers."
          );
          setParsing(false);
          return;
        }

        const rows = [];
        const valid = [];
        const invalid = [];

        for (let i = 1; i < lines.length; i++) {
          const cells = parseCSVRow(lines[i]);
          if (cells.length === 0 || cells.every((c) => !c.trim())) continue;

          const fullName = nameIdx !== -1 ? (cells[nameIdx] || "").trim() : "";
          const phone = phoneIdx !== -1 ? (cells[phoneIdx] || "").trim() : "";
          const cleanPhone = phone.replace(/\D/g, "");
          const email = emailIdx !== -1 ? (cells[emailIdx] || "").trim() : "";
          const gender = genderIdx !== -1 ? (cells[genderIdx] || "").trim() : "";
          const dob = dobIdx !== -1 ? (cells[dobIdx] || "").trim() : "";
          const address = addressIdx !== -1 ? (cells[addressIdx] || "").trim() : "";
          const emergencyName =
            emergencyNameIdx !== -1 ? (cells[emergencyNameIdx] || "").trim() : "";
          const emergencyPhone =
            emergencyPhoneIdx !== -1 ? (cells[emergencyPhoneIdx] || "").trim() : "";
          const healthNotes =
            healthNotesIdx !== -1 ? (cells[healthNotesIdx] || "").trim() : "";
          const joinDate = joinDateIdx !== -1 ? (cells[joinDateIdx] || "").trim() : "";
          const branchName = branchIdx !== -1 ? (cells[branchIdx] || "").trim() : "";
          const status = statusIdx !== -1 ? (cells[statusIdx] || "").trim() : "Active";

          let isValid = true;
          const reasons = [];

          if (!fullName) {
            isValid = false;
            reasons.push("Name is required");
          }

          if (!cleanPhone) {
            isValid = false;
            reasons.push("Phone is required");
          } else if (cleanPhone.length < 10 || cleanPhone.length > 15) {
            isValid = false;
            reasons.push("Phone must be 10-15 digits");
          }

          if (email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
              isValid = false;
              reasons.push("Invalid email format");
            }
          }

          const parsedObj = {
            rowNumber: i,
            fullName,
            phone: cleanPhone || phone,
            email,
            gender,
            dateOfBirth: dob,
            address,
            emergencyContactName: emergencyName,
            emergencyContactPhone: emergencyPhone,
            healthNotes,
            joinDate,
            branchName,
            status,
            isValid,
            reason: reasons.join("; "),
          };

          rows.push(parsedObj);
          if (isValid) {
            valid.push(parsedObj);
          } else {
            invalid.push(parsedObj);
          }
        }

        setParsedRows(rows);
        setValidRows(valid);
        setInvalidRows(invalid);

        if (rows.length === 0) {
          setError("No data rows found in the CSV file.");
        }
      } catch (err) {
        console.error("CSV parse error:", err);
        setError("Failed to parse the CSV file. Please verify its format.");
      } finally {
        setParsing(false);
      }
    };

    reader.onerror = () => {
      setError("Failed to read the selected file.");
      setParsing(false);
    };

    reader.readAsText(selectedFile);
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processCSVFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processCSVFile(e.dataTransfer.files[0]);
    }
  };

  // Submit parsed members to backend API
  const handleImportSubmit = async () => {
    if (validRows.length === 0) {
      setError("No valid member rows available to import.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.post("/members/import", {
        branchId: targetBranchId || undefined,
        members: validRows,
      });

      setImportResult({
        success: true,
        message: response.data?.message || "Import completed successfully.",
        data: response.data?.data,
      });

      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      console.error("Import API failed:", err);
      setError(
        err.response?.data?.message ||
          "Failed to import members. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="import-modal-overlay" onClick={loading ? undefined : onClose}>
      <div
        className="import-modal-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="import-modal-header">
          <div className="import-modal-header-content">
            <div className="import-modal-icon-badge">
              <i className="fa-solid fa-file-import"></i>
            </div>
            <div>
              <h2 className="import-modal-title">Import Members</h2>
              <p className="import-modal-sub">
                Upload a CSV file to bulk import members into FlexAura
              </p>
            </div>
          </div>
          <button
            className="import-modal-close"
            onClick={onClose}
            disabled={loading}
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="import-modal-body">
          {error && <div className="import-error-banner">{error}</div>}

          {/* Settings & Template Bar */}
          {!importResult && (
            <div className="import-settings-row">
              {branches.length > 0 && (
                <div className="import-branch-select-group">
                  <label htmlFor="import-branch-select">Target Branch:</label>
                  <select
                    id="import-branch-select"
                    className="import-branch-select"
                    value={targetBranchId}
                    onChange={(e) => setTargetBranchId(e.target.value)}
                    disabled={loading || branches.length === 1}
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                className="import-template-download-btn"
                onClick={handleDownloadSample}
                title="Download a pre-formatted sample CSV file"
              >
                <i className="fa-solid fa-download"></i> Sample CSV Template
              </button>
            </div>
          )}

          {/* Upload Zone */}
          {!importResult && !file && (
            <div
              className={`import-dropzone ${isDragging ? "dragging" : ""}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: "none" }}
                accept=".csv"
                onChange={handleFileChange}
              />
              <div className="import-dropzone-icon">
                <i className="fa-solid fa-cloud-arrow-up"></i>
              </div>
              <div className="import-dropzone-text">
                Click to browse or drag and drop your CSV file here
              </div>
              <div className="import-dropzone-subtext">
                Supports standard FlexAura Export files and custom CSVs (UTF-8, comma separated)
              </div>
            </div>
          )}

          {/* File Selected Chip */}
          {!importResult && file && (
            <div className="import-file-chip">
              <div className="import-file-chip-info">
                <i className="fa-solid fa-file-csv"></i>
                <div>
                  <div className="import-file-name">{fileName}</div>
                  <div className="import-file-size">
                    {fileSize} • {parsedRows.length} total rows detected
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="import-file-change-btn"
                onClick={() => {
                  resetState();
                  setTimeout(() => fileInputRef.current?.click(), 50);
                }}
                disabled={loading}
              >
                Change File
              </button>
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: "none" }}
                accept=".csv"
                onChange={handleFileChange}
              />
            </div>
          )}

          {/* Parsing State */}
          {parsing && (
            <div style={{ textAlign: "center", padding: "20px", color: "var(--text-secondary)" }}>
              <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: "8px" }}></i>
              Reading and validating CSV file...
            </div>
          )}

          {/* Preview & Stats */}
          {!importResult && parsedRows.length > 0 && !parsing && (
            <>
              <div className="import-stats-summary">
                <div className="import-stat-pill total">
                  <span className="import-stat-pill-label">Total Rows</span>
                  <span className="import-stat-pill-val">{parsedRows.length}</span>
                </div>
                <div className="import-stat-pill valid">
                  <span className="import-stat-pill-label">Ready to Import</span>
                  <span className="import-stat-pill-val">{validRows.length}</span>
                </div>
                {invalidRows.length > 0 && (
                  <div className="import-stat-pill invalid">
                    <span className="import-stat-pill-label">Invalid Rows</span>
                    <span className="import-stat-pill-val">{invalidRows.length}</span>
                  </div>
                )}
              </div>

              <div className="import-preview-wrapper">
                <div className="import-preview-table-scroll">
                  <table className="import-preview-table">
                    <thead>
                      <tr>
                        <th style={{ width: "40px" }}>#</th>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Email</th>
                        <th>Branch</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedRows.slice(0, 10).map((row, idx) => (
                        <tr
                          key={idx}
                          className={row.isValid ? "" : "row-invalid"}
                        >
                          <td>{idx + 1}</td>
                          <td>
                            <strong>{row.fullName || "—"}</strong>
                          </td>
                          <td>{row.phone || "—"}</td>
                          <td>{row.email || "—"}</td>
                          <td>
                            {row.branchName ||
                              branches.find((b) => b.id === targetBranchId)
                                ?.name ||
                              "—"}
                          </td>
                          <td>
                            {row.isValid ? (
                              <span className="import-status-badge ready">
                                <i className="fa-solid fa-check"></i> Ready
                              </span>
                            ) : (
                              <span
                                className="import-status-badge error"
                                title={row.reason}
                              >
                                <i className="fa-solid fa-triangle-exclamation"></i>{" "}
                                {row.reason}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {parsedRows.length > 10 && (
                  <div
                    style={{
                      padding: "8px 12px",
                      fontSize: "11px",
                      color: "var(--text-secondary)",
                      background: "var(--bg)",
                      textAlign: "center",
                      borderTop: "1px solid var(--border)",
                    }}
                  >
                    Showing first 10 of {parsedRows.length} rows
                  </div>
                )}
              </div>
            </>
          )}

          {/* Import Result Screen */}
          {importResult && (
            <div className="import-result-container">
              <div
                className={`import-result-banner ${
                  importResult.data?.skippedCount > 0 ? "warning" : "success"
                }`}
              >
                <div className="import-result-icon">
                  <i
                    className={`fa-solid ${
                      importResult.data?.skippedCount > 0
                        ? "fa-circle-exclamation"
                        : "fa-circle-check"
                    }`}
                  ></i>
                </div>
                <div className="import-result-text">
                  <div className="import-result-title">
                    {importResult.data?.importedCount > 0
                      ? "Import Completed Successfully"
                      : "No Members Imported"}
                  </div>
                  <div className="import-result-detail">
                    {importResult.data?.importedCount} member
                    {importResult.data?.importedCount === 1 ? "" : "s"} were added to the
                    database.
                    {importResult.data?.skippedCount > 0 &&
                      ` ${importResult.data?.skippedCount} were skipped due to duplicates or invalid data.`}
                  </div>
                </div>
              </div>

              {importResult.data?.skipped?.length > 0 && (
                <div className="import-skipped-list">
                  <div className="import-skipped-header">
                    Skipped Members ({importResult.data.skipped.length})
                  </div>
                  {importResult.data.skipped.map((s, idx) => (
                    <div key={idx} className="import-skipped-item">
                      <span>
                        <strong>Row {s.row}:</strong> {s.name} ({s.phone || "No phone"})
                      </span>
                      <span style={{ color: "#ef4444" }}>{s.reason}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="import-modal-footer">
          {importResult ? (
            <button
              type="button"
              className="import-btn-submit"
              onClick={onClose}
            >
              Done
            </button>
          ) : (
            <>
              <button
                type="button"
                className="import-btn-cancel"
                onClick={onClose}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="import-btn-submit"
                onClick={handleImportSubmit}
                disabled={loading || validRows.length === 0}
              >
                {loading ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i> Importing...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-file-import"></i>
                    {validRows.length > 0
                      ? `Import ${validRows.length} Member${
                          validRows.length === 1 ? "" : "s"
                        }`
                      : "Import Members"}
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImportMembersModal;
