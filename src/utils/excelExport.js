import XLSX from "xlsx-js-style";

/**
 * Professional Header & Cell Styles for FlexAura Excel Exports
 * Executive Green Theme
 */
const GREEN_HEADER_STYLE = {
  fill: {
    fgColor: { rgb: "15803D" }, // Professional Forest / Emerald Green
  },
  font: {
    name: "Calibri",
    sz: 11,
    bold: true,
    color: { rgb: "FFFFFF" }, // Crisp White
  },
  alignment: {
    vertical: "center",
    horizontal: "center",
    wrapText: false,
  },
  border: {
    top: { style: "thin", color: { rgb: "166534" } },
    bottom: { style: "medium", color: { rgb: "14532D" } },
    left: { style: "thin", color: { rgb: "166534" } },
    right: { style: "thin", color: { rgb: "166534" } },
  },
};

const DATA_ROW_STYLE = {
  font: {
    name: "Calibri",
    sz: 11,
    color: { rgb: "1E293B" },
  },
  alignment: {
    vertical: "center",
  },
  border: {
    top: { style: "thin", color: { rgb: "E2E8F0" } },
    bottom: { style: "thin", color: { rgb: "E2E8F0" } },
    left: { style: "thin", color: { rgb: "E2E8F0" } },
    right: { style: "thin", color: { rgb: "E2E8F0" } },
  },
};

const ZEBRA_ROW_STYLE = {
  fill: {
    fgColor: { rgb: "F8FAF7" }, // Subtle mint-white alternate background
  },
  font: {
    name: "Calibri",
    sz: 11,
    color: { rgb: "1E293B" },
  },
  alignment: {
    vertical: "center",
  },
  border: {
    top: { style: "thin", color: { rgb: "E2E8F0" } },
    bottom: { style: "thin", color: { rgb: "E2E8F0" } },
    left: { style: "thin", color: { rgb: "E2E8F0" } },
    right: { style: "thin", color: { rgb: "E2E8F0" } },
  },
};

/**
 * Universal Excel (.xlsx) Exporter with Green Styled Headings
 *
 * @param {Object} options
 * @param {Array<Object>} options.data - The data array to export
 * @param {Array<Object>} [options.columns] - Column definitions: [{ header: 'Name', key: 'name', formatter: (val, item) => val }]
 * @param {string} [options.fileName='Export'] - Base filename (without .xlsx extension)
 * @param {string} [options.sheetName='Data'] - Excel sheet name (max 31 chars)
 */
export const exportToExcel = ({
  data = [],
  columns = null,
  fileName = "Export",
  sheetName = "Sheet1",
}) => {
  if (!data || data.length === 0) {
    throw new Error("No data available to export");
  }

  // 1. Format rows according to columns definition or raw keys
  let exportRows = [];
  if (columns && columns.length > 0) {
    exportRows = data.map((item, idx) => {
      const row = {};
      columns.forEach((col) => {
        let val;
        if (typeof col.formatter === "function") {
          val = col.formatter(col.key ? item[col.key] : undefined, item, idx);
        } else if (typeof col.getter === "function") {
          val = col.getter(item, idx);
        } else if (col.key) {
          val = item[col.key];
        }

        if (val === undefined || val === null) {
          val = "";
        } else if (typeof val === "boolean") {
          val = val ? "Active" : "Inactive";
        }
        row[col.header] = val;
      });
      return row;
    });
  } else {
    exportRows = data.map((item) => {
      const clean = {};
      Object.keys(item).forEach((k) => {
        if (!k.startsWith("_") && k !== "password_hash") {
          clean[k] = item[k] !== undefined && item[k] !== null ? item[k] : "";
        }
      });
      return clean;
    });
  }

  // 2. Generate worksheet from JSON
  const worksheet = XLSX.utils.json_to_sheet(exportRows);

  // 3. Auto-fit column widths
  const sampleRow = exportRows[0] || {};
  const colKeys = Object.keys(sampleRow);
  const colWidths = colKeys.map((key) => {
    let maxLen = key.toString().length;
    exportRows.forEach((r) => {
      const cell = r[key];
      if (cell !== undefined && cell !== null) {
        maxLen = Math.max(maxLen, cell.toString().length);
      }
    });
    // Add margin, clamp between 14 and 50 characters
    return { wch: Math.min(Math.max(maxLen + 4, 14), 50) };
  });
  worksheet["!cols"] = colWidths;

  // 4. Apply Green Header & Row Styles
  if (worksheet["!ref"]) {
    const range = XLSX.utils.decode_range(worksheet["!ref"]);

    // Set header row height (26pt) and data row heights (20pt)
    const rowHeights = [{ hpt: 26 }];
    for (let R = 1; R <= range.e.r; ++R) {
      rowHeights.push({ hpt: 20 });
    }
    worksheet["!rows"] = rowHeights;

    // Header row (Row 0): Green background + Bold White font
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellAddress = XLSX.utils.encode_cell({ r: range.s.r, c: C });
      if (worksheet[cellAddress]) {
        worksheet[cellAddress].s = GREEN_HEADER_STYLE;
      }
    }

    // Data rows: Subtle borders & alternating zebra background
    for (let R = range.s.r + 1; R <= range.e.r; ++R) {
      const isEven = R % 2 === 0;
      const rowStyle = isEven ? ZEBRA_ROW_STYLE : DATA_ROW_STYLE;
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
        if (worksheet[cellAddress]) {
          worksheet[cellAddress].s = rowStyle;
        }
      }
    }
  }

  // 5. Create workbook and append sheet
  const workbook = XLSX.utils.book_new();
  const safeSheetName = (sheetName || "Data").slice(0, 31).replace(/[\\/?*[\]:]/g, "_");
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);

  // 6. Generate safe file name with current date
  const dateStr = new Date().toISOString().split("T")[0];
  const safeBaseName = fileName.replace(/[^a-zA-Z0-9_\-\s]/g, "").trim().replace(/\s+/g, "_");
  const fullFileName = `${safeBaseName}_${dateStr}.xlsx`;

  // 7. Write and trigger browser download
  XLSX.writeFile(workbook, fullFileName);
  return fullFileName;
};

