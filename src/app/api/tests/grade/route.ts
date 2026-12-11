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

    const { questions, answers, level } = await req.json();

    if (
      !Array.isArray(questions) ||
      !Array.isArray(answers) ||
      questions.length !== answers.length ||
      questions.length > 30
    ) {
      return NextResponse.json(
        { error: "Invalid test submission." },
        { status: 400 }
      );
    }

    const prompt = `
You are a careful, encouraging school examiner for ${level || "a school student"}.

Grade fairly using the supplied official answer keys and marking guides.

Rules:
- Do not award credit for unrelated answers.
- Accept correct answers expressed in different words.
- Explain mistakes and provide corrections.
- Award partial marks when justified by the marking guide.
- Be encouraging and age-appropriate.

Assessment:
${JSON.stringify(
  questions.map((q: any, i: number) => ({
    ...q,
    student_answer: answers[i],
  }))
)}

Return valid JSON only in this format:

{
  "score": 0,
  "max_score": 0,
  "report": "Overall feedback, weak topics and revision actions.",
  "results": [{"marks_awarded": 0, "max_marks": 1, "feedback": "Constructive explanation", "correct_answer": "Answer and explanation"}]
}
Return one results item per question in the same order. Never exceed available marks.
`;

    const aiText = await askGemini(prompt);
    const data = JSON.parse(aiText);

    if (
      typeof data.score !== "number" ||
      typeof data.max_score !== "number" ||
      typeof data.report !== "string" || !Array.isArray(data.results) || data.results.length !== questions.length
    ) {
      throw new Error("Gemini returned an invalid marking report.");
    }

    const maxScore = questions.reduce((total: number, q: any) => total + Math.max(0, Number(q.marks) || 0), 0);
    data.results = data.results.map((r: any, i: number) => ({
      marks_awarded: Math.max(0, Math.min(Number(questions[i].marks) || 0, Number(r.marks_awarded) || 0)),
      max_marks: Math.max(0, Number(questions[i].marks) || 0),
      feedback: String(r.feedback || "Review this answer and try again."),
      correct_answer: String(r.correct_answer || "See the marking guidance from your teacher."),
    }));
    data.max_score = maxScore;
    data.score = data.results.reduce((total: number, r: any) => total + r.marks_awarded, 0);

    return NextResponse.json(data);

  } catch (e) {
    console.error(e);

    return NextResponse.json(
      {
        error:
          e instanceof Error
            ? e.message
            : "Marking failed.",
      },
      { status: 500 }
    );
  }
}
