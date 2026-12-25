import { isProgress } from "../../../lib/progress";
import { readLimited } from "../../../lib/http";
import { SESSION_DAYS, type User, endSession, listCourses, login, parseCourse, register, saveCourse, saveProgress, sessionUser, startSession } from "../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const attempts = new Map<string, number[]>();
function tooMany(key: string) {
  const now = Date.now();
  if (attempts.size > 5000) attempts.clear();
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < 9e5);
  attempts.set(key, [...recent, now].slice(-11));
  return recent.length >= 10;
}

const reply = (body: object, status = 200, cookie?: string) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...(cookie !== undefined && { "Set-Cookie": cookie }) } });
const fail = (error: string, status: number) => reply({ error }, status);
const cookieFor = (token: string, age: number) =>
  `session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
const tokenOf = (r: Request) => r.headers.get("cookie")?.match(/(?:^|; )session=([a-f0-9]{64})/)?.[1] ?? "";
const account = (user: User | null) => ({ email: user?.email ?? null, courses: user ? listCourses(user.id) : [] });

export function GET(request: Request) {
  return reply(account(sessionUser(tokenOf(request))));
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return fail("Not allowed.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail("Send JSON.", 415);
  const raw = await readLimited(request.body, 500_000);
  if (raw === null) return fail("That is too large to save.", 413);
  let body: { action?: unknown; email?: unknown; password?: unknown; course?: unknown; progress?: unknown };
  try { body = JSON.parse(raw) ?? {}; } catch { return fail("Invalid request.", 400); }
  const token = tokenOf(request);

  if (body.action === "logout") {
    endSession(token);
    return reply(account(null), 200, cookieFor("", 0));
  }
  if (body.action === "progress") {
    const user = sessionUser(token);
    if (!user) return fail("Log in to save to your account.", 401);
    if (!isProgress(body.progress)) return fail("Invalid request.", 400);
    return reply({ email: user.email, progress: saveProgress(user.id, body.progress) });
  }
  if (body.action === "save") {
    const user = sessionUser(token);
    if (!user) return fail("Log in to save to your account.", 401);
    const course = parseCourse(body.course);
    if (!course) return fail("Invalid course.", 400);
    return saveCourse(user.id, course) ? reply({ ok: true }) : fail("You have reached 100 courses.", 409);
  }
  if (body.action !== "login" && body.action !== "register") return fail("Invalid request.", 400);

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[^\s@]+@[^\s@]+$/.test(email) || email.length > 200) return fail("Enter a valid email address.", 400);
  if (password.length < 8 || password.length > 200) return fail("Use a password of 8 to 200 characters.", 400);
  if (tooMany(email)) return fail("Too many attempts. Wait 15 minutes.", 429);

  const user = await (body.action === "register" ? register(email, password) : login(email, password));
  if (!user) return body.action === "register" ? fail("That email already has an account.", 409) : fail("Wrong email or password.", 401);
  return reply(account(user), 200, cookieFor(startSession(user.id), SESSION_DAYS * 86400));
}
