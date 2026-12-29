import React, { forwardRef, useId } from "react";
import { Field } from "./Field";
import SearchableSelect from "./SearchableSelect";

export const Select = forwardRef(
  (
    {
      label,
      error,
      hint,
      required = false,
      options = [],
      placeholder,
      searchPlaceholder = "Search...",
      size = "md",
      id,
      name,
      value = "",
      onChange,
      disabled = false,
      clearable = true,
      children,
      className = "",
      wrapperClassName = "",
    },
    _ref
  ) => {
    const autoId = useId();
    const selectId = id || name || autoId;

    const childOptions = React.Children.toArray(children)
      .filter((child) => React.isValidElement(child) && child.type === "option")
      .map((child) => ({
        value: child.props.value ?? "",
        label:
          typeof child.props.children === "string" ||
          typeof child.props.children === "number"
            ? String(child.props.children)
            : String(child.props.value ?? ""),
        disabled: Boolean(child.props.disabled),
      }));

    const mergedOptions = [...options, ...childOptions];

    const handleSelectChange = (newValue) => {
      if (typeof onChange === "function") {
        onChange({
          target: {
            name: name || "",
            id: selectId,
            value: newValue,
            type: "select-one",
          },
        });
      }
    };

    const selectEl = (
      <SearchableSelect
        id={selectId}
        value={value ?? ""}
        onChange={handleSelectChange}
        options={mergedOptions}
        placeholder={placeholder || "Select an option"}
        searchPlaceholder={searchPlaceholder}
        hasError={Boolean(error)}
        disabled={disabled}
        clearable={clearable}
        className={[size ? `size-${size}` : "", className]
          .filter(Boolean)
          .join(" ")}
      />
    );

    if (!label && !error && !hint) {
      return selectEl;
    }

    return (
      <Field
        label={label}
        htmlFor={selectId}
        required={required}
        error={error}
        hint={hint}
        className={wrapperClassName}
      >
        {selectEl}
      </Field>
    );
  }
);

Select.displayName = "Select";
export default Select;
