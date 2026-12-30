import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import type { LessonContent } from "@/types/codelab";

export async function GET(
  _request: Request,
  context: { params: Promise<{ lessonSlug: string }> }
) {
  const { lessonSlug } = await context.params;
  const db = getDb();

  const lesson = db.prepare(`
    SELECT l.*, c.slug as course_slug, c.title as course_title, cs.title as section_title, cs.sort_order as section_order
    FROM lessons l
    JOIN courses c ON c.id = l.course_id
    JOIN course_sections cs ON cs.id = l.section_id
    WHERE l.slug = ? OR l.id = ?
    LIMIT 1
  `).get(lessonSlug, lessonSlug) as
    | (Record<string, unknown> & {
        id: string;
        course_id: string;
        section_id: string;
        content_json: string;
      })
    | undefined;

  if (!lesson) {
    return NextResponse.json({ error: "Không tìm thấy bài học." }, { status: 404 });
  }

  const courseLessons = db.prepare(`
    SELECT l.id, l.slug, l.title, l.section_id, cs.title as section_title, cs.sort_order as section_order, l.sort_order, l.estimated_minutes
    FROM lessons l
    JOIN course_sections cs ON cs.id = l.section_id
    WHERE l.course_id = ?
    ORDER BY cs.sort_order ASC, l.sort_order ASC
  `).all(lesson.course_id) as Array<{
    id: string;
    slug: string;
    title: string;
    section_id: string;
    section_title: string;
    section_order: number;
    sort_order: number;
    estimated_minutes: number;
  }>;

  const currentIdx = courseLessons.findIndex((item) => item.id === lesson.id);
  const prevLesson = currentIdx > 0 ? courseLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < courseLessons.length - 1
      ? courseLessons[currentIdx + 1]
      : null;

  return NextResponse.json({
    lesson: {
      id: lesson.id,
      section_id: lesson.section_id,
      course_id: lesson.course_id,
      course_slug: lesson.course_slug,
      course_title: lesson.course_title,
      section_title: lesson.section_title,
      section_order: lesson.section_order,
      slug: lesson.slug,
      title: lesson.title,
      summary: lesson.summary,
      estimated_minutes: Number(lesson.estimated_minutes),
      xp_reward: Number(lesson.xp_reward),
      sort_order: Number(lesson.sort_order),
      language: lesson.language,
      content: JSON.parse(lesson.content_json) as LessonContent,
      status: "not_started",
      saved_code: null,
      checkpoint_passed: false,
      time_spent_seconds: 0,
      bookmarked: false,
    },
    navigation: {
      prev: prevLesson ? { slug: prevLesson.slug, title: prevLesson.title } : null,
      next: nextLesson ? { slug: nextLesson.slug, title: nextLesson.title } : null,
      syllabus: courseLessons.map((item) => ({
        ...item,
        status: "not_started",
      })),
    },
  });
}

const checkpointSchema = z.object({
  action: z.literal("checkpoint"),
  selectedIndex: z.number().int().min(0).max(10),
});

/**
 * Stateless checkpoint verification (no auth/session required).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ lessonSlug: string }> }
) {
  const { lessonSlug } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = checkpointSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Yêu cầu kiểm tra đáp án không hợp lệ." }, { status: 400 });
  }

  const db = getDb();
  const lesson = db
    .prepare("SELECT content_json FROM lessons WHERE slug = ? OR id = ?")
    .get(lessonSlug, lessonSlug) as { content_json: string } | undefined;

  if (!lesson) {
    return NextResponse.json({ error: "Không tìm thấy bài học." }, { status: 404 });
  }

  const content = JSON.parse(lesson.content_json) as LessonContent;
  const isCorrect = parsed.data.selectedIndex === content.checkpointQuiz.correctIndex;

  return NextResponse.json({
    correct: isCorrect,
    explanation: content.checkpointQuiz.explanation,
    correctIndex: content.checkpointQuiz.correctIndex,
  });
}
