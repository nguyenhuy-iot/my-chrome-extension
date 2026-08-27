import React, { useState, useEffect } from "react";
import { type FindController, type FindState } from "../FindController";

interface FindWidgetProps {
  controller: FindController;
}

export const FindWidget: React.FC<FindWidgetProps> = ({ controller }) => {
  const [state, setState] = useState<FindState>(controller.getState());

  useEffect(() => {
    const unsubscribe = controller.subscribe(() =>
      setState(controller.getState()),
    );
    return () => {
      unsubscribe();
    };
  }, [controller]);

  return (
    <div className="myext-find-widget">
      <input
        type="text"
        placeholder="Find..."
        value={state.query}
        onChange={(e) => controller.setQuery(e.target.value)}
        autoFocus
      />
      <span>
        {state.matches.length > 0 ? state.currentIndex + 1 : 0}/
        {state.matches.length}
      </span>
      <button onClick={() => controller.previous()}>&lt;</button>
      <button onClick={() => controller.next()}>&gt;</button>
      <button
        className="myext-close-btn"
        onClick={() => controller.close()}
        aria-label="Close"
      >
        &times;
      </button>
    </div>
  );
};
