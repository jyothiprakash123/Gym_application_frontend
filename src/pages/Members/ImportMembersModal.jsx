import React, { useState, useEffect, useContext, useRef } from "react";
import {
  Upload,
  Download,
  FileSpreadsheet,
  Eye,
  AlertTriangle,
  CheckCircle2,
  X,
} from "lucide-react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import {
  Modal,
  Button,
  Badge,
  Select,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  TablePagination,
} from "../../components/ui";
import "./ImportMembersModal.css";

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
      if (c === "\r" && next === "\n") i++;
      if (cur.trim().length > 0) lines.push(cur);
      cur = "";
    } else {
      cur += c;
    }
  }
  if (cur.trim().length > 0) lines.push(cur);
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
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  useEffect(() => {
    if (!isOpen) return;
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
            if (matchedBranch?.gym_id) initialGymId = matchedBranch.gym_id;
          }
          if (!initialGymId && gymList.length > 0) initialGymId = gymList[0].id;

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
        const lines = splitCSVLines(e.target.result);
        if (lines.length < 2) {
          setError(
            "The CSV file must contain a header row and at least one member row."
          );
          setParsing(false);
          return;
        }

        const rawHeaders = parseCSVRow(lines[0]).map((h) =>
          h.toLowerCase().replace(/[^a-z0-9]/g, "")
        );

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
        const countryIdx = rawHeaders.findIndex((h) => ["country"].includes(h));
        const stateIdx = rawHeaders.findIndex((h) =>
          ["state", "province"].includes(h)
        );
        const cityIdx = rawHeaders.findIndex((h) => ["city", "town"].includes(h));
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
        // Fixed: removed "state" collision so geographic State column is never parsed as Status
        const statusIdx = rawHeaders.findIndex((h) =>
          ["status", "memberstatus", "accountstatus"].includes(h)
        );

        if (nameIdx === -1 || phoneIdx === -1) {
          const missingCols = [];
          if (nameIdx === -1) missingCols.push("'Name'");
          if (phoneIdx === -1) missingCols.push("'Phone'");
          setError(
            `Missing CSV header(s): ${missingCols.join(" and ")}. Please add the header row in the correct format or download the Sample CSV Template.`
          );
          setParsing(false);
          return;
        }

        const isValidDateInput = (val) => {
          if (!val) return true;
          if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
            return !isNaN(new Date(`${val}T00:00:00`).getTime());
          }
          const parts = val.split(/[/\-.]/);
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
          if (isValid) valid.push(parsedObj);
          else invalid.push(parsedObj);
        }

        setParsedRows(rows);
        setValidRows(valid);
        setInvalidRows(invalid);
        setPreviewFilter("all");
        setPreviewPage(1);
        setInspectedErrorRow(null);

        if (rows.length === 0) setError("No data rows found in the CSV file.");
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

      if (onSuccess) onSuccess();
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      loading={loading}
      title="Import Members"
      subtitle="Upload a CSV file to bulk import members into FlexAura"
      footer={
        importResult ? (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              variant="primary"
              icon={<Upload size={15} />}
              loading={loading}
              disabled={validRows.length === 0}
              onClick={handleImportSubmit}
            >
              {loading
                ? "Importing..."
                : validRows.length > 0
                  ? `Import ${validRows.length} Member${validRows.length === 1 ? "" : "s"}`
                  : "Import Members"}
            </Button>
          </>
        )
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {error && (
          <div className="ui-form-error-banner" role="alert">
            <span>{error}</span>
          </div>
        )}

        {!importResult && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", flex: 1 }}>
              {userRole === "system-admin" && gyms.length > 0 && (
                <div style={{ minWidth: 190 }}>
                  <Select
                    label="Target Gym"
                    size="sm"
                    value={targetGymId}
                    onChange={(e) => handleGymChange(e.target.value)}
                    disabled={loading || gyms.length === 1}
                    options={gyms.map((g) => ({ value: g.id, label: g.name }))}
                  />
                </div>
              )}

              {(userRole === "system-admin" || visibleBranches.length > 0) && (
                <div style={{ minWidth: 190 }}>
                  <Select
                    label="Target Branch"
                    size="sm"
                    value={targetBranchId}
                    onChange={(e) => setTargetBranchId(e.target.value)}
                    disabled={loading || visibleBranches.length <= 1}
                    placeholder={
                      visibleBranches.length === 0
                        ? "No branches available"
                        : undefined
                    }
                    options={visibleBranches.map((b) => ({
                      value: b.id,
                      label: b.name,
                    }))}
                  />
                </div>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              icon={<Download size={14} />}
              onClick={handleDownloadSample}
            >
              Sample CSV Template
            </Button>
          </div>
        )}

        {!importResult && !file && (
          <div
            className={`import-dropzone ${isDragging ? "dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files?.[0]) processCSVFile(e.dataTransfer.files[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: "none" }}
              accept=".csv"
              onChange={(e) => {
                if (e.target.files?.[0]) processCSVFile(e.target.files[0]);
              }}
            />
            <div className="import-dropzone-icon">
              <Upload size={32} />
            </div>
            <div className="import-dropzone-text">
              Click to browse or drag and drop your CSV file here
            </div>
            <div className="import-dropzone-subtext">
              Supports standard FlexAura Export files and custom CSVs (UTF-8, comma separated)
            </div>
          </div>
        )}

        {!importResult && file && (
          <div className="import-file-chip">
            <div className="import-file-chip-info">
              <FileSpreadsheet size={22} />
              <div>
                <div className="import-file-name">{fileName}</div>
                <div className="import-file-size">
                  {fileSize} • {parsedRows.length} total rows detected
                </div>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={loading}
              onClick={() => {
                resetState();
                setTimeout(() => fileInputRef.current?.click(), 50);
              }}
            >
              Change File
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: "none" }}
              accept=".csv"
              onChange={(e) => {
                if (e.target.files?.[0]) processCSVFile(e.target.files[0]);
              }}
            />
          </div>
        )}

        {parsing && (
          <div style={{ textAlign: "center", padding: 20, color: "var(--text-secondary)" }}>
            Reading and validating CSV file...
          </div>
        )}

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
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Button
                  size="sm"
                  variant={previewFilter === "all" ? "primary" : "secondary"}
                  onClick={() => handleFilterChange("all")}
                >
                  Total Rows ({parsedRows.length})
                </Button>
                <Button
                  size="sm"
                  variant={previewFilter === "valid" ? "primary" : "secondary"}
                  onClick={() => handleFilterChange("valid")}
                >
                  Ready to Import ({validRows.length})
                </Button>
                {invalidRows.length > 0 && (
                  <Button
                    size="sm"
                    variant={previewFilter === "invalid" ? "danger" : "outline"}
                    onClick={() => handleFilterChange("invalid")}
                  >
                    Invalid Rows ({invalidRows.length})
                  </Button>
                )}
              </div>

              <div>
                <Table compact className="import-preview-table">
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>#</TableHeaderCell>
                      <TableHeaderCell>Name</TableHeaderCell>
                      <TableHeaderCell>Phone</TableHeaderCell>
                      <TableHeaderCell>Email</TableHeaderCell>
                      <TableHeaderCell>Branch</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedPreviewRows.map((row, idx) => (
                      <TableRow
                        key={row.rowNumber || idx}
                        className={row.isValid ? "" : "row-invalid"}
                      >
                        <TableCell>{row.rowNumber || previewStartIdx + idx + 1}</TableCell>
                        <TableCell>
                          <strong>{row.fullName || "—"}</strong>
                        </TableCell>
                        <TableCell>{row.phone || "—"}</TableCell>
                        <TableCell>{row.email || "—"}</TableCell>
                        <TableCell>
                          {row.branchName ||
                            branches.find((b) => b.id === targetBranchId)?.name ||
                            "—"}
                        </TableCell>
                        <TableCell>
                          {row.isValid ? (
                            <Badge variant="success">Ready</Badge>
                          ) : (
                            <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                              <Badge variant="danger" title={row.reason}>
                                <AlertTriangle size={12} /> Invalid
                              </Badge>
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label="View validation errors"
                                icon={<Eye size={13} />}
                                onClick={() =>
                                  setInspectedErrorRow(
                                    inspectedErrorRow?.rowNumber === row.rowNumber
                                      ? null
                                      : row
                                  )
                                }
                              />
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <TablePagination
                  page={safePreviewPage}
                  totalPages={totalPreviewPages}
                  totalItems={filteredPreviewRows.length}
                  limit={previewPageSize}
                  onPageChange={(p) => {
                    setPreviewPage(p);
                    setInspectedErrorRow(null);
                  }}
                  onLimitChange={(n) => {
                    setPreviewPageSize(n);
                    setPreviewPage(1);
                    setInspectedErrorRow(null);
                  }}
                />
              </div>

              {inspectedErrorRow && (
                <div className="import-reason-overlay" onClick={() => setInspectedErrorRow(null)}>
                  <div
                    className="import-reason-detail-box"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="import-reason-detail-header">
                      <span>
                        Row {inspectedErrorRow.rowNumber} ({inspectedErrorRow.fullName || "Unknown"}) — Validation Errors
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<X size={14} />}
                        onClick={() => setInspectedErrorRow(null)}
                        aria-label="Close"
                      />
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

        {importResult && (
          <div className="import-result-container">
            <div
              className={`import-result-banner ${
                importResult.data?.skippedCount > 0 ? "warning" : "success"
              }`}
            >
              <div className="import-result-icon">
                {importResult.data?.skippedCount > 0 ? (
                  <AlertTriangle size={24} />
                ) : (
                  <CheckCircle2 size={24} />
                )}
              </div>
              <div className="import-result-text">
                <div className="import-result-title">
                  {importResult.data?.importedCount > 0
                    ? "Import Completed Successfully"
                    : "No Members Imported"}
                </div>
                <div className="import-result-detail">
                  {importResult.data?.importedCount} member
                  {importResult.data?.importedCount === 1 ? "" : "s"} added.
                  {importResult.data?.skippedCount > 0 &&
                    ` ${importResult.data?.skippedCount} skipped due to duplicates or invalid data.`}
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
                      <span style={{ color: "var(--accent-red)" }}>{s.reason}</span>
                    </div>
                  ))}
                  <TablePagination
                    page={safeSkippedPage}
                    totalPages={totalSkippedPages}
                    totalItems={skippedList.length}
                    limit={skippedPageSize}
                    onPageChange={(p) => setSkippedPage(p)}
                    onLimitChange={(n) => {
                      setSkippedPageSize(n);
                      setSkippedPage(1);
                    }}
                  />
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ImportMembersModal;
