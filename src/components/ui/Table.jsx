import React from "react";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "./Button";

export const Table = ({
  children,
  striped = false,
  stickyHeader = false,
  compact = false,
  className = "",
  cardClassName = "",
}) => {
  const tableClass = [
    "ui-table",
    striped ? "striped" : "",
    stickyHeader ? "sticky-header" : "",
    compact ? "compact" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`ui-table-card ${cardClassName}`.trim()}>
      <div className="ui-table-scroll">
        <table className={tableClass}>{children}</table>
      </div>
    </div>
  );
};

export const TableHead = ({ children, className = "" }) => (
  <thead className={className}>{children}</thead>
);

export const TableBody = ({ children, className = "" }) => (
  <tbody className={className}>{children}</tbody>
);

export const TableRow = ({ children, clickable = false, className = "", ...props }) => (
  <tr className={`${clickable ? "clickable" : ""} ${className}`.trim()} {...props}>
    {children}
  </tr>
);

export const TableHeaderCell = ({
  children,
  sortable = false,
  sortDirection = null,
  onSort,
  align = "left",
  className = "",
}) => (
  <th
    className={`${sortable ? "sortable" : ""} ${className}`.trim()}
    style={{ textAlign: align }}
    onClick={sortable ? onSort : undefined}
  >
    {sortable ? (
      <span className="ui-th-inner">
        {children}
        {sortDirection === "asc" ? (
          <ArrowUp size={13} />
        ) : sortDirection === "desc" ? (
          <ArrowDown size={13} />
        ) : (
          <ArrowUpDown size={13} />
        )}
      </span>
    ) : (
      children
    )}
  </th>
);

export const TableCell = ({ children, align = "left", className = "", ...props }) => (
  <td className={className} style={{ textAlign: align }} {...props}>
    {children}
  </td>
);

export const TablePagination = ({
  page = 1,
  totalPages = 1,
  totalItems,
  limit,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 25, 50, 100],
}) => {
  return (
    <div className="ui-table-pagination">
      <div>
        {totalItems !== undefined ? `${totalItems} records` : `Page ${page} of ${totalPages}`}
      </div>
      <div className="ui-pagination-controls">
        {onLimitChange && (
          <select
            className="ui-select size-sm"
            style={{ width: "auto" }}
            value={limit}
            aria-label="Rows per page"
            onChange={(e) => onLimitChange(Number(e.target.value))}
          >
            {limitOptions.map((n) => (
              <option key={n} value={n}>
                {n} / page
              </option>
            ))}
          </select>
        )}
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange?.(page - 1)}
        >
          Prev
        </Button>
        <span>
          {page} / {Math.max(1, totalPages)}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange?.(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

export const DataTable = ({
  columns = [],
  data = [],
  keyField = "id",
  loading = false,
  emptyMessage = "No records found.",
  emptyContent,
  onRowClick,
  sortBy,
  sortOrder,
  onSort,
  striped = false,
  stickyHeader = false,
  compact = false,
  pagination,
  className = "",
}) => {
  const tableClass = [
    "ui-table",
    striped ? "striped" : "",
    stickyHeader ? "sticky-header" : "",
    compact ? "compact" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="ui-table-card">
      <div className="ui-table-scroll">
        <table className={tableClass}>
          <thead>
            <tr>
              {columns.map((col) => {
                const colKey = col.key || col.accessor;
                const isSorted = sortBy && sortBy === colKey;
                return (
                  <TableHeaderCell
                    key={colKey}
                    sortable={Boolean(col.sortable && onSort)}
                    sortDirection={isSorted ? sortOrder : null}
                    onSort={() => onSort?.(colKey)}
                    align={col.align || "left"}
                  >
                    {col.header}
                  </TableHeaderCell>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length || 1} className="ui-table-state-cell">
                  Loading...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length || 1} className="ui-table-state-cell">
                  {emptyContent || emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, rowIndex) => (
                <tr
                  key={row[keyField] ?? rowIndex}
                  className={onRowClick ? "clickable" : ""}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((col) => {
                    const colKey = col.key || col.accessor;
                    return (
                      <td key={colKey} style={{ textAlign: col.align || "left" }}>
                        {col.render ? col.render(row[colKey], row, rowIndex) : row[colKey]}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pagination && <TablePagination {...pagination} />}
    </div>
  );
};

export default DataTable;
