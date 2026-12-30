import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { gradeQuizAttempt } from "@/lib/quiz-grader";
import { generateId } from "@/lib/utils";
import type { QuizQuestionType } from "@/types/codelab";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const db = getDb();

    const quiz = db.prepare(`
      SELECT q.*, COALESCE(c.title, 'Tổng hợp') as course_title
      FROM quizzes q
      LEFT JOIN courses c ON c.id = q.course_id
      WHERE q.slug = ? OR q.id = ?
      LIMIT 1
    `).get(slug, slug) as (Record<string, unknown> & { id: string }) | undefined;

    if (!quiz) {
      return NextResponse.json({ error: "Không tìm thấy bài kiểm tra." }, { status: 404 });
    }

    // Strip correct_answer and explanation before user submits
    const rawQuestions = db
      .prepare(`
        SELECT id, quiz_id, question_type, prompt, code_snippet, options_json, topic_tag, points, sort_order
        FROM quiz_questions
        WHERE quiz_id = ?
        ORDER BY sort_order ASC
      `)
      .all(quiz.id) as Array<Record<string, unknown> & { options_json: string }>;

    const questions = rawQuestions.map((q) => ({
      id: q.id,
      quiz_id: q.quiz_id,
      question_type: q.question_type,
      prompt: q.prompt,
      code_snippet: q.code_snippet,
      options: JSON.parse(q.options_json || "[]"),
      topic_tag: q.topic_tag,
      points: Number(q.points),
      sort_order: Number(q.sort_order),
    }));

    return NextResponse.json({ quiz, questions });
  } catch (err) {
    console.error("Quiz detail GET error:", err);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu bài kiểm tra." },
      { status: 500 }
    );
  }
}

const submitQuizSchema = z.object({
  answers: z.record(z.string(), z.union([z.string(), z.array(z.string())])),
  durationSeconds: z.number().int().min(0).max(7200).optional().default(0),
});

/**
 * Stateless public Quiz grader — keeps answers hidden until submit, returns graded results + weak topics
 * so the client stores history, weak topics, XP and achievements in localStorage.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = submitQuizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu nộp bài kiểm tra không hợp lệ." }, { status: 400 });
    }

    const db = getDb();
    const quiz = db
      .prepare("SELECT * FROM quizzes WHERE slug = ? OR id = ? LIMIT 1")
      .get(slug, slug) as { id: string; pass_score_percent: number; xp_reward: number } | undefined;

    if (!quiz) {
      return NextResponse.json({ error: "Không tìm thấy bài kiểm tra." }, { status: 404 });
    }

    const rawQuestions = db
      .prepare("SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY sort_order ASC")
      .all(quiz.id) as Array<{
      id: string;
      question_type: QuizQuestionType;
      prompt: string;
      correct_answer_json: string;
      explanation: string;
      topic_tag: string;
      points: number;
    }>;

    const gradable = rawQuestions.map((q) => ({
      id: q.id,
      question_type: q.question_type,
      prompt: q.prompt,
      correct_answer: JSON.parse(q.correct_answer_json) as string | string[],
      explanation: q.explanation,
      topic_tag: q.topic_tag,
      points: q.points,
    }));

    const grade = gradeQuizAttempt(gradable, parsed.data.answers, quiz.pass_score_percent);

    const bugsFoundCount = grade.results.filter((r) => {
      const q = gradable.find((g) => g.id === r.question_id);
      return q?.question_type === "find_bug" && r.is_correct;
    }).length;

    return NextResponse.json({
      attempt_id: generateId("qa"),
      ...grade,
      bugs_found_count: bugsFoundCount,
      xp_reward: quiz.xp_reward,
    });
  } catch (err) {
    console.error("Quiz submit POST error:", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi chấm bài kiểm tra." },
      { status: 500 }
    );
  }
}
