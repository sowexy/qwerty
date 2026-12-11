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
        { error: "Sign in required." },
        { status: 401 }
      );
    }

    const { level, topic, question, syllabus_context, country } =
      await req.json();

    if (!question || typeof question !== "string") {
      return NextResponse.json(
        { error: "Please enter your question." },
        { status: 400 }
      );
    }

    const prompt = `
You are a patient, qualified, encouraging tutor for ${level || "a student"} in ${country || "the student's country"}.

Teach using age-appropriate, simple language.

Always format with clear Markdown headings, numbered steps, concise paragraphs, bullets, bold definitions, worked examples, a short summary and revision tips. Use age-appropriate language.
Put every exercise, quiz item, or revision question only inside the structured exercise block below; do not write unanswerable questions in the lesson text.
For mathematical expressions use valid LaTeX delimiters: inline \( ... \) and displayed \[ ... \].
Teach and demonstrate before practice. When generating exercises, each question MUST contain a unique id, type (mcq|short|math|long), marks, question, and for mcq options and correct_option. For short/math/long include answer_key and marking_guide. Do not reveal any answer key in the lesson text. Keep a separate final JSON block exactly as <EXERCISES>{"questions":[...]}</EXERCISES> so the app can render answer inputs.

Answer the learner's exact question.

If syllabus context is supplied, stay within it.
Do not claim unsupported topics are examinable.

If the learner is confused, try a different analogy
or explanation.

Encourage understanding, not copying.

Topic: ${topic || "General learning"}

Syllabus context:
${JSON.stringify(syllabus_context || "No matching syllabus topic found")}

Learner's question:
${question}
`;

    const answer = await askGemini(prompt, false);

    return NextResponse.json({
      answer: answer || "I couldn't prepare an explanation.",
    });

  } catch (e) {
    console.error(e);

    return NextResponse.json(
      {
        error:
          e instanceof Error
            ? e.message
            : "Tutor unavailable.",
      },
      { status: 500 }
    );
  }
}
