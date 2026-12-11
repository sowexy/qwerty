"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const levels = ["Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7", "Form 1", "Form 2", "Form 3", "Form 4"];

export default function Signup() {
  const [form, setForm] = useState({
    name: "", country: "", school: "", level: "Grade 5", year: "2027",
    exam: "", hours: "2", times: "After school",
    subjects: "Mathematics, English, Science",
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();
      const subjects = form.subjects.split(",").map((subject) => subject.trim()).filter(Boolean);
      const { data, error: signupError } = await supabase.auth.signUp({
        email: email.trim(),
        // Never trim or otherwise transform a password.
        password,
        options: {
          data: {
            full_name: form.name.trim(),
            country: form.country.trim(),
            school_name: form.school.trim(),
            level: form.level,
            examination_year: Number(form.year),
            examination_date: form.exam || null,
            subjects,
            study_hours_per_day: Number(form.hours),
            preferred_study_times: form.times,
          },
        },
      });

      if (signupError) throw signupError;
      if (!data.user) throw new Error("Supabase did not return a user. Please try again.");

      if (data.session) {
        const { error: profileError } = await supabase.from("profiles").insert({
          id: data.user.id,
          full_name: form.name.trim(),
          country: form.country.trim(),
          school_name: form.school.trim() || null,
          level: form.level,
          examination_year: Number(form.year),
          examination_date: form.exam || null,
          subjects,
          study_hours_per_day: Number(form.hours),
          preferred_study_times: form.times,
        });

        if (profileError && profileError.code !== "23505") {
          throw new Error(`Your account was created, but your student profile could not be saved: ${profileError.message}`);
        }
        router.replace("/dashboard");
        router.refresh();
      } else {
        setMessage("Your account has been created. Check your email for the confirmation link, then return here to sign in. Your student profile will be saved after your first confirmed sign-in.");
      }
    } catch (caught) {
      const detail = caught instanceof Error ? caught.message : "";
      const lower = detail.toLowerCase();
      if (lower.includes("rate limit") || lower.includes("email rate limit")) {
        setError("Supabase has temporarily limited confirmation emails. Wait before retrying, or configure a custom SMTP provider in Supabase Authentication settings. Do not keep submitting the form.");
      } else if (lower.includes("already registered") || lower.includes("already been registered")) {
        setError("An account may already exist for this email. Try signing in or use Forgot password instead of registering again.");
      } else {
        setError(detail || "We couldn't create your account. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen px-5 py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="font-black text-brand">← E-STUDYING</Link>
        <div className="panel mt-5 p-7 md:p-10">
          <h1 className="text-3xl font-black">Create your student account</h1>
          <p className="mt-2 text-sm muted">Tell us a little about your learning goals.</p>
          <form onSubmit={submit} className="mt-7 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-bold">Full name<input required className="field mt-2" value={form.name} onChange={(e) => update("name", e.target.value)} /></label>
            <label className="text-sm font-bold">Country<input required className="field mt-2" value={form.country} onChange={(e) => update("country", e.target.value)} /></label>
            <label className="text-sm font-bold">School (optional)<input className="field mt-2" value={form.school} onChange={(e) => update("school", e.target.value)} /></label>
            <label className="text-sm font-bold">Grade / Form<select className="field mt-2" value={form.level} onChange={(e) => update("level", e.target.value)}>{levels.map((level) => <option key={level}>{level}</option>)}</select></label>
            <label className="text-sm font-bold">Examination year<input required type="number" min="2020" max="2100" className="field mt-2" value={form.year} onChange={(e) => update("year", e.target.value)} /></label>
            <label className="text-sm font-bold">Examination date<input type="date" className="field mt-2" value={form.exam} onChange={(e) => update("exam", e.target.value)} /></label>
            <label className="text-sm font-bold">Study hours per day<input required type="number" min="0.5" max="12" step=".5" className="field mt-2" value={form.hours} onChange={(e) => update("hours", e.target.value)} /></label>
            <label className="text-sm font-bold">Preferred study time<input className="field mt-2" value={form.times} onChange={(e) => update("times", e.target.value)} /></label>
            <label className="md:col-span-2 text-sm font-bold">Subjects (comma separated)<input required className="field mt-2" value={form.subjects} onChange={(e) => update("subjects", e.target.value)} /></label>
            <label className="text-sm font-bold">Email<input required type="email" autoComplete="email" className="field mt-2" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="text-sm font-bold">Password<input required minLength={8} type="password" autoComplete="new-password" className="field mt-2" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            {error && <p role="alert" className="md:col-span-2 text-sm text-red-600">{error}</p>}
            {message && <p role="status" className="md:col-span-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
            <button disabled={busy} className="btn md:col-span-2">{busy ? "Creating account…" : "Create account"}</button>
          </form>
          <p className="mt-5 text-sm muted">Already registered? <Link className="font-bold text-brand" href="/login">Sign in</Link></p>
        </div>
      </div>
    </main>
  );
}
