import { parseCourse, type Course } from "./course";

export const STORE = "plotline.courses";
const OWNER = "plotline.owner";

export async function account(body?: object) {
  const res = await fetch("/api/account", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "The account service did not respond.");
  return json as { email: string | null; courses: Course[]; sessionExpired?: boolean };
}

const coursesFrom = (value: unknown): Course[] =>
  Array.isArray(value) ? value.map(parseCourse).filter((course): course is Course => course !== null) : [];
const local = (): Course[] => coursesFrom(JSON.parse(localStorage.getItem(STORE) || "[]"));

export const PROGRESS = "plotline.progress.v1";

/** Clears the browser copy if it belongs to someone else, then marks who owns it. */
export function claim(email: string) {
  const owner = localStorage.getItem(OWNER);
  if (owner && owner !== email) {
    forget();
    localStorage.setItem(OWNER, email);
    return false;
  }
  localStorage.setItem(OWNER, email);
  return true;
}

export function forget() {
  localStorage.removeItem(PROGRESS);
  window.dispatchEvent(new Event("plotline:forget"));
  localStorage.removeItem(STORE);
  localStorage.removeItem(OWNER);
}

/** Unowned browser courses are safe to show offline; account-owned data needs an identity check. */
export const getLocalCourses = () => localStorage.getItem(OWNER) ? [] : local();

/** Uploads this browser's courses when signed in, then returns the account's copy. */
export async function loadCourses(): Promise<Course[]> {
  let me = await account();
  if (!me.email) return getLocalCourses();
  if (claim(me.email)) {
    const browserCourses = local();
    for (const course of browserCourses) await account({ action: "save", course });
  }
  me = await account();
  const saved = coursesFrom(me.courses);
  localStorage.setItem(STORE, JSON.stringify(saved));
  return saved;
}
