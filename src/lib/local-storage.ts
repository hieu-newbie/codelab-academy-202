import { z } from "zod";
import { computeLevelInfo } from "@/lib/levels";
import { SEED_ACHIEVEMENTS } from "@/lib/seed/courses-meta";
import { generateId } from "@/lib/utils";
import type {
  AchievementRecord,
  AiConversationRecord,
  AiMessageRecord,
  CourseLanguage,
  DailyActivityPoint,
  LessonStatus,
  QuizAttemptRecord,
  SubmissionRecord,
  SubmissionStatus,
  TestCaseResult,
} from "@/types/codelab";

export const LOCAL_PROGRESS_STORAGE_KEY = "codelab:progress:v2";
const LEGACY_SNAPSHOT_KEY = "codelab:learner_snapshot:v1";

export interface LocalCourseEnrollment {
  courseId: string;
  courseSlug: string;
  lastLessonSlug: string | null;
  enrolledAt: string;
  lastAccessedAt: string;
}

export interface LocalLessonProgress {
  lessonId: string;
  lessonSlug: string;
  lessonTitle?: string;
  courseId: string;
  courseSlug: string;
  courseTitle?: string;
  language?: CourseLanguage;
  status: LessonStatus;
  savedCode: string | null;
  checkpointPassed: boolean;
  timeSpentSeconds: number;
  xpAwarded: boolean;
  completedAt: string | null;
  updatedAt: string;
}

export interface LocalDailyActivity {
  date: string;
  lessons_completed: number;
  exercises_solved: number;
  quizzes_completed: number;
  xp_earned: number;
  study_minutes: number;
}

export interface LocalStreak {
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
}

export interface UnlockedAchievementNotice {
  id: string;
  code: string;
  title: string;
  description: string;
  xp_bonus: number;
}

export interface LocalProgressState {
  version: 2;
  updatedAt: string;
  xp: number;
  level: number;
  totalStudyMinutes: number;
  bugsFixedCount: number;
  streak: LocalStreak;
  enrollments: Record<string, LocalCourseEnrollment>;
  lessonProgress: Record<string, LocalLessonProgress>;
  lessonBookmarks: string[];
  exerciseBookmarks: string[];
  savedExerciseCode: Record<string, string>;
  submissions: SubmissionRecord[];
  quizAttempts: QuizAttemptRecord[];
  dailyActivity: Record<string, LocalDailyActivity>;
  unlockedAchievements: Record<string, string>;
  aiConversations: AiConversationRecord[];
  aiMessages: Record<string, AiMessageRecord[]>;
}

const localProgressSchema = z.object({
  version: z.literal(2),
  updatedAt: z.string(),
  xp: z.number().int().min(0).default(0),
  level: z.number().int().min(1).default(1),
  totalStudyMinutes: z.number().int().min(0).default(0),
  bugsFixedCount: z.number().int().min(0).default(0),
  streak: z
    .object({
      current_streak: z.number().int().min(0).default(0),
      longest_streak: z.number().int().min(0).default(0),
      last_active_date: z.string().nullable().default(null),
    })
    .default({ current_streak: 0, longest_streak: 0, last_active_date: null }),
  enrollments: z.record(z.string(), z.any()).default({}),
  lessonProgress: z.record(z.string(), z.any()).default({}),
  lessonBookmarks: z.array(z.string()).default([]),
  exerciseBookmarks: z.array(z.string()).default([]),
  savedExerciseCode: z.record(z.string(), z.string()).default({}),
  submissions: z.array(z.any()).default([]),
  quizAttempts: z.array(z.any()).default([]),
  dailyActivity: z.record(z.string(), z.any()).default({}),
  unlockedAchievements: z.record(z.string(), z.string()).default({}),
  aiConversations: z.array(z.any()).default([]),
  aiMessages: z.record(z.string(), z.array(z.any())).default({}),
});

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function createEmptyProgressState(): LocalProgressState {
  return {
    version: 2,
    updatedAt: new Date().toISOString(),
    xp: 0,
    level: 1,
    totalStudyMinutes: 0,
    bugsFixedCount: 0,
    streak: {
      current_streak: 0,
      longest_streak: 0,
      last_active_date: null,
    },
    enrollments: {},
    lessonProgress: {},
    lessonBookmarks: [],
    exerciseBookmarks: [],
    savedExerciseCode: {},
    submissions: [],
    quizAttempts: [],
    dailyActivity: {},
    unlockedAchievements: {},
    aiConversations: [],
    aiMessages: {},
  };
}

