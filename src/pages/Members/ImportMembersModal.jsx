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

  const [gyms, setGyms] = useState([]);
  const [targetGymId, setTargetGymId] = useState("");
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
  const [inspectedErrorRow, setInspectedErrorRow] = useState(null);
  const [previewFilter, setPreviewFilter] = useState("all");
  const [previewPage, setPreviewPage] = useState(1);
  const [previewPageSize, setPreviewPageSize] = useState(10);
  const [skippedPage, setSkippedPage] = useState(1);
  const [skippedPageSize, setSkippedPageSize] = useState(10);

  const [importResult, setImportResult] = useState(null);

  const getPageNumbers = (currentPage, totalPages) => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (currentPage <= 3) {
      pages.push(1, 2, 3, 4, "...", totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
    }
    return pages;
  };

  const renderPaginationFooter = ({
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    onPageChange,
    onPageSizeChange,
    itemLabel,
  }) => {
    if (totalItems === 0) return null;
    const startEntry = (currentPage - 1) * pageSize + 1;
    const endEntry = Math.min(currentPage * pageSize, totalItems);

    return (
      <div className="import-pagination-bar">
        <div className="import-footer-info">
          <span>
            Showing {startEntry}–{endEntry} of {totalItems} {itemLabel}
          </span>
          <select
            className="import-limit-select"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        {totalPages > 1 && (
          <div className="import-pagination">
            <button
              type="button"
              className="import-pg-btn"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
            >
              <i className="fa-solid fa-chevron-left" style={{ fontSize: "10px" }}></i>
            </button>
            {getPageNumbers(currentPage, totalPages).map((page, index) => (
              <button
                key={index}
                type="button"
                className={`import-pg-btn ${page === currentPage ? "active" : ""}`}
                onClick={() => page !== "..." && onPageChange(page)}
                disabled={page === "..."}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              className="import-pg-btn"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(currentPage + 1)}
            >
              <i className="fa-solid fa-chevron-right" style={{ fontSize: "10px" }}></i>
            </button>
          </div>
        )}
      </div>
    );
  };

  // Fetch gyms (for system-admin) and branches accessible to the user
  useEffect(() => {
    if (isOpen) {
      const fetchBranchesAndGyms = async () => {
        try {
          const branchPromise = api.get("/branches", { params: { limit: 1000 } });
          const gymPromise =
            userRole === "system-admin"
              ? api.get("/gyms", { params: { limit: 1000 } })
              : Promise.resolve(null);

          const [branchRes, gymRes] = await Promise.all([branchPromise, gymPromise]);
          const branchList = branchRes.data?.data?.branches || [];
          setBranches(branchList);

          if (userRole === "system-admin") {
            const gymList = gymRes?.data?.data?.gyms || [];
            setGyms(gymList);

            let initialGymId = "";
            if (selectedGymId && gymList.some((g) => g.id === selectedGymId)) {
              initialGymId = selectedGymId;
            } else if (selectedBranchId) {
              const matchedBranch = branchList.find((b) => b.id === selectedBranchId);
              if (matchedBranch?.gym_id) {
                initialGymId = matchedBranch.gym_id;
              }
            }
            if (!initialGymId && gymList.length > 0) {
              initialGymId = gymList[0].id;
            }

            setTargetGymId(initialGymId);
            const gymBranches = branchList.filter((b) => b.gym_id === initialGymId);
            if (selectedBranchId && gymBranches.some((b) => b.id === selectedBranchId)) {
              setTargetBranchId(selectedBranchId);
            } else if (gymBranches.length > 0) {
              setTargetBranchId(gymBranches[0].id);
            } else {
              setTargetBranchId("");
            }
          } else {
            if (selectedBranchId && branchList.some((b) => b.id === selectedBranchId)) {
              setTargetBranchId(selectedBranchId);
            } else if (branchList.length > 0) {
              setTargetBranchId(branchList[0].id);
            } else {
              setTargetBranchId("");
            }
          }
        } catch (err) {
          console.error("Failed to fetch branches/gyms for import:", err);
        }
      };

      fetchBranchesAndGyms();
      resetState();
    }
  }, [isOpen, selectedBranchId, selectedGymId, userRole]);

  const visibleBranches =
    userRole === "system-admin"
      ? branches.filter((b) => b.gym_id === targetGymId)
      : branches;

  const handleGymChange = (newGymId) => {
    setTargetGymId(newGymId);
    const gymBranches = branches.filter((b) => b.gym_id === newGymId);
    setTargetBranchId(gymBranches.length > 0 ? gymBranches[0].id : "");
  };

  const resetState = () => {
    setFile(null);
    setFileName("");
    setFileSize("");
    setError("");
    setParsedRows([]);
    setValidRows([]);
    setInvalidRows([]);
    setInspectedErrorRow(null);
    setPreviewFilter("all");
    setPreviewPage(1);
    setSkippedPage(1);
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
      branches.find((b) => b.id === targetBranchId)?.name || "Main Branch";
    const sampleRows = [
      "Name,Email,Phone,Gender,Date of Birth,Country,State,City,Address,Pincode,Emergency Contact Name,Emergency Contact Phone,Health Notes,Join Date,Branch,Status",
      `"Arun Kumar","arun.kumar@example.com","9876543210","Male","1995-04-12","India","Tamil Nadu","Salem","12 Nehru St","637303","Priya Kumar","9876543211","No known allergies","2026-01-15","${defaultBranchName}","Active"`,
      `"Pooja Sharma","pooja.sharma@example.com","9123456780","Female","1998-09-20","India","Tamil Nadu","Erode","45 Cross Road","638001","Ramesh Sharma","9123456789","Mild knee pain","2026-02-01","${defaultBranchName}","Active"`,
      `"Vijay Raj","","9845612345","Male","","India","Tamil Nadu","Chennai","","600001","","","","2026-03-01","${defaultBranchName}","Active"`,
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
        const countryIdx = rawHeaders.findIndex((h) =>
          ["country"].includes(h)
        );
        const stateIdx = rawHeaders.findIndex((h) =>
          ["state", "province"].includes(h)
        );
        const cityIdx = rawHeaders.findIndex((h) =>
          ["city", "town"].includes(h)
        );
        const addressIdx = rawHeaders.findIndex((h) =>
          ["address", "location"].includes(h)
        );
        const pincodeIdx = rawHeaders.findIndex((h) =>
          ["pincode", "postalcode", "zipcode", "zip"].includes(h)
        );
        const profilePhotoUrlIdx = rawHeaders.findIndex((h) =>
          ["profilephotourl", "photourl", "avatar"].includes(h)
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

        if (nameIdx === -1 || phoneIdx === -1) {
          const missingCols = [];
          if (nameIdx === -1) missingCols.push("'Name'");
          if (phoneIdx === -1) missingCols.push("'Phone'");
          setError(
            `Missing CSV header(s): ${missingCols.join(" and ")}. Please add the header row in the correct format (e.g. Name, Email, Phone, Gender, Date of Birth, Country, State, City, Address, Pincode, Emergency Contact Name, Emergency Contact Phone, Health Notes, Join Date, Branch, Status) or download the Sample CSV Template.`
          );
          setParsing(false);
          return;
        }

        const isValidDateInput = (val) => {
          if (!val) return true;
          if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
            const d = new Date(`${val}T00:00:00`);
            return !isNaN(d.getTime());
          }
          const parts = val.split(/[\/\-\.]/);
          if (parts.length === 3) {
            if (parts[0].length === 4) {
              const iso = `${parts[0]}-${String(parts[1]).padStart(2, "0")}-${String(parts[2]).padStart(2, "0")}`;
              return !isNaN(new Date(`${iso}T00:00:00`).getTime());
            }
            if (parts[2].length === 4) {
              const p0 = parseInt(parts[0], 10);
              const p1 = parseInt(parts[1], 10);
              const month = p0 > 12 ? p1 : p0;
              const day = p0 > 12 ? p0 : p1;
              const iso = `${parts[2]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              return !isNaN(new Date(`${iso}T00:00:00`).getTime());
            }
          }
          return !isNaN(new Date(val).getTime());
        };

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
          const country = countryIdx !== -1 ? (cells[countryIdx] || "").trim() : "";
          const state = stateIdx !== -1 ? (cells[stateIdx] || "").trim() : "";
          const city = cityIdx !== -1 ? (cells[cityIdx] || "").trim() : "";
          const address = addressIdx !== -1 ? (cells[addressIdx] || "").trim() : "";
          const pincode = pincodeIdx !== -1 ? (cells[pincodeIdx] || "").trim() : "";
          const profilePhotoUrl =
            profilePhotoUrlIdx !== -1 ? (cells[profilePhotoUrlIdx] || "").trim() : "";
          const emergencyName =
            emergencyNameIdx !== -1 ? (cells[emergencyNameIdx] || "").trim() : "";
          const emergencyPhone =
            emergencyPhoneIdx !== -1 ? (cells[emergencyPhoneIdx] || "").trim() : "";
          const cleanEmergencyPhone = emergencyPhone.replace(/\D/g, "");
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
          } else if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
            isValid = false;
            reasons.push("Phone must be a valid 10-digit mobile number starting with 6-9");
          }

          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            isValid = false;
            reasons.push("Invalid email format");
          }

          if (gender && !["male", "female", "other"].includes(gender.toLowerCase())) {
            isValid = false;
            reasons.push("Gender must be Male, Female, or Other");
          }

          if (dob) {
            if (!isValidDateInput(dob)) {
              isValid = false;
              reasons.push("Invalid Date of Birth format (expected YYYY-MM-DD)");
            } else {
              const dobDate = new Date(dob);
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              if (dobDate > today) {
                isValid = false;
                reasons.push("Date of Birth cannot be in the future");
              }
            }
          }

          if (joinDate && !isValidDateInput(joinDate)) {
            isValid = false;
            reasons.push("Invalid Join Date format (expected YYYY-MM-DD)");
          }

          if (pincode && !/^\d{6}$/.test(pincode)) {
            isValid = false;
            reasons.push("Pincode must be a 6-digit number");
          }

          if (emergencyPhone && !/^[6-9]\d{9}$/.test(cleanEmergencyPhone)) {
            isValid = false;
            reasons.push("Emergency phone must be a valid 10-digit mobile number starting with 6-9");
          }

          if (status && !["active", "inactive"].includes(status.toLowerCase())) {
            isValid = false;
            reasons.push("Status must be Active or Inactive");
          }

          const parsedObj = {
            rowNumber: i,
            fullName,
            phone: cleanPhone || phone,
            email,
            gender,
            dateOfBirth: dob,
            country,
            state,
            city,
            address,
            pincode,
            profilePhotoUrl: profilePhotoUrl || null,
            emergencyContactName: emergencyName,
            emergencyContactPhone: cleanEmergencyPhone || emergencyPhone,
            healthNotes,
            joinDate,
            branchName,
            status: status || "Active",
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
        setPreviewFilter("all");
        setPreviewPage(1);
        setInspectedErrorRow(null);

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

      setSkippedPage(1);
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
              {userRole === "system-admin" && gyms.length > 0 && (
                <div className="import-branch-select-group">
                  <label htmlFor="import-gym-select">Target Gym:</label>
                  <select
                    id="import-gym-select"
                    className="import-branch-select"
                    value={targetGymId}
                    onChange={(e) => handleGymChange(e.target.value)}
                    disabled={loading || gyms.length === 1}
                  >
                    {gyms.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(userRole === "system-admin" || visibleBranches.length > 0) && (
                <div className="import-branch-select-group">
                  <label htmlFor="import-branch-select">Target Branch:</label>
                  <select
                    id="import-branch-select"
                    className="import-branch-select"
                    value={targetBranchId}
                    onChange={(e) => setTargetBranchId(e.target.value)}
                    disabled={loading || visibleBranches.length <= 1}
                  >
                    {visibleBranches.length === 0 ? (
                      <option value="">No branches available</option>
                    ) : (
                      visibleBranches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))
                    )}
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
          {!importResult && parsedRows.length > 0 && !parsing && (() => {
            const filteredPreviewRows =
              previewFilter === "valid"
                ? validRows
                : previewFilter === "invalid"
                ? invalidRows
                : parsedRows;
            const totalPreviewPages = Math.max(
              1,
              Math.ceil(filteredPreviewRows.length / previewPageSize)
            );
            const safePreviewPage = Math.min(previewPage, totalPreviewPages);
            const previewStartIdx = (safePreviewPage - 1) * previewPageSize;
            const paginatedPreviewRows = filteredPreviewRows.slice(
              previewStartIdx,
              previewStartIdx + previewPageSize
            );

            const handleFilterChange = (nextFilter) => {
              setPreviewFilter(nextFilter);
              setPreviewPage(1);
              setInspectedErrorRow(null);
            };

            return (
              <>
                <div className="import-stats-summary">
                  <button
                    type="button"
                    className={`import-stat-pill total ${
                      previewFilter === "all" ? "active" : ""
                    }`}
                    onClick={() => handleFilterChange("all")}
                  >
                    <span className="import-stat-pill-label">Total Rows</span>
                    <span className="import-stat-pill-val">{parsedRows.length}</span>
                  </button>
                  <button
                    type="button"
                    className={`import-stat-pill valid ${
                      previewFilter === "valid" ? "active" : ""
                    }`}
                    onClick={() => handleFilterChange("valid")}
                  >
                    <span className="import-stat-pill-label">Ready to Import</span>
                    <span className="import-stat-pill-val">{validRows.length}</span>
                  </button>
                  {invalidRows.length > 0 && (
                    <button
                      type="button"
                      className={`import-stat-pill invalid ${
                        previewFilter === "invalid" ? "active" : ""
                      }`}
                      onClick={() => handleFilterChange("invalid")}
                    >
                      <span className="import-stat-pill-label">Invalid Rows</span>
                      <span className="import-stat-pill-val">{invalidRows.length}</span>
                    </button>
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
                        {paginatedPreviewRows.map((row, idx) => (
                          <tr
                            key={row.rowNumber || idx}
                            className={row.isValid ? "" : "row-invalid"}
                          >
                            <td>{row.rowNumber || previewStartIdx + idx + 1}</td>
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
                                <div className="import-status-error-cell">
                                  <span
                                    className="import-status-badge error"
                                    title={row.reason}
                                  >
                                    <i className="fa-solid fa-triangle-exclamation"></i>
                                    <span className="import-status-error-text">{row.reason}</span>
                                  </span>
                                  <button
                                    type="button"
                                    className="import-reason-eye-btn"
                                    title="View full error reason"
                                    onClick={() =>
                                      setInspectedErrorRow(
                                        inspectedErrorRow?.rowNumber === row.rowNumber ? null : row
                                      )
                                    }
                                  >
                                    <i className="fa-solid fa-eye"></i>
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {renderPaginationFooter({
                    currentPage: safePreviewPage,
                    totalPages: totalPreviewPages,
                    totalItems: filteredPreviewRows.length,
                    pageSize: previewPageSize,
                    onPageChange: (page) => {
                      setPreviewPage(page);
                      setInspectedErrorRow(null);
                    },
                    onPageSizeChange: (nextSize) => {
                      setPreviewPageSize(nextSize);
                      setPreviewPage(1);
                      setInspectedErrorRow(null);
                    },
                    itemLabel: "rows",
                  })}
                </div>

                {inspectedErrorRow && (
                  <div
                    className="import-reason-overlay"
                    onClick={() => setInspectedErrorRow(null)}
                  >
                    <div
                      className="import-reason-detail-box"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="import-reason-detail-header">
                        <span>
                          <i className="fa-solid fa-circle-exclamation"></i>{" "}
                          Row {inspectedErrorRow.rowNumber} ({inspectedErrorRow.fullName || "Unknown"}) — Validation Errors
                        </span>
                        <button
                          type="button"
                          className="import-reason-detail-close"
                          onClick={() => setInspectedErrorRow(null)}
                          title="Close"
                        >
                          ✕
                        </button>
                      </div>
                      <ul className="import-reason-detail-list">
                        {inspectedErrorRow.reason.split("; ").map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </>
            );
          })()}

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

              {importResult.data?.skipped?.length > 0 && (() => {
                const skippedList = importResult.data.skipped;
                const totalSkippedPages = Math.max(
                  1,
                  Math.ceil(skippedList.length / skippedPageSize)
                );
                const safeSkippedPage = Math.min(skippedPage, totalSkippedPages);
                const skippedStartIdx = (safeSkippedPage - 1) * skippedPageSize;
                const paginatedSkipped = skippedList.slice(
                  skippedStartIdx,
                  skippedStartIdx + skippedPageSize
                );

                return (
                  <div className="import-skipped-list">
                    <div className="import-skipped-header">
                      Skipped Members ({skippedList.length})
                    </div>
                    {paginatedSkipped.map((s, idx) => (
                      <div key={skippedStartIdx + idx} className="import-skipped-item">
                        <span>
                          <strong>Row {s.row}:</strong> {s.name} ({s.phone || "No phone"})
                        </span>
                        <span style={{ color: "#ef4444" }}>{s.reason}</span>
                      </div>
                    ))}
                    {renderPaginationFooter({
                      currentPage: safeSkippedPage,
                      totalPages: totalSkippedPages,
                      totalItems: skippedList.length,
                      pageSize: skippedPageSize,
                      onPageChange: (page) => setSkippedPage(page),
                      onPageSizeChange: (nextSize) => {
                        setSkippedPageSize(nextSize);
                        setSkippedPage(1);
                      },
                      itemLabel: "skipped",
                    })}
                  </div>
                );
              })()}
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
