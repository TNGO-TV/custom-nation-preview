import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sqliteD1 } from "./d1-sqlite.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";
import {
  LICENSING_VAULT_OWNER,
  downloadLicensingFile,
  isLicensingVaultOwner,
  listLicensingTicks,
  purgeLicensingFilesOnIssue,
  uploadLicensingFile,
} from "../server/licensing-vault.ts";

describe("encrypted licensing vault (secure@customnation.co.za only)", () => {
  const env = { AUTH_SECRET: "test-auth-secret-32-chars-minimum-value" };

  async function setup() {
    const db = sqliteD1();
    await ensureRelationalSchema(db);
    const now = new Date().toISOString();
    await db
      .prepare("INSERT INTO cn_clients (id, name, email, phone, notes, created_at, updated_at) VALUES (?, ?, ?, ?, '', ?, ?)")
      .bind("cl-1", "Johan Botha", "johan@example.co.za", "0821234567", now, now)
      .run();
    return db;
  }

  it("recognizes secure@customnation.co.za case-insensitively and rejects everyone else", () => {
    assert.equal(LICENSING_VAULT_OWNER, "secure@customnation.co.za");
    assert.equal(isLicensingVaultOwner("secure@customnation.co.za"), true);
    assert.equal(isLicensingVaultOwner("SECURE@CustomNation.co.za"), true);
    assert.equal(isLicensingVaultOwner("sales@customnation.co.za"), false);
    assert.equal(isLicensingVaultOwner("jonathan@customnation.co.za"), false);
    assert.equal(isLicensingVaultOwner(""), false);
  });

  it("encrypts uploads at rest, exposes ticks only to standard staff, and allows download + purge only for secure@", async () => {
    const db = await setup();
    const secretText = "SA-ID-NUMBER-8501015009087-CONFIDENTIAL";
    const bytes = new TextEncoder().encode(secretText);

    const saved = await uploadLicensingFile(db, env, {
      clientId: "cl-1",
      category: "id_document",
      originalName: "id-copy.pdf",
      contentType: "application/pdf",
      bytes,
    });
    assert.equal(saved.status, "received");

    // Stored ciphertext must not contain plaintext
    const rawRow = db.raw.prepare("SELECT ciphertext_b64, key_id FROM cn_licensing_files WHERE id = ?").get(saved.id);
    assert.ok(rawRow.ciphertext_b64 && !rawRow.ciphertext_b64.includes("8501015009087"));
    assert.equal(rawRow.key_id, "v1:auth");

    // Tick list never exposes ciphertext or file bytes
    const ticks = await listLicensingTicks(db, "cl-1");
    assert.equal(ticks.length, 1);
    assert.equal(ticks[0].category, "id_document");
    assert.equal(ticks[0].status, "received");
    assert.equal("ciphertext_b64" in ticks[0], false);

    // Non-vault staff rejected with 403
    await assert.rejects(
      () => downloadLicensingFile(db, env, saved.id, "sales@customnation.co.za"),
      (err) => err.status === 403,
    );
    await assert.rejects(
      () => downloadLicensingFile(db, env, saved.id, "johan@example.co.za"),
      (err) => err.status === 403,
    );

    // Vault owner downloads exact original bytes
    const downloaded = await downloadLicensingFile(db, env, saved.id, "SECURE@customnation.co.za");
    assert.equal(new TextDecoder().decode(downloaded.bytes), secretText);
    assert.equal(downloaded.contentType, "application/pdf");

    // Non-vault staff cannot purge
    await assert.rejects(
      () => purgeLicensingFilesOnIssue(db, "cl-1", "sales@customnation.co.za"),
      (err) => err.status === 403,
    );

    // Vault owner purges file bytes once licence is issued while keeping audit tick
    const purged = await purgeLicensingFilesOnIssue(db, "cl-1", "secure@customnation.co.za");
    assert.equal(purged.purgedCount, 1);
    const afterPurge = db.raw.prepare("SELECT status, ciphertext_b64, purged_at FROM cn_licensing_files WHERE id = ?").get(saved.id);
    assert.equal(afterPurge.status, "purged_on_issue");
    assert.equal(afterPurge.ciphertext_b64, null);
    assert.ok(afterPurge.purged_at);
  });

  it("rejects files over 1.4 MB to respect D1 ceiling", async () => {
    const db = await setup();
    const big = new Uint8Array(1_500_000);
    await assert.rejects(
      () =>
        uploadLicensingFile(db, env, {
          clientId: "cl-1",
          category: "competency",
          originalName: "huge.pdf",
          contentType: "application/pdf",
          bytes: big,
        }),
      (err) => err.status === 413,
    );
  });
});