/**
 * One-time transparent migration if a user already had v1 snapshot data in localStorage
 * before Auth was removed.
 */
function tryMigrateLegacySnapshot(): LocalProgressState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LEGACY_SNAPSHOT_KEY);
    if (!raw) return null;
    const legacy = JSON.parse(raw) as Record<string, unknown>;
    if (!legacy || legacy.version !== 1) return null;

    const base = createEmptyProgressState();
    const prof = (legacy.profile ?? {}) as Record<string, unknown>;
    base.xp = typeof prof.xp === "number" ? Math.max(0, Math.floor(prof.xp)) : 0;
    base.level = computeLevelInfo(base.xp).level;
    base.totalStudyMinutes =
      typeof prof.total_study_minutes === "number" ? Math.max(0, Math.floor(prof.total_study_minutes)) : 0;
    base.bugsFixedCount =
      typeof prof.bugs_fixed_count === "number" ? Math.max(0, Math.floor(prof.bugs_fixed_count)) : 0;

    if (legacy.learning_streak && typeof legacy.learning_streak === "object") {
      const st = legacy.learning_streak as Record<string, unknown>;
      base.streak = {
        current_streak: typeof st.current_streak === "number" ? st.current_streak : 0,
        longest_streak: typeof st.longest_streak === "number" ? st.longest_streak : 0,
        last_active_date: typeof st.last_active_date === "string" ? st.last_active_date : null,
      };
    }

    if (Array.isArray(legacy.lesson_progress)) {
      for (const lp of legacy.lesson_progress as Array<Record<string, unknown>>) {
        if (typeof lp.lesson_id !== "string") continue;
        base.lessonProgress[lp.lesson_id] = {
          lessonId: lp.lesson_id,
          lessonSlug: typeof lp.lesson_slug === "string" ? lp.lesson_slug : lp.lesson_id,
          courseId: typeof lp.course_id === "string" ? lp.course_id : "",
          courseSlug: typeof lp.course_slug === "string" ? lp.course_slug : "",
          status:
            lp.status === "completed" || lp.status === "in_progress" ? lp.status : "not_started",
          savedCode: typeof lp.saved_code === "string" ? lp.saved_code : null,
          checkpointPassed: Boolean(lp.checkpoint_passed),
          timeSpentSeconds: typeof lp.time_spent_seconds === "number" ? lp.time_spent_seconds : 0,
          xpAwarded: Boolean(lp.xp_awarded),
          completedAt: typeof lp.completed_at === "string" ? lp.completed_at : null,
          updatedAt: typeof lp.updated_at === "string" ? lp.updated_at : new Date().toISOString(),
        };
      }
    }

    if (Array.isArray(legacy.lesson_bookmarks)) {
      base.lessonBookmarks = (legacy.lesson_bookmarks as Array<Record<string, unknown>>)
        .map((b) => (typeof b.lesson_id === "string" ? b.lesson_id : ""))
        .filter(Boolean);
    }

    if (Array.isArray(legacy.exercise_bookmarks)) {
      base.exerciseBookmarks = (legacy.exercise_bookmarks as Array<Record<string, unknown>>)
        .map((b) => (typeof b.exercise_id === "string" ? b.exercise_id : ""))
        .filter(Boolean);
    }

    if (Array.isArray(legacy.quiz_attempts)) {
      base.quizAttempts = (legacy.quiz_attempts as Array<Record<string, unknown>>).map((qa) => {
        let weak: string[] = [];
        try {
          weak = JSON.parse(String(qa.weak_topics_json || "[]"));
        } catch {
          weak = [];
        }
        return {
          id: String(qa.id || generateId("qa")),
          quiz_id: String(qa.quiz_id || ""),
          score: Number(qa.score || 0),
          max_score: Number(qa.max_score || 0),
          percentage: Number(qa.percentage || 0),
          passed: Boolean(qa.passed),
          weak_topics: Array.isArray(weak) ? weak : [],
          xp_awarded: Number(qa.xp_awarded || 0),
          duration_seconds: Number(qa.duration_seconds || 0),
          created_at: String(qa.created_at || new Date().toISOString()),
        };
      });
    }

    if (Array.isArray(legacy.daily_activity)) {
      for (const d of legacy.daily_activity as Array<Record<string, unknown>>) {
        if (typeof d.activity_date !== "string") continue;
        base.dailyActivity[d.activity_date] = {
          date: d.activity_date,
          lessons_completed: Number(d.lessons_completed || 0),
          exercises_solved: Number(d.exercises_solved || 0),
          quizzes_completed: Number(d.quizzes_completed || 0),
          xp_earned: Number(d.xp_earned || 0),
          study_minutes: Number(d.study_minutes || 0),
        };
      }
    }

    if (Array.isArray(legacy.user_achievements)) {
      for (const ua of legacy.user_achievements as Array<Record<string, unknown>>) {
        if (typeof ua.achievement_id === "string") {
          base.unlockedAchievements[ua.achievement_id] = String(
            ua.unlocked_at || new Date().toISOString()
          );
        }
      }
    }

    return base;
  } catch {
    return null;
  }
}

