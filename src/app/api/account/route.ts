import { createHash } from "node:crypto";
import { isProgress } from "../../../lib/progress";
import { isSameOrigin, readLimited } from "../../../lib/http";
import { SESSION_DAYS, type User, deleteAccount, endSession, listCourses, login, parseCourse, register, saveCourse, saveProgress, sessionUser, startSession } from "../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const attempts = new Map<string, number[]>();
function tooMany(key: string) {
  const now = Date.now();
  const bucket = createHash("sha256").update(key).digest("hex");
  if (!attempts.has(bucket) && attempts.size >= 5000) {
    for (const [stored, times] of attempts) {
      if (!times.some((time) => now - time < 9e5)) attempts.delete(stored);
    }
    if (attempts.size >= 5000) {
      const oldest = attempts.keys().next().value;
      if (oldest) attempts.delete(oldest);
    }
  }
  const recent = (attempts.get(bucket) ?? []).filter((time) => now - time < 9e5);
  if (recent.length >= 10) return true;
  attempts.set(bucket, [...recent, now]);
  return false;
}

const reply = (body: object, status = 200, cookie?: string) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...(cookie !== undefined && { "Set-Cookie": cookie }) } });
const fail = (error: string, status: number) => reply({ error }, status);
const cookieFor = (token: string, age: number) =>
  `session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
const tokenOf = (r: Request) => r.headers.get("cookie")?.match(/(?:^|; )session=([a-f0-9]{64})/)?.[1] ?? "";
const account = (user: User | null) => ({ email: user?.email ?? null, courses: user ? listCourses(user.id) : [] });
const unavailable = (error: unknown) => {
  console.error("Account API failed:", error instanceof Error ? error.message : error);
  return fail("Account service is temporarily unavailable. Try again.", 503);
};

export function GET(request: Request) {
  try {
    const token = tokenOf(request);
    const user = sessionUser(token);
    return reply({ ...account(user), sessionExpired: Boolean(token && !user) }, 200, token && !user ? cookieFor("", 0) : undefined);
  } catch (error) {
    return unavailable(error);
  }
}

export async function POST(request: Request) {
  try {
    return await handlePost(request);
  } catch (error) {
    return unavailable(error);
  }
}

async function handlePost(request: Request) {
  if (!isSameOrigin(request)) return fail("Not allowed.", 403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return fail("Send JSON.", 415);
  const raw = await readLimited(request.body, 500_000);
  if (raw === null) return fail("That is too large to save.", 413);
  let body: { action?: unknown; email?: unknown; password?: unknown; course?: unknown; progress?: unknown };
  try { body = JSON.parse(raw) ?? {}; } catch { return fail("Invalid request.", 400); }
  const token = tokenOf(request);

  if (body.action === "logout") {
    endSession(token);
    return reply(account(null), 200, cookieFor("", 0));
  }
  if (body.action === "delete") {
    const user = sessionUser(token);
    if (!user) return reply({ error: "Log in to manage your account." }, 401, cookieFor("", 0));
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length < 8 || password.length > 200) return fail("Use a password of 8 to 200 characters.", 400);
    if (!(await deleteAccount(user.id, password))) return fail("Your password was incorrect. No data was deleted.", 403);
    return reply({ ok: true }, 200, cookieFor("", 0));
  }
  if (body.action === "progress") {
    const user = sessionUser(token);
    if (!user) return reply({ error: "Log in to save to your account." }, 401, cookieFor("", 0));
    if (!isProgress(body.progress)) return fail("Invalid request.", 400);
    return reply({ email: user.email, progress: saveProgress(user.id, body.progress) });
  }
  if (body.action === "save") {
    const user = sessionUser(token);
    if (!user) return reply({ error: "Log in to save to your account." }, 401, cookieFor("", 0));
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

  if (body.action === "register") {
    const registered = await register(email, password);
    if (!registered) return fail("That email already has an account.", 409);
    return reply(account(registered.user), 200, cookieFor(registered.token, SESSION_DAYS * 86400));
  }
  const user = await login(email, password);
  if (!user) return fail("Wrong email or password.", 401);
  return reply(account(user), 200, cookieFor(startSession(user.id), SESSION_DAYS * 86400));
}
