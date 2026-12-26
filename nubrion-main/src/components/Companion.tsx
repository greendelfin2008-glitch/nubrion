"use client";

import dynamic from "next/dynamic";

const OrbScene = dynamic(() => import("./three/OrbScene"), { ssr: false });

/** The particle shapes, each pinned to its own slot on the page. */
export default function Companion() {
  return <OrbScene />;
}