export function readLocalProgress(): LocalProgressState {
  if (typeof window === "undefined") {
    return createEmptyProgressState();
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_PROGRESS_STORAGE_KEY);
    if (raw) {
      const parsed = localProgressSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        return parsed.data as LocalProgressState;
      }
    }
    const migrated = tryMigrateLegacySnapshot();
    if (migrated) {
      writeLocalProgress(migrated);
      return migrated;
    }
  } catch {
    // ignore corrupted storage
  }
  return createEmptyProgressState();
}

export function writeLocalProgress(state: LocalProgressState): boolean {
  if (typeof window === "undefined") return false;
  // Strip base64 images from persisted AI messages so 5MB localStorage quota is never exhausted
  const sanitizedMessages: Record<string, AiMessageRecord[]> = {};
  for (const [convId, list] of Object.entries(state.aiMessages)) {
    sanitizedMessages[convId] = list.slice(-60).map((m) => ({
      ...m,
      images: undefined,
    }));
  }

  const storageSafe: LocalProgressState = {
    ...state,
    updatedAt: new Date().toISOString(),
    submissions: state.submissions.slice(0, 150),
    quizAttempts: state.quizAttempts.slice(0, 150),
    aiConversations: state.aiConversations.slice(0, 40),
    aiMessages: sanitizedMessages,
  };

  try {
    window.localStorage.setItem(LOCAL_PROGRESS_STORAGE_KEY, JSON.stringify(storageSafe));
    return true;
  } catch {
    // Retry with trimmed history if browser quota is tight
    try {
      const compact: LocalProgressState = {
        ...storageSafe,
        submissions: storageSafe.submissions.slice(0, 40),
        quizAttempts: storageSafe.quizAttempts.slice(0, 50),
        aiConversations: storageSafe.aiConversations.slice(0, 15),
        aiMessages: Object.fromEntries(
          Object.entries(sanitizedMessages)
            .slice(0, 15)
            .map(([k, v]) => [k, v.slice(-20)])
        ),
      };
      window.localStorage.setItem(LOCAL_PROGRESS_STORAGE_KEY, JSON.stringify(compact));
      return true;
    } catch {
      return false;
    }
  }
}

export function parseProgressBackupJson(rawText: string): LocalProgressState | null {
  try {
    const parsed = localProgressSchema.safeParse(JSON.parse(rawText));
    return parsed.success ? (parsed.data as LocalProgressState) : null;
  } catch {
    return null;
  }
}

