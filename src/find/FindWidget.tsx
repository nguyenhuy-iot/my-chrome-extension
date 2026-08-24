import React, { useState } from "react";

export const FindWidget: React.FC = () => {
  const [query, setQuery] = useState("");

  return (
    <div className="myext-find-widget">
      <input
        type="text"
        placeholder="Find..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <span>0/0</span>
      <button>Close</button>
    </div>
  );
};
