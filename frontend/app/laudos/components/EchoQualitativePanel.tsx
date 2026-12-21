"use client";

import { type PropsWithChildren, useEffect, useState } from "react";

export default function EchoQualitativePanel({ active, children }: PropsWithChildren<{ active: boolean }>) {
  const [visited, setVisited] = useState(active);

  useEffect(() => {
    if (active) setVisited(true);
  }, [active]);

  // Load on first use, then retain the editor's pending selections and revision.
  if (!active && !visited) return null;

  return (
    <div hidden={!active} data-echo-review-target="qualitative" className="space-y-4">
      {children}
    </div>
  );
}
