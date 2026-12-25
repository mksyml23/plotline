import type { Course } from "./course";

export const STORE = "plotline.courses";
const OWNER = "plotline.owner";

export async function account(body?: object) {
  const res = await fetch("/api/account", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "The account service did not respond.");
  return json as { email: string | null; courses: Course[]; sessionExpired?: boolean };
}

const local = (): Course[] => JSON.parse(localStorage.getItem(STORE) || "[]");

export const PROGRESS = "plotline.progress.v1";

/** Clears the browser copy if it belongs to someone else, then marks who owns it. */
export function claim(email: string) {
  const owner = localStorage.getItem(OWNER);
  if (owner && owner !== email) forget();
  localStorage.setItem(OWNER, email);
}

export function forget() {
  localStorage.removeItem(PROGRESS);
  window.dispatchEvent(new Event("plotline:forget"));
  localStorage.removeItem(STORE);
  localStorage.removeItem(OWNER);
}

/** Uploads this browser's courses when signed in, then returns the account's copy. */
export async function loadCourses(): Promise<Course[]> {
  let me = await account();
  if (!me.email) return local();
  claim(me.email);
  for (const course of local()) await account({ action: "save", course });
  me = await account();
  localStorage.setItem(STORE, JSON.stringify(me.courses));
  return me.courses;
}
