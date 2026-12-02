import { useCallback, useState, type ReactNode, type UIEvent } from "react";

export interface VirtualListProps {
  /** Total number of rows (not just the loaded ones). */
  count: number;
  rowHeight: number;
  height: number;
  overscan?: number;
  label: string;
  renderRow: (index: number) => ReactNode;
  /** Called when the viewport gets within `threshold` rows of the end. */
  onNearEnd?: () => void;
  threshold?: number;
}

/** Fixed-height windowing: only the visible rows (plus overscan) exist in the DOM, so 10k rows cost the same as 20. */
export function VirtualList({ count, rowHeight, height, overscan = 4, label, renderRow, onNearEnd, threshold = 10 }: VirtualListProps) {
  const [top, setTop] = useState(0);
  const first = Math.max(0, Math.floor(top / rowHeight) - overscan);
  const last = Math.min(count, Math.ceil((top + height) / rowHeight) + overscan);

  const onScroll = useCallback((e: UIEvent<HTMLDivElement>) => {
    const y = e.currentTarget.scrollTop;
    setTop(y);
    if (onNearEnd && Math.ceil((y + height) / rowHeight) >= count - threshold) onNearEnd();
  }, [count, height, rowHeight, onNearEnd, threshold]);

  const rows = [];
  for (let i = first; i < last; i++) {
    rows.push(
      <div key={i} role="listitem" aria-setsize={count} aria-posinset={i + 1}
        style={{ position: "absolute", top: i * rowHeight, height: rowHeight, left: 0, right: 0 }}>
        {renderRow(i)}
      </div>,
    );
  }
  return (
    // tabIndex makes the scroll region keyboard-scrollable, which axe requires.
    <div className="sd-vlist" data-sd-focus style={{ height }} onScroll={onScroll} tabIndex={0} role="list" aria-label={label}>
      <div style={{ height: count * rowHeight, position: "relative" }}>{rows}</div>
    </div>
  );
}
