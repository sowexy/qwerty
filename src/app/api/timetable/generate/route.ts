import { NextResponse } from "next/server";
import { askGemini } from "@/lib/openai";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const { topics, profile, exam_date, study_hours } =
      await req.json();

    if (!Array.isArray(topics) || !topics.length) {
      return NextResponse.json(
        { error: "No confirmed syllabus topics supplied." },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().slice(0, 10);

    const deadline =
      exam_date ||
      new Date(Date.now() + 60 * 86400000)
        .toISOString()
        .slice(0, 10);

    const prompt = `
Create a realistic daily student study timetable for ${profile?.country || "the student's country"} and ${profile?.level || "the student's level"}.

Return valid JSON using this structure:

{
  "sessions": [
    {
      "date": "YYYY-MM-DD",
      "start_time": "16:00",
      "duration_minutes": 45,
      "subject": "Subject",
      "topic": "Topic",
      "activity": "What the student should do",
      "session_type": "learn"
    }
  ]
}

Today: ${today}
Exam date: ${deadline}

Learner level: ${profile?.level || "student"}

Available study hours per day: ${study_hours}

Preferred study times:
${profile?.preferred_study_times || "after school"}

Use ONLY these confirmed syllabus topics:
${JSON.stringify(topics)}

Scheduling rules:
1. Cover every topic before the exam.
2. Schedule harder topics more often.
3. Mix learning, practice, revision and tests.
4. Keep each session at or below 60 minutes.
5. Include explicit 10-15 minute break sessions between blocks (session_type="break").
6. Schedule a weekly assessment every Friday, covering topics scheduled that week.
7. Never invent subjects or topics.
8. Never schedule sessions after the exam date.
9. Return no more than 90 days of sessions.

Allowed session_type values:
learn, practice, revision, test, break.
`;

    const aiText = await askGemini(prompt);
    const data = JSON.parse(aiText);

    if (!Array.isArray(data.sessions) || data.sessions.length > 600 || data.sessions.some((s:any)=>!s.date||!s.subject||!s.topic||!s.activity||!Number.isFinite(s.duration_minutes)||s.duration_minutes<5||s.duration_minutes>60||new Date(`${s.date}T00:00:00`) > new Date(`${deadline}T23:59:59`))) {
      throw new Error("Gemini returned an invalid timetable.");
    }

    const firstDay = new Date(`${today}T00:00:00Z`);
    const lastDay = new Date(`${deadline}T00:00:00Z`);
    for (const cursor = new Date(firstDay); cursor <= lastDay && cursor <= new Date(firstDay.getTime() + 89 * 86400000); cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      if (cursor.getUTCDay() !== 5) continue;
      const date = cursor.toISOString().slice(0, 10);
      if (data.sessions.some((s: any) => s.date === date && s.session_type === "test")) continue;
      const weekStart = new Date(cursor);
      weekStart.setUTCDate(weekStart.getUTCDate() - 4);
      const weekStartKey = weekStart.toISOString().slice(0, 10);
      const weekTopics = data.sessions.filter((s: any) => s.date >= weekStartKey && s.date <= date).map((s: any) => s.topic);
      const selected = topics.find((t: any) => weekTopics.includes(t.title)) || topics[0];
      data.sessions.push({ date, start_time: "16:00", duration_minutes: 30, subject: selected.subject, topic: "Weekly assessment", activity: `Assess the syllabus topics studied this week, including ${selected.title}.`, session_type: "test" });
    }
    data.sessions.sort((a: any, b: any) => `${a.date} ${a.start_time}`.localeCompare(`${b.date} ${b.start_time}`));

    return NextResponse.json(data);

  } catch (e) {
    console.error(e);

    return NextResponse.json(
      {
        error:
          e instanceof Error
            ? e.message
            : "Timetable generation failed.",
      },
      { status: 500 }
    );
  }
}
