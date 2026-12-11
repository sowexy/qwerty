"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ensureStudentProfile } from "@/lib/auth/profile";

function readableAuthError(message: string) {
  const value = message.toLowerCase();
  if (value.includes("invalid login credentials")) return "The email or password is incorrect. Check both details or use Forgot password.";
  if (value.includes("email not confirmed")) return "Please confirm your email using the link Supabase sent before signing in.";
  if (value.includes("too many requests") || value.includes("rate limit")) return "Too many attempts have been made. Please wait a while before trying again.";
  if (value.includes("not configured") || value.includes("placeholder-not-configured")) return "The website's Supabase connection is not configured. Please contact the website administrator.";
  return "We couldn't sign you in. Please check your details and try again.";
}

export default function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (active && !sessionError && data.session) router.replace("/dashboard");
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && event === "SIGNED_IN" && session) router.replace("/dashboard");
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      if (!data.user) throw new Error("Authentication succeeded without returning a user.");

      const profileResult = await ensureStudentProfile(supabase, data.user);
      if (profileResult.error) {
        // Keep the valid session. Profile repair must not turn a successful login into an auth failure.
        console.error("Student profile check failed:", profileResult.error);
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(readableAuthError(caught instanceof Error ? caught.message : ""));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen px-5 py-16">
      <div className="panel mx-auto max-w-md p-8">
        <Link href="/" className="font-black text-brand">← E-STUDYING</Link>
        <h1 className="mt-7 text-3xl font-black">Welcome back</h1>
        <p className="mt-2 text-sm muted">Continue your learning journey.</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block text-sm font-bold">Email<input name="email" type="email" autoComplete="email" required className="field mt-2" /></label>
          <label className="block text-sm font-bold">Password<input name="password" type="password" autoComplete="current-password" required className="field mt-2" /></label>
          <div className="text-right text-sm"><Link href="/forgot-password" className="font-bold text-brand">Forgot password?</Link></div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        <p className="mt-5 text-sm muted">New to E-STUDYING? <Link href="/signup" className="font-bold text-brand">Create an account</Link></p>
      </div>
    </main>
  );
}
