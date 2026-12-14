// Inquiry storage on Node's built-in SQLite (no native add-on to install). Each row holds exactly what the visitor typed into the
// form plus a timestamp. No IP address, user agent or other identifier is stored with an inquiry.
import { chmodSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ContactInput } from "../src/lib/validation.ts";

export type MailStatus = "not-configured" | "sent" | "failed";

export interface InquiryStore {
  /** Saves one inquiry and returns its row id. Throws if it could not be written, so callers never claim success falsely. */
  save(input: ContactInput, at?: Date): number;
  setMailStatus(id: number, status: MailStatus): void;
  count(): number;
  close(): void;
}

export function openInquiryStore(file: string): InquiryStore {
  const inMemory = file === ":memory:";
  if (!inMemory) mkdirSync(dirname(file), { recursive: true });

  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA busy_timeout = 5000");
  db.exec(`
    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      company_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      service_required TEXT NOT NULL,
      estimated_budget TEXT NOT NULL,
      project_description TEXT NOT NULL,
      mail_status TEXT NOT NULL DEFAULT 'not-configured'
    )
  `);
  // Inquiries are personal data: keep the file readable by the server's own user only (best effort; not supported on every OS).
  if (!inMemory) {
    try {
      chmodSync(file, 0o600);
    } catch {
      /* a read-only or non-POSIX file system: nothing more to do */
    }
  }

  const insert = db.prepare(
    `INSERT INTO inquiries
      (created_at, full_name, email, company_name, phone, service_required, estimated_budget, project_description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const update = db.prepare("UPDATE inquiries SET mail_status = ? WHERE id = ?");
  const total = db.prepare("SELECT COUNT(*) AS n FROM inquiries");

  return {
    save(input, at = new Date()) {
      const result = insert.run(
        at.toISOString(),
        input.fullName,
        input.email,
        input.companyName,
        input.phone,
        input.serviceRequired,
        input.estimatedBudget,
        input.projectDescription,
      );
      return Number(result.lastInsertRowid);
    },
    setMailStatus(id, status) {
      update.run(status, id);
    },
    count() {
      const row = total.get() as { n?: number } | undefined;
      return Number(row?.n ?? 0);
    },
    close() {
      db.close();
    },
  };
}
