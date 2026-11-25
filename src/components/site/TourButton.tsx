"use client";

import { openTour } from "./FirstRunTour";

export default function TourButton() {
  return (
    <button
      type="button"
      className="text-fog hover:text-snow text-left"
      onClick={openTour}
    >
      Take the tour
    </button>
  );
}
