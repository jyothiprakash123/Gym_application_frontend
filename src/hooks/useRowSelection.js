import { useState, useCallback, useMemo } from "react";

/**
 * Reusable hook for table row selection across paginated lists.
 */
const useRowSelection = (items = [], getId = (item) => item.id) => {
  const [selectedIds, setSelectedIds] = useState([]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const isSelected = useCallback((id) => selectedSet.has(id), [selectedSet]);

  const isAllSelected = useMemo(
    () => items.length > 0 && items.every((item) => selectedSet.has(getId(item))),
    [items, selectedSet, getId]
  );

  const toggleRow = useCallback((id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  }, []);

  const toggleAll = useCallback(() => {
    const pageIds = items.map(getId);
    setSelectedIds((prev) => {
      const prevSet = new Set(prev);
      const allPageSelected = pageIds.length > 0 && pageIds.every((id) => prevSet.has(id));
      if (allPageSelected) {
        return prev.filter((id) => !pageIds.includes(id));
      }
      const next = [...prev];
      pageIds.forEach((id) => {
        if (!prevSet.has(id)) next.push(id);
      });
      return next;
    });
  }, [items, getId]);

  const clearSelection = useCallback(() => setSelectedIds([]), []);

  return {
    selectedIds,
    isSelected,
    isAllSelected,
    toggleRow,
    toggleAll,
    clearSelection,
  };
};

export default useRowSelection;
