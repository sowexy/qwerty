import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

const allowedLevels = new Set([
  "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7",
  "Form 1", "Form 2", "Form 3", "Form 4",
]);

/**
 * Create a profile only when one does not already exist.
 * Existing student data is never overwritten during sign-in.
 */
export async function ensureStudentProfile(
  supabase: SupabaseClient,
  user: User,
): Promise<{ created: boolean; error: string | null }> {
  const { data: existing, error: readError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (readError) return { created: false, error: readError.message };
  if (existing) return { created: false, error: null };

  const metadata = user.user_metadata ?? {};
  const fullName = typeof metadata.full_name === "string" ? metadata.full_name.trim() : "";
  const country = typeof metadata.country === "string" ? metadata.country.trim() : "";

  // Some older accounts may have been created outside the current signup form.
  // Do not invent required profile details or block authentication for those users.
  if (!fullName || !country) return { created: false, error: null };

  const level = typeof metadata.level === "string" && allowedLevels.has(metadata.level)
    ? metadata.level
    : "Grade 5";
  const subjects = Array.isArray(metadata.subjects)
    ? metadata.subjects.filter((item: unknown): item is string => typeof item === "string")
    : [];

  const { error: insertError } = await supabase.from("profiles").insert({
    id: user.id,
    full_name: fullName,
    country,
    school_name: typeof metadata.school_name === "string" && metadata.school_name
      ? metadata.school_name
      : null,
    level,
    examination_year: Number.isInteger(Number(metadata.examination_year))
      ? Number(metadata.examination_year)
      : new Date().getFullYear(),
    examination_date: typeof metadata.examination_date === "string" && metadata.examination_date
      ? metadata.examination_date
      : null,
    subjects,
    study_hours_per_day: Number(metadata.study_hours_per_day) || 2,
    preferred_study_times: typeof metadata.preferred_study_times === "string"
      ? metadata.preferred_study_times
      : "After school",
  });

  // A concurrent sign-in may have created the same profile first.
  if (insertError && insertError.code !== "23505") {
    return { created: false, error: insertError.message };
  }
  return { created: !insertError, error: null };
}
