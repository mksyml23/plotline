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
  const [ready, setReady] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");

  async function run(task: () => Promise<void>) {
    setBusy(true); setMessage("");
    try { await task(); } catch (e) { setMessage(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    void run(async () => {
      const me = await account();
      setEmail(me.email);
      if (me.sessionExpired) setMessage("Your session expired. Log in again.");
    }).finally(() => setReady(true));
  }, []);

  const submit = (action: string, form: HTMLFormElement) => {
    if (!form.reportValidity()) return;
    run(async () => {
      const me = await account({ action, ...Object.fromEntries(new FormData(form)) });
      setEmail(me.email);
      await loadCourses();
      await syncProgress();
    });
  };

  if (!ready) {
    return (
      <div className="page">
        <h1>{t("Your account")}</h1>
        <p className="loading" role="status">{t("Loading your account…")}</p>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>{t("Your account")}</h1>
      {email ? (
        <>
          <p>{t("Signed in as {email}. Your generated courses are saved to this account.", { email })}</p>
          <p><Link href="/create">{t("Go to my courses")}</Link></p>
          <button type="button" className="button secondary" disabled={busy}
            onClick={() => run(async () => {
              await loadCourses();
              await syncProgress();
              await account({ action: "logout" });
              forget();
              setEmail(null);
              setConfirmingDelete(false);
              setDeletePassword("");
            })}>{t("Log out")}</button>
          <section>
            <h2>{t("Delete account")}</h2>
            <p>{t("Permanently delete your account, saved courses, and lesson progress from the server and this browser.")}</p>
            {!confirmingDelete ? (
              <button type="button" className="button danger" disabled={busy} onClick={() => setConfirmingDelete(true)}>
                {t("Delete account")}
              </button>
            ) : (
              <form className="choices" onSubmit={(e) => {
                e.preventDefault();
                if (!e.currentTarget.reportValidity()) return;
                const password = deletePassword;
                run(async () => {
                  await account({ action: "delete", password });
                  forget();
                  setEmail(null);
                  setDeletePassword("");
                  setConfirmingDelete(false);
                  setMessage("Your account and saved data have been deleted.");
                });
              }}>
                <p>{t("Enter your password to confirm. This cannot be undone.")}</p>
                <label>{t("Confirm your password")}
                  <input type="password" autoComplete="current-password" minLength={8} maxLength={200} required
                    value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
                </label>
                <div className="question-actions">
                  <button type="submit" className="button danger" disabled={busy}>{t("Delete account permanently")}</button>
                  <button type="button" className="button secondary" disabled={busy} onClick={() => { setConfirmingDelete(false); setDeletePassword(""); }}>
                    {t("Cancel")}
                  </button>
                </div>
              </form>
            )}
          </section>
        </>
      ) : (
        <form className="choices" onSubmit={(e) => { e.preventDefault(); submit("login", e.currentTarget); }}>
          <label>{t("Email")}<input name="email" type="email" autoComplete="email" required /></label>
          <label>{t("Password")}<input name="password" type="password" autoComplete="current-password" minLength={8} required /></label>
          <button className="button" disabled={busy}>{t("Log in")}</button>
          <button type="button" className="button secondary" disabled={busy} onClick={(e) => submit("register", e.currentTarget.form!)}>{t("Create account")}</button>
        </form>
      )}
      <p role="status">{message && t(message)}</p>
    </div>
  );
}
