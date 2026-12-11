import { NextResponse } from "next/server";
import { askGemini } from "@/lib/openai";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const { text, subject, level, country } = await req.json();
    if (typeof text !== "string" || text.trim().length < 50) {
      return NextResponse.json({ error: "Paste at least 50 characters of syllabus text." }, { status: 400 });
    }
    if (text.length > 180_000) return NextResponse.json({ error: "This syllabus is very long. Split it into subject sections and analyse each section separately." }, { status: 413 });

    // Chunk at paragraph boundaries; each result carries its source order so no section is silently omitted.
    const chunks: string[] = [];
    let current = "";
    for (const paragraph of text.split(/\n\s*\n/)) {
      const pieces = paragraph.length > 18_000 ? paragraph.match(/[\s\S]{1,16000}/g) || [paragraph] : [paragraph];
      for (const piece of pieces) {
        if (current && current.length + piece.length > 18_000) { chunks.push(current); current = ""; }
        current += `${current ? "\n\n" : ""}${piece}`;
      }
    }
    if (current) chunks.push(current);

    const outputs = [];
    for (let i = 0; i < chunks.length; i++) {
      const prompt = `You are a careful syllabus analyst for ${country || "the student's country"}, ${level || "the student's level"}, subject ${subject || "identified from the text"}. Preserve exact syllabus terminology and order. Extract every topic, subtopic, learning objective, and practical activity. Do not invent or silently omit content. State unclear or apparently incomplete content in syllabus_notes. Use source_excerpt to show evidence. Return JSON with subject, syllabus_notes, topics; each topic has title, subtopics[], objectives[], practical_activities[], estimated_minutes, difficulty (easy|medium|hard), source_excerpt. This is section ${i + 1} of ${chunks.length}; analyse only its content.
SYLLABUS SECTION ${i + 1} OF ${chunks.length}:
${chunks[i]}`;
      const parsed = JSON.parse(await askGemini(prompt));
      if (!Array.isArray(parsed.topics) || typeof parsed.subject !== "string") throw new Error(`AI returned an invalid analysis for section ${i + 1} of ${chunks.length}.`);
      outputs.push(parsed);
    }
    const topics = outputs.flatMap((o) => o.topics);
    if (!topics.length) throw new Error("No topics could be identified. The text may be incomplete or unclear.");
    return NextResponse.json({ subject: subject || outputs.find((o) => o.subject)?.subject || "Syllabus", level, country, syllabus_notes: [...new Set(outputs.map((o) => o.syllabus_notes).filter(Boolean))].join(" "), topics, extracted_text: text, analysed_sections: chunks.length });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Syllabus analysis failed." }, { status: 500 });
  }
}
