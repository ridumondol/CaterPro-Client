"use client";

import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#fffaf4", color: "#241a12", fontFamily: "Arial, sans-serif" }}>
        <div style={{ width: "min(100% - 2rem, 32rem)", padding: "2rem", border: "1px solid #efeae3", borderRadius: "1rem", background: "#fff", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.5rem", margin: 0 }}>Something went wrong</h1>
          <p style={{ margin: "0.75rem 0 1.5rem", lineHeight: 1.6, color: "#5f5246" }}>
            CaterPro could not load the application. Please try again.
          </p>
          <button
            type="button"
            onClick={retry}
            style={{ border: 0, borderRadius: "999px", background: "#c95718", color: "#fff", padding: "0.75rem 1.5rem", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