function applyActivityAndStreak(
  state: LocalProgressState,
  deltas: {
    lessonsCompleted?: number;
    exercisesSolved?: number;
    quizzesCompleted?: number;
    xpEarned?: number;
    studyMinutes?: number;
  }
): LocalProgressState {
  const today = todayIsoDate();
  const prevDay = state.dailyActivity[today] ?? {
    date: today,
    lessons_completed: 0,
    exercises_solved: 0,
    quizzes_completed: 0,
    xp_earned: 0,
    study_minutes: 0,
  };

  const nextDay: LocalDailyActivity = {
    date: today,
    lessons_completed: prevDay.lessons_completed + (deltas.lessonsCompleted ?? 0),
    exercises_solved: prevDay.exercises_solved + (deltas.exercisesSolved ?? 0),
    quizzes_completed: prevDay.quizzes_completed + (deltas.quizzesCompleted ?? 0),
    xp_earned: prevDay.xp_earned + (deltas.xpEarned ?? 0),
    study_minutes: prevDay.study_minutes + (deltas.studyMinutes ?? 0),
  };

  let currentStreak = state.streak.current_streak;
  let longestStreak = state.streak.longest_streak;
  const lastDate = state.streak.last_active_date;

  if (lastDate !== today) {
    if (lastDate === yesterdayIsoDate()) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
    }
    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
    }
  }

  return {
    ...state,
    totalStudyMinutes: state.totalStudyMinutes + (deltas.studyMinutes ?? 0),
    streak: {
      current_streak: currentStreak,
      longest_streak: longestStreak,
      last_active_date: today,
    },
    dailyActivity: {
      ...state.dailyActivity,
      [today]: nextDay,
    },
  };
}

function evaluateAchievementsClient(
  state: LocalProgressState,
  courseTotalLessonsMap?: Record<string, number>
): { nextState: LocalProgressState; newlyUnlocked: UnlockedAchievementNotice[] } {
  const lessonsCompleted = Object.values(state.lessonProgress).filter(
    (lp) => lp.status === "completed"
  ).length;

  const solvedExercises = new Set(
    state.submissions.filter((s) => s.status === "Accepted").map((s) => s.exercise_id)
  ).size;

  const bugsFixed = state.bugsFixedCount;
  const longestStreak = state.streak.longest_streak;
  const bestQuizScore = state.quizAttempts.reduce((max, a) => Math.max(max, a.percentage), 0);

  let coursesCompleted = 0;
  if (courseTotalLessonsMap) {
    for (const [courseId, totalCount] of Object.entries(courseTotalLessonsMap)) {
      if (totalCount <= 0) continue;
      const doneInCourse = Object.values(state.lessonProgress).filter(
        (lp) => lp.courseId === courseId && lp.status === "completed"
      ).length;
      if (doneInCourse >= totalCount) coursesCompleted += 1;
    }
  }

  const now = new Date().toISOString();
  const newlyUnlocked: UnlockedAchievementNotice[] = [];
  let nextState = state;
  const unlockedMap = { ...state.unlockedAchievements };
  let bonusXpTotal = 0;

  for (const ach of SEED_ACHIEVEMENTS) {
    if (unlockedMap[ach.id]) continue;
    let met = false;
    switch (ach.condition_type) {
      case "lessons_completed":
        met = lessonsCompleted >= ach.condition_value;
        break;
      case "exercises_solved":
        met = solvedExercises >= ach.condition_value;
        break;
      case "bugs_fixed":
        met = bugsFixed >= ach.condition_value;
        break;
      case "streak_days":
        met = longestStreak >= ach.condition_value;
        break;
      case "courses_completed":
        met = coursesCompleted >= ach.condition_value;
        break;
      case "quiz_high_score":
        met = bestQuizScore >= ach.condition_value;
        break;
    }

    if (met) {
      unlockedMap[ach.id] = now;
      bonusXpTotal += ach.xp_bonus;
      newlyUnlocked.push({
        id: ach.id,
        code: ach.code,
        title: ach.title,
        description: ach.description,
        xp_bonus: ach.xp_bonus,
      });
    }
  }

  if (newlyUnlocked.length > 0) {
    const newXp = nextState.xp + bonusXpTotal;
    nextState = {
      ...nextState,
      xp: newXp,
      level: computeLevelInfo(newXp).level,
      unlockedAchievements: unlockedMap,
    };
    if (bonusXpTotal > 0) {
      nextState = applyActivityAndStreak(nextState, { xpEarned: bonusXpTotal });
    }
  }

  return { nextState, newlyUnlocked };
}

export function enrollCourseState(
  state: LocalProgressState,
  courseId: string,
  courseSlug: string,
  lastLessonSlug: string | null = null
): LocalProgressState {
  const now = new Date().toISOString();
  const prev = state.enrollments[courseId];
  return {
    ...state,
    enrollments: {
      ...state.enrollments,
      [courseId]: {
        courseId,
        courseSlug,
        lastLessonSlug: lastLessonSlug ?? prev?.lastLessonSlug ?? null,
        enrolledAt: prev?.enrolledAt ?? now,
        lastAccessedAt: now,
      },
    },
  };
}

