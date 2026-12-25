import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { type Course, parseOutline, parseRequest, parseUnit, unitKeys } from "./course";
import { lessons } from "../content/catalog";
import { type Progress, emptyProgress, mergeProgress } from "./progress";

export const SESSION_DAYS = 30;
let db: DatabaseSync | undefined;

function open() {
  if (db) return db;
  const path = process.env.DATABASE_PATH || "data/plotline.db";
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const connection = new DatabaseSync(path);
  try {
    connection.exec(`PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE, salt TEXT, hash TEXT);
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id) ON DELETE CASCADE, expires INTEGER);
      CREATE TABLE IF NOT EXISTS courses (user_id TEXT REFERENCES users(id) ON DELETE CASCADE, id TEXT, data TEXT, PRIMARY KEY (user_id, id));
      CREATE TABLE IF NOT EXISTS progress (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT);`);
  } catch (error) {
    connection.close();
    throw error;
  }
  db = connection;
  return connection;
}

function transaction<T>(work: () => T): T {
  const connection = open();
  connection.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    connection.exec("COMMIT");
    return result;
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}

export interface User { id: string; email: string }
const digest = (v: string) => createHash("sha256").update(v).digest("hex");
const derive = (password: string, salt: string) =>
  new Promise<Buffer>((ok, no) => scrypt(password, salt, 64, (e, key) => (e ? no(e) : ok(key))));

async function passwordMatches(password: string, salt: string, expected: string) {
  const actual = await derive(password, salt);
  const stored = Buffer.from(expected, "hex");
  return stored.length === actual.length && timingSafeEqual(actual, stored);
}

export async function register(email: string, password: string): Promise<{ user: User; token: string } | null> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await derive(password, salt)).toString("hex");
  const id = randomUUID();
  const token = randomBytes(32).toString("hex");
  return transaction(() => {
    const done = open().prepare("INSERT OR IGNORE INTO users VALUES (?, ?, ?, ?)").run(id, email, salt, hash);
    if (!done.changes) return null;
    open().prepare("DELETE FROM sessions WHERE expires < ?").run(Date.now());
    open().prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(digest(token), id, Date.now() + SESSION_DAYS * 864e5);
    return { user: { id, email }, token };
  });
}

export async function login(email: string, password: string): Promise<User | null> {
  const row = open().prepare("SELECT id, salt, hash FROM users WHERE email = ?").get(email) as unknown as { id: string; salt: string; hash: string } | undefined;
  // Hash even for unknown emails, so timing does not reveal who has an account.
  const matches = await passwordMatches(password, row?.salt ?? "none", row?.hash ?? "");
  return row && matches ? { id: row.id, email } : null;
}

/** Re-authenticates before permanently removing the account and all dependent data. */
export async function deleteAccount(userId: string, password: string): Promise<boolean> {
  const row = open().prepare("SELECT hash, salt FROM users WHERE id = ?").get(userId) as
    | { hash: string; salt: string }
    | undefined;
  if (!row || !(await passwordMatches(password, row.salt, row.hash))) return false;
  return transaction(() =>
    open().prepare("DELETE FROM users WHERE id = ? AND hash = ?").run(userId, row.hash).changes > 0,
  );
}

export function startSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  transaction(() => {
    open().prepare("DELETE FROM sessions WHERE expires < ?").run(Date.now());
    open().prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(digest(token), userId, Date.now() + SESSION_DAYS * 864e5);
  });
  return token;
}

export const endSession = (token: string) => { open().prepare("DELETE FROM sessions WHERE token = ?").run(digest(token)); };

export function sessionUser(token: string): User | null {
  const row = open().prepare("SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?")
    .get(digest(token), Date.now()) as unknown as User | undefined;
  return row ? { id: row.id, email: row.email } : null;
}

export function checkDatabase() {
  open().prepare("SELECT 1").get();
}

export function saveProgress(userId: string, incoming: Progress): Progress {
  return transaction(() => {
    const row = open().prepare("SELECT data FROM progress WHERE user_id = ?").get(userId) as unknown as { data: string } | undefined;
    const merged = mergeProgress(row ? (JSON.parse(row.data) as Progress) : emptyProgress, incoming, Object.keys(lessons));
    open().prepare("INSERT INTO progress VALUES (?, ?) ON CONFLICT (user_id) DO UPDATE SET data = excluded.data").run(userId, JSON.stringify(merged));
    return merged;
  });
}

/** Stored data is rendered later, so everything is re-validated on the way in. */
export function parseCourse(v: unknown): Course | null {
  const c = (v ?? {}) as Partial<Course>;
  const request = parseRequest(c.request);
  const outline = parseOutline(c.outline);
  if (typeof c.id !== "string" || !c.id || c.id.length > 64 || !request || !outline) return null;
  const course: Course = { id: c.id, request, outline, units: {}, done: [], scores: {}, demo: c.demo === true };
  for (const key of unitKeys(outline)) {
    const unit = parseUnit(c.units?.[key]);
    if (unit) course.units[key] = unit;
    if (Array.isArray(c.done) && c.done.includes(key)) course.done.push(key);
    const score = c.scores?.[key];
    if (typeof score === "number" && score >= 0 && score <= 100) course.scores![key] = Math.round(score);
  }
  return course;
}

export function listCourses(userId: string): Course[] {
  const rows = open().prepare("SELECT data FROM courses WHERE user_id = ? ORDER BY rowid DESC").all(userId) as unknown as { data: string }[];
  return rows.map((r) => JSON.parse(r.data) as Course);
}

/** Merges with what is stored, so a device with an older copy cannot erase progress. */
export function saveCourse(userId: string, course: Course): boolean {
  return transaction(() => {
    const all = listCourses(userId);
    const old = all.find((c) => c.id === course.id);
    if (!old && all.length >= 100) return false;
    const scores = { ...old?.scores };
    for (const [k, s] of Object.entries(course.scores ?? {})) scores[k] = Math.max(s, scores[k] ?? 0);
    const merged: Course = { ...course, units: { ...course.units, ...old?.units }, done: [...new Set([...(old?.done ?? []), ...course.done])], scores };
    open().prepare("INSERT INTO courses VALUES (?, ?, ?) ON CONFLICT (user_id, id) DO UPDATE SET data = excluded.data")
      .run(userId, course.id, JSON.stringify(merged));
    return true;
  });
}
