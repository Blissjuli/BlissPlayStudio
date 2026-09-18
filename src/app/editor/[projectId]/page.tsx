"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import EditorShell from "@/components/editor/EditorShell";
import { useAuth } from "@/stores/auth";

export default function EditorPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params?.projectId;

  // The editor is a full-screen workspace with no SiteHeader, so auth state is
  // never initialized here — a fresh page load would leave the store empty and
  // features like publishing/logging in would not see the signed-in user.
  const init = useAuth((s) => s.init);
  useEffect(() => {
    init();
  }, [init]);

  if (!projectId || projectId === "new") return null;

  return <EditorShell projectId={projectId} />;
}