export interface LessonMetaInput {
  lessonId: string;
  lessonSlug: string;
  lessonTitle?: string;
  courseId: string;
  courseSlug: string;
  courseTitle?: string;
  language?: CourseLanguage;
  xpReward?: number;
  estimatedMinutes?: number;
  courseTotalLessons?: number;
}

function ensureLessonEntry(state: LocalProgressState, meta: LessonMetaInput): LocalLessonProgress {
  const now = new Date().toISOString();
  const prev = state.lessonProgress[meta.lessonId];
  return {
    lessonId: meta.lessonId,
    lessonSlug: meta.lessonSlug,
    lessonTitle: meta.lessonTitle ?? prev?.lessonTitle,
    courseId: meta.courseId,
    courseSlug: meta.courseSlug,
    courseTitle: meta.courseTitle ?? prev?.courseTitle,
    language: meta.language ?? prev?.language,
    status: prev?.status ?? "in_progress",
    savedCode: prev?.savedCode ?? null,
    checkpointPassed: prev?.checkpointPassed ?? false,
    timeSpentSeconds: prev?.timeSpentSeconds ?? 0,
    xpAwarded: prev?.xpAwarded ?? false,
    completedAt: prev?.completedAt ?? null,
    updatedAt: now,
  };
}

export function saveLessonCodeState(
  state: LocalProgressState,
  meta: LessonMetaInput,
  code: string
): LocalProgressState {
  const withEnroll = enrollCourseState(state, meta.courseId, meta.courseSlug, meta.lessonSlug);
  const entry = ensureLessonEntry(withEnroll, meta);
  return {
    ...withEnroll,
    lessonProgress: {
      ...withEnroll.lessonProgress,
      [meta.lessonId]: {
        ...entry,
        savedCode: code,
        updatedAt: new Date().toISOString(),
      },
    },
  };
}

export function recordLessonHeartbeatState(
  state: LocalProgressState,
  meta: LessonMetaInput,
  secondsDelta: number
): LocalProgressState {
  const withEnroll = enrollCourseState(state, meta.courseId, meta.courseSlug, meta.lessonSlug);
  const entry = ensureLessonEntry(withEnroll, meta);
  let next: LocalProgressState = {
    ...withEnroll,
    lessonProgress: {
      ...withEnroll.lessonProgress,
      [meta.lessonId]: {
        ...entry,
        timeSpentSeconds: entry.timeSpentSeconds + Math.max(0, secondsDelta),
        updatedAt: new Date().toISOString(),
      },
    },
  };
  const addedMins = Math.floor(secondsDelta / 60);
  if (addedMins > 0) {
    next = applyActivityAndStreak(next, { studyMinutes: addedMins });
  }
  return next;
}

export function markLessonCheckpointState(
  state: LocalProgressState,
  meta: LessonMetaInput
): LocalProgressState {
  const withEnroll = enrollCourseState(state, meta.courseId, meta.courseSlug, meta.lessonSlug);
  const entry = ensureLessonEntry(withEnroll, meta);
  return {
    ...withEnroll,
    lessonProgress: {
      ...withEnroll.lessonProgress,
      [meta.lessonId]: {
        ...entry,
        checkpointPassed: true,
        updatedAt: new Date().toISOString(),
      },
    },
  };
}

export function completeLessonState(
  state: LocalProgressState,
  meta: LessonMetaInput
): {
  nextState: LocalProgressState;
  xpGranted: number;
  newlyUnlocked: UnlockedAchievementNotice[];
} {
  const now = new Date().toISOString();
  const withEnroll = enrollCourseState(state, meta.courseId, meta.courseSlug, meta.lessonSlug);
  const entry = ensureLessonEntry(withEnroll, meta);

  let xpGranted = 0;
  let next: LocalProgressState = withEnroll;

  if (!entry.xpAwarded) {
    xpGranted = Math.max(0, meta.xpReward ?? 50);
    const newXp = next.xp + xpGranted;
    next = {
      ...next,
      xp: newXp,
      level: computeLevelInfo(newXp).level,
      lessonProgress: {
        ...next.lessonProgress,
        [meta.lessonId]: {
          ...entry,
          status: "completed",
          xpAwarded: true,
          completedAt: now,
          updatedAt: now,
        },
      },
    };
    next = applyActivityAndStreak(next, {
      lessonsCompleted: 1,
      xpEarned: xpGranted,
      studyMinutes: Math.max(5, Math.min(meta.estimatedMinutes ?? 15, 25)),
    });
  } else {
    next = {
      ...next,
      lessonProgress: {
        ...next.lessonProgress,
        [meta.lessonId]: {
          ...entry,
          status: "completed",
          updatedAt: now,
        },
      },
    };
  }

  const courseTotals =
    meta.courseTotalLessons && meta.courseTotalLessons > 0
      ? { [meta.courseId]: meta.courseTotalLessons }
      : undefined;

  const evaluated = evaluateAchievementsClient(next, courseTotals);
  return {
    nextState: evaluated.nextState,
    xpGranted,
    newlyUnlocked: evaluated.newlyUnlocked,
  };
}

