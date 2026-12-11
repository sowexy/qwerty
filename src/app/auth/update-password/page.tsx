"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function UpdatePassword() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage("Your password has been updated. You can now continue to your dashboard.");
      setTimeout(() => router.replace("/dashboard"), 900);
    } catch {
      setError("We couldn't update your password. Request a new reset link and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen px-5 py-16">
      <div className="panel mx-auto max-w-md p-8">
        <h1 className="text-3xl font-black">Choose a new password</h1>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block text-sm font-bold">New password<input required minLength={8} type="password" autoComplete="new-password" className="field mt-2" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <label className="block text-sm font-bold">Confirm password<input required minLength={8} type="password" autoComplete="new-password" className="field mt-2" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
          <button disabled={busy} className="btn w-full">{busy ? "Updating…" : "Update password"}</button>
        </form>
        <p className="mt-5 text-sm muted"><Link href="/login" className="font-bold text-brand">Return to sign in</Link></p>
      </div>
    </main>
  );
}
