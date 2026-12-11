"use client";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import { createClient } from "@/lib/supabase/client";

type Exercise={id:string;type:"mcq"|"short"|"math"|"long";question:string;marks:number;options?:string[];answer_key:string;marking_guide:string;correct_option?:string};
export default function TutorResponse({content}:{content:string}){
 const [busy,setBusy]=useState("");const [answers,setAnswers]=useState<Record<string,string>>({});const [grades,setGrades]=useState<Record<string,string>>({});
 const match=content.match(/<EXERCISES>([\s\S]*?)<\/EXERCISES>/);let exercises:Exercise[]=[];if(match){try{exercises=(JSON.parse(match[1]).questions||[]).map((q:Exercise,i:number)=>({...q,id:q.id||`exercise-${i+1}`}))}catch{}}
 const lesson=content.replace(/<EXERCISES>[\s\S]*?<\/EXERCISES>/,"\n\n### Practice questions\nAnswer each question below. Submit to get feedback.");
 async function submit(q:Exercise){setBusy(q.id);try{const r=await fetch("/api/tests/grade",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({questions:[q],answers:[answers[q.id]||""],level:"student"})});const d=await r.json();if(!r.ok)throw new Error(d.error);setGrades(g=>({...g,[q.id]:`${d.results[0].marks_awarded}/${d.results[0].max_marks} marks — ${d.results[0].feedback}\nCorrect answer: ${d.results[0].correct_answer}`}));const {data:{user}}=await createClient().auth.getUser();if(user)await createClient().from("tests").insert({user_id:user.id,title:"Tutor practice",score:d.score,max_score:d.max_score,report:d.results[0].feedback,questions:[q],answers:[answers[q.id]]});}catch(e){setGrades(g=>({...g,[q.id]:e instanceof Error?e.message:"Could not mark answer. Try again."}));}finally{setBusy("");}}
 return <div className="tutor-content"><ReactMarkdown remarkPlugins={[remarkGfm,remarkMath]} rehypePlugins={[[rehypeKatex,{strict:false}]]}>{lesson}</ReactMarkdown>{exercises.map((q,i)=><section key={q.id||i} className="my-5 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4"><p className="font-bold">Question {i+1}. {q.question} <span className="text-xs muted">({q.marks} marks)</span></p>{q.type==="mcq"?q.options?.map(option=><label key={option} className="mt-2 flex cursor-pointer items-center gap-2"><input type="radio" name={q.id} checked={answers[q.id]===option} onChange={()=>setAnswers(a=>({...a,[q.id]:option}))}/>{option}</label>):q.type==="long"?<textarea className="field mt-3 min-h-32" value={answers[q.id]||""} onChange={e=>setAnswers(a=>({...a,[q.id]:e.target.value}))} aria-label={`Answer to question ${i+1}`}/>:<input className="field mt-3" value={answers[q.id]||""} onChange={e=>setAnswers(a=>({...a,[q.id]:e.target.value}))} placeholder="Write your answer" aria-label={`Answer to question ${i+1}`}/>}<button className="btn mt-3" disabled={!answers[q.id]?.trim()||busy===q.id} onClick={()=>submit(q)}>{busy===q.id?"Marking…":"Submit answer"}</button>{grades[q.id]&&<p role="status" className="mt-3 whitespace-pre-wrap rounded-lg bg-white p-3 text-sm">{grades[q.id]}</p>}</section>)}</div>
}