export function toggleLessonBookmarkState(
  state: LocalProgressState,
  lessonId: string
): { nextState: LocalProgressState; bookmarked: boolean } {
  const exists = state.lessonBookmarks.includes(lessonId);
  const nextList = exists
    ? state.lessonBookmarks.filter((id) => id !== lessonId)
    : [lessonId, ...state.lessonBookmarks];
  return {
    nextState: { ...state, lessonBookmarks: nextList },
    bookmarked: !exists,
  };
}

export function toggleExerciseBookmarkState(
  state: LocalProgressState,
  exerciseId: string
): { nextState: LocalProgressState; bookmarked: boolean } {
  const exists = state.exerciseBookmarks.includes(exerciseId);
  const nextList = exists
    ? state.exerciseBookmarks.filter((id) => id !== exerciseId)
    : [exerciseId, ...state.exerciseBookmarks];
  return {
    nextState: { ...state, exerciseBookmarks: nextList },
    bookmarked: !exists,
  };
}

export function saveExerciseCodeState(
  state: LocalProgressState,
  exerciseSlug: string,
  code: string
): LocalProgressState {
  return {
    ...state,
    savedExerciseCode: {
      ...state.savedExerciseCode,
      [exerciseSlug]: code,
    },
  };
}

export function recordExerciseSubmissionState(
  state: LocalProgressState,
  params: {
    exerciseId: string;
    exerciseSlug: string;
    exerciseCode: string;
    exerciseTitle: string;
    xpReward: number;
    language: string;
    sourceCode: string;
    status: SubmissionStatus;
    passedTests: number;
    totalTests: number;
    executionTimeMs: number | null;
    memoryUsedKb: number | null;
    compilerOutput: string | null;
    stderr: string | null;
    stdout: string | null;
    testResults: TestCaseResult[];
  }
): {
  nextState: LocalProgressState;
  submission: SubmissionRecord;
  xpAwarded: number;
  newlyUnlocked: UnlockedAchievementNotice[];
} {
  const now = new Date().toISOString();
  const prevAccepted = state.submissions.some(
    (s) => s.exercise_id === params.exerciseId && s.status === "Accepted"
  );
  const prevFailed = state.submissions.some(
    (s) => s.exercise_id === params.exerciseId && s.status !== "Accepted"
  );

  const eligibleForXp =
    params.status === "Accepted" &&
    params.totalTests > 0 &&
    params.passedTests === params.totalTests &&
    !prevAccepted;

  const xpAwarded = eligibleForXp ? params.xpReward : 0;
  const submission: SubmissionRecord = {
    id: generateId("sub"),
    exercise_id: params.exerciseId,
    exercise_slug: params.exerciseSlug,
    exercise_code: params.exerciseCode,
    exercise_title: params.exerciseTitle,
    language: params.language,
    source_code: params.sourceCode,
    status: params.status,
    passed_tests: params.passedTests,
    total_tests: params.totalTests,
    execution_time_ms: params.executionTimeMs,
    memory_used_kb: params.memoryUsedKb,
    compiler_output: params.compilerOutput,
    stderr: params.stderr,
    stdout: params.stdout,
    test_results: params.testResults,
    xp_awarded: xpAwarded,
    created_at: now,
  };

  const newXp = state.xp + xpAwarded;
  let next: LocalProgressState = {
    ...state,
    xp: newXp,
    level: computeLevelInfo(newXp).level,
    bugsFixedCount: eligibleForXp && prevFailed ? state.bugsFixedCount + 1 : state.bugsFixedCount,
    savedExerciseCode: {
      ...state.savedExerciseCode,
      [params.exerciseSlug]: params.sourceCode,
    },
    submissions: [submission, ...state.submissions].slice(0, 150),
  };

  if (xpAwarded > 0) {
    next = applyActivityAndStreak(next, {
      exercisesSolved: 1,
      xpEarned: xpAwarded,
      studyMinutes: 10,
    });
  } else {
    next = applyActivityAndStreak(next, { studyMinutes: 3 });
  }

  const evaluated = evaluateAchievementsClient(next);
  return {
    nextState: evaluated.nextState,
    submission,
    xpAwarded,
    newlyUnlocked: evaluated.newlyUnlocked,
  };
}

