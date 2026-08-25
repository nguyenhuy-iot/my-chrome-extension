import React, { useState, useEffect } from "react";

interface FindWidgetProps {
  onClose?: () => void;
  onSearch?: (query: string) => void;
  onNext?: () => void;
  onPrev?: () => void;
  matchCount?: number;
  currentIndex?: number;
}

export const FindWidget: React.FC<FindWidgetProps> = ({
  onClose,
  onSearch,
  onNext,
  onPrev,
  matchCount = 0,
  currentIndex = 0,
}) => {
  const [query, setQuery] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => {
      onSearch?.(query);
    }, 300);
    return () => clearTimeout(handler);
  }, [query, onSearch]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      if (e.shiftKey) {
        onPrev?.();
      } else {
        onNext?.();
      }
    }
  };

  return (
    <div className="myext-find-widget" onKeyDown={handleKeyDown}>
      <input
        type="text"
        placeholder="Find..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <span>
        {matchCount > 0 ? currentIndex + 1 : 0}/{matchCount}
      </span>
      <button onClick={onPrev}>&lt;</button>
      <button onClick={onNext}>&gt;</button>
      <button className="myext-close-btn" onClick={onClose} aria-label="Close">
        &times;
      </button>
    </div>
  );
};
