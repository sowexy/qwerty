"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      if (resetError) throw resetError;
      setMessage("If an account exists for that email, a password-reset link has been sent. Check your inbox and spam folder.");
    } catch {
      setError("We couldn't request a password reset. Please try again later.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen px-5 py-16">
      <div className="panel mx-auto max-w-md p-8">
        <Link href="/login" className="font-black text-brand">← Back to sign in</Link>
        <h1 className="mt-7 text-3xl font-black">Reset your password</h1>
        <p className="mt-2 text-sm muted">Enter the email address linked to your student account.</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block text-sm font-bold">Email<input required type="email" autoComplete="email" className="field mt-2" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
          <button disabled={busy} className="btn w-full">{busy ? "Sending…" : "Send reset link"}</button>
        </form>
      </div>
    </main>
  );
}
