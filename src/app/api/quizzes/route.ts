import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/sqlite";

export async function GET() {
  try {
    const db = getDb();

    const rows = db.prepare(`
      SELECT q.*, COALESCE(c.title, 'Tổng hợp') as course_title,
             (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) as question_count
      FROM quizzes q
      LEFT JOIN courses c ON c.id = q.course_id
      ORDER BY q.created_at ASC
    `).all();

    return NextResponse.json({ quizzes: rows });
  } catch (err) {
    console.error("Quizzes GET error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách bài kiểm tra." },
      { status: 500 }
    );
  }
}
