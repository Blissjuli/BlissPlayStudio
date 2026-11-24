"use client";

import { useEffect } from "react";
import { applyA11y, readA11y } from "@/lib/a11y";

/** Applies saved accessibility preferences before the first paint of content. */
export default function A11yBoot() {
  useEffect(() => {
    applyA11y(readA11y());
  }, []);
  return null;
}