export function recordQuizAttemptState(
  state: LocalProgressState,
  params: {
    quizId: string;
    quizSlug: string;
    quizTitle: string;
    xpReward: number;
    score: number;
    maxScore: number;
    percentage: number;
    passed: boolean;
    weakTopics: string[];
    bugsFoundCount: number;
    durationSeconds: number;
  }
): {
  nextState: LocalProgressState;
  attempt: QuizAttemptRecord;
  xpAwarded: number;
  newlyUnlocked: UnlockedAchievementNotice[];
} {
  const now = new Date().toISOString();
  const alreadyPassed = state.quizAttempts.some(
    (a) => a.quiz_id === params.quizId && a.passed
  );
  const xpAwarded = params.passed && !alreadyPassed ? params.xpReward : 0;

  const attempt: QuizAttemptRecord = {
    id: generateId("qa"),
    quiz_id: params.quizId,
    quiz_slug: params.quizSlug,
    quiz_title: params.quizTitle,
    score: params.score,
    max_score: params.maxScore,
    percentage: params.percentage,
    passed: params.passed,
    weak_topics: params.weakTopics,
    xp_awarded: xpAwarded,
    duration_seconds: params.durationSeconds,
    created_at: now,
  };

  const newXp = state.xp + xpAwarded;
  let next: LocalProgressState = {
    ...state,
    xp: newXp,
    level: computeLevelInfo(newXp).level,
    bugsFixedCount:
      params.bugsFoundCount > 0 && !alreadyPassed
        ? state.bugsFixedCount + params.bugsFoundCount
        : state.bugsFixedCount,
    quizAttempts: [attempt, ...state.quizAttempts].slice(0, 150),
  };

  next = applyActivityAndStreak(next, {
    quizzesCompleted: 1,
    xpEarned: xpAwarded,
    studyMinutes: Math.max(2, Math.round(params.durationSeconds / 60)),
  });

  const evaluated = evaluateAchievementsClient(next);
  return {
    nextState: evaluated.nextState,
    attempt,
    xpAwarded,
    newlyUnlocked: evaluated.newlyUnlocked,
  };
}

export function saveAiConversationTurnState(
  state: LocalProgressState,
  params: {
    conversationId: string | null;
    titleHint: string;
    courseId?: string | null;
    lessonId?: string | null;
    exerciseId?: string | null;
    userMessage: AiMessageRecord;
    assistantMessage: AiMessageRecord;
  }
): { nextState: LocalProgressState; conversationId: string } {
  const now = new Date().toISOString();
  const convId = params.conversationId || generateId("conv");
  const existing = state.aiConversations.find((c) => c.id === convId);
  const autoTitle =
    params.titleHint.trim().slice(0, 60) + (params.titleHint.trim().length > 60 ? "..." : "");

  const updatedConv: AiConversationRecord = existing
    ? { ...existing, updated_at: now }
    : {
        id: convId,
        title: autoTitle || "Cuộc trò chuyện mới",
        course_id: params.courseId ?? null,
        lesson_id: params.lessonId ?? null,
        exercise_id: params.exerciseId ?? null,
        created_at: now,
        updated_at: now,
      };

  const otherConvs = state.aiConversations.filter((c) => c.id !== convId);
  const prevMsgs = state.aiMessages[convId] ?? [];
  const nextMsgs = [
    ...prevMsgs,
    { ...params.userMessage, conversation_id: convId },
    { ...params.assistantMessage, conversation_id: convId },
  ].slice(-60);

  return {
    conversationId: convId,
    nextState: {
      ...state,
      aiConversations: [updatedConv, ...otherConvs].slice(0, 40),
      aiMessages: {
        ...state.aiMessages,
        [convId]: nextMsgs,
      },
    },
  };
}

