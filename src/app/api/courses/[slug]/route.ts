import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/sqlite";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = getDb();

  const course = db
    .prepare("SELECT * FROM courses WHERE slug = ?")
    .get(slug) as (Record<string, unknown> & { id: string; learning_outcomes_json: string }) | undefined;

  if (!course) {
    return NextResponse.json({ error: "Không tìm thấy khóa học." }, { status: 404 });
  }

  const sections = db
    .prepare("SELECT * FROM course_sections WHERE course_id = ? ORDER BY sort_order ASC")
    .all(course.id) as Array<{ id: string; course_id: string; title: string; description: string; sort_order: number }>;

  const lessons = db
    .prepare(`
      SELECT id, section_id, course_id, slug, title, summary, estimated_minutes, xp_reward, sort_order, language
      FROM lessons
      WHERE course_id = ?
      ORDER BY sort_order ASC
    `)
    .all(course.id) as Array<{
    id: string;
    section_id: string;
    course_id: string;
    slug: string;
    title: string;
    summary: string;
    estimated_minutes: number;
    xp_reward: number;
    sort_order: number;
    language: string;
  }>;

  const lessonsBySection = new Map<string, typeof lessons>();
  for (const l of lessons) {
    const arr = lessonsBySection.get(l.section_id) ?? [];
    arr.push(l);
    lessonsBySection.set(l.section_id, arr);
  }

  const enrichedSections = sections.map((sec) => ({
    ...sec,
    lessons: (lessonsBySection.get(sec.id) ?? []).map((l) => ({
      ...l,
      status: "not_started" as const,
      bookmarked: false,
    })),
  }));

  const relatedQuizzes = db
    .prepare("SELECT id, slug, title, topic, difficulty, time_limit_minutes, xp_reward FROM quizzes WHERE course_id = ?")
    .all(course.id);

  return NextResponse.json({
    course: {
      id: course.id,
      slug: course.slug,
      title: course.title,
      subtitle: course.subtitle,
      language: course.language,
      description: course.description,
      target_audience: course.target_audience,
      learning_outcomes: JSON.parse(course.learning_outcomes_json || "[]"),
      difficulty: course.difficulty,
      estimated_hours: Number(course.estimated_hours),
      icon: course.icon,
      accent_color: course.accent_color,
      section_count: sections.length,
      lesson_count: lessons.length,
    },
    sections: enrichedSections,
    quizzes: relatedQuizzes,
  });
}
