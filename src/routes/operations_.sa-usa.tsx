import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal-shell";
import { StaffLandedCost } from "@/components/staff-landed-cost";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

export const Route = createFileRoute("/operations_/sa-usa")({
  head: () => ({
    meta: [
      { title: "SA-USA | Custom Nation Operations" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SaUsaDeskPage,
});

function SaUsaDeskPage() {
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/staff/session", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Staff session unavailable.");
        setUser(body.user);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setSessionError((err as Error).message);
      });
    return () => controller.abort();
  }, []);

  if (!user) {
    return (
      <PortalShell staff tab="sa-usa" onTab={() => {}} name="Staff" email="">
        <div className="workspace-title">
          <div>
            <div className="eyebrow">
              <EyebrowPipe />
              CUSTOM NATION / SA-USA
            </div>
            <h1>SA-USA.</h1>
            {sessionError ? (
              <p role="alert">{sessionError} <a href="/auth/staff">Sign in again</a></p>
            ) : (
              <p>Checking your staff session…</p>
            )}
          </div>
        </div>
      </PortalShell>
    );
  }

  return (
    <PortalShell
      staff
      tab="sa-usa"
      onTab={(value) => {
        if (value === "sa-usa") return;
        window.location.assign(value === "content" ? "/operations" : `/operations?tab=${encodeURIComponent(value)}`);
      }}
      name={user.name}
      email={user.email}
    >
      <div className="workspace-title">
        <div>
          <div className="eyebrow">
            <EyebrowPipe />
            CUSTOM NATION / SA-USA
          </div>
          <h1>SA-USA.</h1>
          <p>Staff rate card. Public pages show only the estimated total.</p>
        </div>
      </div>
      <StaffLandedCost />
    </PortalShell>
  );
}
