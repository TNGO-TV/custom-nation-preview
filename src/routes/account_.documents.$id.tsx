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
              <span className="badge">{doc.status === "void" ? "cancelled" : doc.status}</span>
            </div>
            <p style={{ marginTop: 20, lineHeight: 1.7 }}>{doc.description}</p>
            {doc.kind === "invoice" && doc.status === "issued" && doc.due_date ? <p className="field-help">Please pay by {doc.due_date}.</p> : null}
            {doc.kind === "invoice" && doc.status === "void" ? <p className="field-help">This invoice is cancelled. Please don’t pay it.</p> : null}
            {doc.kind === "invoice" && doc.status === "issued" && !data?.eft?.accountNumber ? (
              <p className="field-help">We’ll send our banking details separately. Please don’t pay until you have them.</p>
            ) : null}
            {doc.serials ? <p className="field-help">Serials: {doc.serials}</p> : null}
            <div className="staff-document-total" style={{ marginTop: 28 }}>
              <span>{doc.kind === "invoice" && paid ? `Paid ${money(paid)}` : "Custom Nation"}</span>
              <strong>{doc.amount_cents + (doc.tax_cents || 0) > 0 ? money(doc.amount_cents + (doc.tax_cents || 0)) : "Price to follow"}</strong>
            </div>
            {doc.kind === "invoice" && data?.eft?.accountNumber ? (
              <section className="eft-bank-panel" style={{ marginTop: 24, padding: 20, border: "1px solid var(--line, #ddd)", borderRadius: 6 }}>
                <h2 style={{ fontSize: 15, letterSpacing: "0.08em", textTransform: "uppercase", margin: "0 0 12px" }}>
                  <span style={{ color: "#ad322c", marginRight: 6 }}>|</span>EFT Banking Details
                </h2>
                <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 16px", margin: 0 }}>
                  <dt>Bank</dt><dd style={{ margin: 0 }}>{data.eft.bankName}</dd>
                  <dt>Account Name</dt><dd style={{ margin: 0 }}>{data.eft.accountName}</dd>
                  <dt>Account Number</dt><dd style={{ margin: 0 }}><strong>{data.eft.accountNumber}</strong></dd>
                  <dt>Branch Code</dt><dd style={{ margin: 0 }}>{data.eft.branchCode}</dd>
                  <dt>Reference</dt><dd style={{ margin: 0 }}><strong>{doc.number}</strong></dd>
                </dl>
              </section>
            ) : (
              <p className="field-help" style={{ marginTop: 18 }}>
                Pay by EFT using reference <strong>{doc.number}</strong> and the banking details on the invoice emailed to you from sales@customnation.co.za.
              </p>
            )}
          </article>
        )}
      </div>
    </main>
  );
}