export function deleteAiConversationState(
  state: LocalProgressState,
  conversationId: string
): LocalProgressState {
  const nextMessages = { ...state.aiMessages };
  delete nextMessages[conversationId];
  return {
    ...state,
    aiConversations: state.aiConversations.filter((c) => c.id !== conversationId),
    aiMessages: nextMessages,
  };
}

export function aggregateWeakTopics(
  state: LocalProgressState,
  limit = 10
): Array<{ topic: string; misses: number }> {
  const counts = new Map<string, number>();
  for (const attempt of state.quizAttempts) {
    for (const topic of attempt.weak_topics || []) {
      counts.set(topic, (counts.get(topic) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([topic, misses]) => ({ topic, misses }))
    .sort((a, b) => b.misses - a.misses)
    .slice(0, limit);
}

export function getAchievementsWithStatus(state: LocalProgressState): AchievementRecord[] {
  return SEED_ACHIEVEMENTS.map((a) => {
    const unlockedAt = state.unlockedAchievements[a.id] ?? null;
    return {
      ...a,
      unlocked: Boolean(unlockedAt),
      unlocked_at: unlockedAt,
    };
  }).sort((a, b) => Number(Boolean(b.unlocked)) - Number(Boolean(a.unlocked)) || a.xp_bonus - b.xp_bonus);
}

function buildDateWindow(days: number): string[] {
  const dates: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

function formatDayLabel(isoDate: string): string {
  const [, m, d] = isoDate.split("-");
  return `${d}/${m}`;
}

export function buildActivitySeries(state: LocalProgressState): {
  activity_daily: DailyActivityPoint[];
  activity_weekly: DailyActivityPoint[];
  activity_monthly: DailyActivityPoint[];
} {
  const actMap = state.dailyActivity;

  const activity_daily: DailyActivityPoint[] = buildDateWindow(7).map((date) => {
    const r = actMap[date];
    return {
      date,
      label: formatDayLabel(date),
      lessons_completed: r?.lessons_completed ?? 0,
      exercises_solved: r?.exercises_solved ?? 0,
      quizzes_completed: r?.quizzes_completed ?? 0,
      xp_earned: r?.xp_earned ?? 0,
      study_minutes: r?.study_minutes ?? 0,
    };
  });

  const last28 = buildDateWindow(28);
  const activity_weekly: DailyActivityPoint[] = [];
  for (let w = 0; w < 4; w++) {
    const slice = last28.slice(w * 7, w * 7 + 7);
    const agg = slice.reduce(
      (acc, d) => {
        const r = actMap[d];
        if (r) {
          acc.lessons_completed += r.lessons_completed;
          acc.exercises_solved += r.exercises_solved;
          acc.quizzes_completed += r.quizzes_completed;
          acc.xp_earned += r.xp_earned;
          acc.study_minutes += r.study_minutes;
        }
        return acc;
      },
      { lessons_completed: 0, exercises_solved: 0, quizzes_completed: 0, xp_earned: 0, study_minutes: 0 }
    );
    activity_weekly.push({
      date: slice[0],
      label: `Tuần ${w + 1}`,
      ...agg,
    });
  }

  const activity_monthly: DailyActivityPoint[] = [];
  const allRows = Object.values(actMap);
  const now = new Date();
  for (let m = 5; m >= 0; m--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const prefix = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const agg = allRows
      .filter((r) => r.date.startsWith(prefix))
      .reduce(
        (acc, r) => {
          acc.lessons_completed += r.lessons_completed;
          acc.exercises_solved += r.exercises_solved;
          acc.quizzes_completed += r.quizzes_completed;
          acc.xp_earned += r.xp_earned;
          acc.study_minutes += r.study_minutes;
          return acc;
        },
        { lessons_completed: 0, exercises_solved: 0, quizzes_completed: 0, xp_earned: 0, study_minutes: 0 }
      );
    activity_monthly.push({
      date: `${prefix}-01`,
      label: `T${dt.getMonth() + 1}/${String(dt.getFullYear()).slice(2)}`,
      ...agg,
    });
  }

  return { activity_daily, activity_weekly, activity_monthly };
}
