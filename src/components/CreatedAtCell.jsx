import React from "react";

const CreatedAtCell = ({ value }) => {
  return (
    <td>
      <div
        style={{
          fontSize: "13px",
          color: "var(--text-primary)",
          fontWeight: 500,
          whiteSpace: "nowrap",
        }}
      >
        {value
          ? new Date(value).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "—"}
      </div>
      {value && (
        <div
          style={{
            fontSize: "11px",
            color: "var(--text-muted, #94a3b8)",
            whiteSpace: "nowrap",
          }}
        >
          {new Date(value).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      )}
    </td>
  );
};

export default CreatedAtCell;
