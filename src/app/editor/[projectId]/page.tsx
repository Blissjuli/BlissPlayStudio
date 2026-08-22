"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import EditorShell from "@/components/editor/EditorShell";

export default function EditorPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId = params?.projectId;

  useEffect(() => {
    if (projectId === "new") {
      // convenience route — bounce to the template picker on dashboard
      router.replace("/dashboard");
    }
  }, [projectId, router]);

  if (!projectId || projectId === "new") return null;
  return <EditorShell projectId={projectId} />;
}
