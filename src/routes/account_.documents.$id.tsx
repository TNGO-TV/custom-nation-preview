import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/components/site-chrome";
import { money } from "@/lib/workspace";

export const Route = createFileRoute("/account_/documents/$id")({
  head: () => ({
    meta: [
      { title: "Document | Custom Nation" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DocumentPage,
});

function DocumentPage() {
  const { id } = Route.useParams();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch(`/api/client/documents/${encodeURIComponent(id)}`, { headers: { accept: "application/json" } })
      .then(async (r) => {
        if (r.status === 401) {
          window.location.assign("/account");
          return;
        }
        const json = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(json.error || "Document not found.");
        setData(json);
      })
      .catch((e) => setError((e as Error).message));
  }, [id]);

  const doc = data?.document;
  const paid = (data?.receipts || []).reduce((n: number, r: any) => n + r.amount_cents, 0);

  return (
    <main id="main" className="directory-page">
      <div className="wrap" style={{ paddingBlock: "48px 80px", maxWidth: 760 }}>
        <Link className="text-link" href="/account">
          <ArrowLeft size={16} />
          Back to your portal
        </Link>
        {error ? (
          <div className="notice error" role="alert" style={{ marginTop: 24 }}>
            {error}
          </div>
        ) : !doc ? (
          <div className="loading-panel">Opening document…</div>
        ) : (
          <article className="staff-document" style={{ marginTop: 28 }}>
            <div className="staff-document-top">
              <div>
                <span className="eyebrow">{String(doc.kind).replace(/-/g, " ").toUpperCase()}</span>
                <h1 style={{ fontSize: "clamp(32px,6vw,52px)", marginTop: 12 }}>{doc.number}</h1>
                <p>{data.clientName}</p>
              </div>
              <span className="badge">{doc.status}</span>
            </div>
            <p style={{ marginTop: 20, lineHeight: 1.7 }}>{doc.description}</p>
            {doc.serials ? <p className="field-help">Serials: {doc.serials}</p> : null}
            <div className="staff-document-total" style={{ marginTop: 28 }}>
              <span>{doc.kind === "invoice" && paid ? `Paid ${money(paid)}` : "Custom Nation desk"}</span>
              <strong>{doc.amount_cents + (doc.tax_cents || 0) > 0 ? money(doc.amount_cents + (doc.tax_cents || 0)) : "Quoted later"}</strong>
            </div>
            <p className="field-help" style={{ marginTop: 18 }}>
              Bank details are not shown here. Pay by EFT using the details and reference on the invoice the team emails you.
            </p>
          </article>
        )}
      </div>
    </main>
  );
}
