"use client";

// Live preview: the exact exported HTML rendered in a sandboxed frame.

interface Props {
  srcDoc: string;
  width: string;
}

export default function WebPreview({ srcDoc, width }: Props) {
  return (
    <div className="wb-preview-shell" style={{ width, maxWidth: "100%" }}>
      <div className="wb-preview-bar" aria-hidden="true">
        <span className="wb-preview-dot" />
        <span className="wb-preview-dot" />
        <span className="wb-preview-dot" />
        <span className="wb-preview-url">your-page.html</span>
      </div>
      <iframe
        className="wb-preview"
        title="Live preview of your page"
        srcDoc={srcDoc}
        sandbox="allow-scripts allow-forms"
      />
    </div>
  );
}