/**
 * Convert backend CSV text to an Excel (.xlsx) file with Green Styled Headings
 *
 * @param {Object} options
 * @param {string} options.csvText - Raw CSV text from API
 * @param {string} [options.fileName='Export'] - Base filename
 * @param {string} [options.sheetName='Data'] - Excel sheet name
 */
export const exportCsvTextToExcel = ({
  csvText,
  fileName = "Export",
  sheetName = "Sheet1",
}) => {
  if (!csvText || !csvText.trim()) {
    throw new Error("No data available to export");
  }

  const workbook = XLSX.read(csvText, { type: "string" });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];

  // Auto-fit column widths & apply Green Header Styling
  if (worksheet && worksheet["!ref"]) {
    const range = XLSX.utils.decode_range(worksheet["!ref"]);
    const colWidths = [];

    // Calculate column widths
    for (let C = range.s.c; C <= range.e.c; ++C) {
      let maxLen = 12;
      for (let R = range.s.r; R <= range.e.r; ++R) {
        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = worksheet[cellAddress];
        if (cell && cell.v !== undefined && cell.v !== null) {
          maxLen = Math.max(maxLen, cell.v.toString().length);
        }
      }
      colWidths.push({ wch: Math.min(Math.max(maxLen + 4, 14), 50) });
    }
    worksheet["!cols"] = colWidths;

    // Set row heights
    const rowHeights = [{ hpt: 26 }];
    for (let R = 1; R <= range.e.r; ++R) {
      rowHeights.push({ hpt: 20 });
    }
    worksheet["!rows"] = rowHeights;

    // Header row: Green background + Bold White font
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellAddress = XLSX.utils.encode_cell({ r: range.s.r, c: C });
      if (worksheet[cellAddress]) {
        worksheet[cellAddress].s = GREEN_HEADER_STYLE;
      }
    }

    // Data rows: Subtle borders & alternating zebra background
    for (let R = range.s.r + 1; R <= range.e.r; ++R) {
      const isEven = R % 2 === 0;
      const rowStyle = isEven ? ZEBRA_ROW_STYLE : DATA_ROW_STYLE;
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
        if (worksheet[cellAddress]) {
          worksheet[cellAddress].s = rowStyle;
        }
      }
    }
  }

  // Rename sheet if custom name provided
  const safeSheetName = (sheetName || "Data").slice(0, 31).replace(/[\\/?*[\]:]/g, "_");
  if (safeSheetName !== firstSheetName) {
    workbook.SheetNames[0] = safeSheetName;
    workbook.Sheets[safeSheetName] = worksheet;
    delete workbook.Sheets[firstSheetName];
  }

  const dateStr = new Date().toISOString().split("T")[0];
  const safeBaseName = fileName.replace(/[^a-zA-Z0-9_\-\s]/g, "").trim().replace(/\s+/g, "_");
  const fullFileName = `${safeBaseName}_${dateStr}.xlsx`;

  XLSX.writeFile(workbook, fullFileName);
  return fullFileName;
};

export default exportToExcel;
