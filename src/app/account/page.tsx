"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { syncProgress } from "@/lib/useProgress";
import { account, forget, loadCourses } from "@/lib/sync";

export default function AccountPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<void>) {
    setBusy(true); setMessage("");
    try { await task(); } catch (e) { setMessage(e instanceof Error ? e.message : "Something went wrong."); }
    setBusy(false);
  }
  useEffect(() => { run(async () => setEmail((await account()).email)); }, []);

  const submit = (action: string, form: HTMLFormElement) => {
    if (!form.reportValidity()) return;
    run(async () => {
      const me = await account({ action, ...Object.fromEntries(new FormData(form)) });
      await loadCourses();
      await syncProgress();
      setEmail(me.email);
    });
  };

  return (
    <div className="page">
      <h1>{t("Your account")}</h1>
      {email ? (
        <>
          <p>{t("Signed in as {email}. Your generated courses are saved to this account.", { email })}</p>
          <p><Link href="/create">{t("Go to my courses")}</Link></p>
          <button type="button" className="button secondary" disabled={busy}
            onClick={() => run(async () => { await loadCourses(); await syncProgress(); await account({ action: "logout" }); forget(); setEmail(null); })}>{t("Log out")}</button>
        </>
      ) : (
        <form className="choices" onSubmit={(e) => { e.preventDefault(); submit("login", e.currentTarget); }}>
          <label>{t("Email")}<input name="email" type="email" autoComplete="email" required /></label>
          <label>{t("Password")}<input name="password" type="password" autoComplete="current-password" minLength={8} required /></label>
          <button className="button" disabled={busy}>{t("Log in")}</button>
          <button type="button" className="button secondary" disabled={busy} onClick={(e) => submit("register", e.currentTarget.form!)}>{t("Create account")}</button>
        </form>
      )}
      <p role="alert">{message && t(message)}</p>
    </div>
  );
}
