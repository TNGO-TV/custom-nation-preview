import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal-shell";
import { ContentManager } from "@/components/content-manager";

export const Route = createFileRoute("/operations")({
  head: () => ({
    meta: [
      { title: "Staff workspace | Custom Nation" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OperationsPage,
});
function OperationsPage() {
  const [tab, setTab] = useState("content");
  const [user, setUser] = useState<{ name: string; email: string } | null>(
    null,
  );
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/staff/session", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "Staff session unavailable.");
        setUser(data.user);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, []);
  if (!user)
    return (
      <main className="wrap">
        <h1>Staff workspace</h1>
        {error ? (
          <p role="alert">
            {error} <a href="/auth/staff">Sign in again</a>
          </p>
        ) : (
          <p>Checking your staff session…</p>
        )}
      </main>
    );
  return (
    <PortalShell
      staff
      tab={tab}
      onTab={setTab}
      name={user.name}
      email={user.email}
    >
      <div className="workspace-title">
        <div>
          <div className="eyebrow">CUSTOM NATION / STAFF</div>
          <h1>
            {tab === "content"
              ? "YOUR WEBSITE CONTENT."
              : "WORKSPACE SERVICES."}
          </h1>
          <form action="/auth/staff/sign-out" method="post">
            <button className="text-link" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </div>
      {tab === "content" ? (
        <ContentManager />
      ) : (
        <section className="settings-panel">
          <h2>
            {tab === "overview"
              ? "Website editing is available"
              : "This service is not connected"}
          </h2>
          <p>
            Authorised staff can save drafts, publish and unpublish
            informational website content.
          </p>
          <p>
            Client accounts, quote requests, deliveries, documents, messages,
            accounting and email services are awaiting integration. Their
            records and actions are unavailable in this workspace.
          </p>
          <button
            className="button red"
            type="button"
            onClick={() => setTab("content")}
          >
            Open website content
          </button>
        </section>
      )}
    </PortalShell>
  );
}
