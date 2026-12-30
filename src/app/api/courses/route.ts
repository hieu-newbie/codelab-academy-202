import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/sqlite";

export async function GET() {
  const db = getDb();

  const rows = db.prepare(`
    SELECT c.*,
           (SELECT COUNT(*) FROM course_sections cs WHERE cs.course_id = c.id) as section_count,
           (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lesson_count
    FROM courses c
    WHERE c.is_published = 1
    ORDER BY c.sort_order ASC
  `).all() as Array<Record<string, unknown> & { id: string; learning_outcomes_json: string; lesson_count: number }>;

  const lessons = db.prepare(`
    SELECT l.id, l.slug, l.title, l.course_id, c.slug as course_slug, c.title as course_title,
           cs.title as section_title, l.estimated_minutes, l.xp_reward, l.language,
           c.sort_order as course_sort, cs.sort_order as section_sort, l.sort_order as lesson_sort
    FROM lessons l
    JOIN courses c ON c.id = l.course_id
    JOIN course_sections cs ON cs.id = l.section_id
    WHERE c.is_published = 1
    ORDER BY c.sort_order ASC, cs.sort_order ASC, l.sort_order ASC
  `).all();

  const courses = rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    subtitle: c.subtitle,
    language: c.language,
    description: c.description,
    target_audience: c.target_audience,
    learning_outcomes: JSON.parse(c.learning_outcomes_json || "[]"),
    difficulty: c.difficulty,
    estimated_hours: Number(c.estimated_hours),
    icon: c.icon,
    accent_color: c.accent_color,
    is_published: Boolean(c.is_published),
    sort_order: Number(c.sort_order),
    section_count: Number(c.section_count),
    lesson_count: Number(c.lesson_count),
  }));

  return NextResponse.json({ courses, lessons });
}
