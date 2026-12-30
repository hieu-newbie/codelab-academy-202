"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Award, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { AiModeProvider } from "@/components/ai/AiModeProvider";
import { PwaInstallProvider } from "@/components/pwa/PwaInstallProvider";
import {
  completeLessonState,
  createEmptyProgressState,
  deleteAiConversationState,
  enrollCourseState,
  markLessonCheckpointState,
  readLocalProgress,
  recordExerciseSubmissionState,
  recordLessonHeartbeatState,
  recordQuizAttemptState,
  saveAiConversationTurnState,
  saveExerciseCodeState,
  saveLessonCodeState,
  toggleExerciseBookmarkState,
  toggleLessonBookmarkState,
  writeLocalProgress,
  type LessonMetaInput,
  type LocalProgressState,
  type UnlockedAchievementNotice,
} from "@/lib/local-storage";
import type {
  AiMessageRecord,
  QuizAttemptRecord,
  SubmissionRecord,
  SubmissionStatus,
  SystemStatus,
  TestCaseResult,
  ThemeMode,
} from "@/types/codelab";

interface LocalProgressContextValue {
  progress: LocalProgressState;
  hydrated: boolean;
  enrollCourse: (courseId: string, courseSlug: string, lastLessonSlug?: string | null) => void;
  saveLessonCode: (meta: LessonMetaInput, code: string) => void;
  recordLessonHeartbeat: (meta: LessonMetaInput, secondsDelta: number) => void;
  markLessonCheckpoint: (meta: LessonMetaInput) => void;
  completeLesson: (meta: LessonMetaInput) => {
    xpGranted: number;
    newlyUnlocked: UnlockedAchievementNotice[];
  };
  toggleLessonBookmark: (lessonId: string) => boolean;
  toggleExerciseBookmark: (exerciseId: string) => boolean;
  saveExerciseCode: (exerciseSlug: string, code: string) => void;
  recordExerciseSubmission: (params: {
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
  }) => {
    submission: SubmissionRecord;
    xpAwarded: number;
    newlyUnlocked: UnlockedAchievementNotice[];
  };
  recordQuizAttempt: (params: {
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
  }) => {
    attempt: QuizAttemptRecord;
    xpAwarded: number;
    newlyUnlocked: UnlockedAchievementNotice[];
  };
  saveAiTurn: (params: {
    conversationId: string | null;
    titleHint: string;
    courseId?: string | null;
    lessonId?: string | null;
    exerciseId?: string | null;
    userMessage: AiMessageRecord;
    assistantMessage: AiMessageRecord;
  }) => string;
  deleteAiConversation: (conversationId: string) => void;
  importProgressBackup: (nextState: LocalProgressState) => void;
}

interface SystemStatusContextValue {
  systemStatus: SystemStatus | null;
}

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "error" | "info" | "achievement";
}

interface ToastContextValue {
  toast: (item: Omit<ToastItem, "id">) => void;
}

const LocalProgressContext = createContext<LocalProgressContextValue | null>(null);
const SystemStatusContext = createContext<SystemStatusContextValue | null>(null);
const ThemeContext = createContext<ThemeContextValue | null>(null);
const ToastContext = createContext<ToastContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  // Always initialize with empty deterministic state for SSR to guarantee 0 Hydration Mismatch
  const [progress, setProgress] = useState<LocalProgressState>(() => createEmptyProgressState());
  const progressRef = useRef<LocalProgressState>(progress);
  const [hydrated, setHydrated] = useState(false);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const commitProgress = useCallback((next: LocalProgressState) => {
    progressRef.current = next;
    setProgress(next);
    writeLocalProgress(next);
  }, []);

  const applyThemeDom = useCallback((mode: ThemeMode) => {
    const root = document.documentElement;
    if (mode === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem("codelab-theme", mode);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  // Hydrate theme + local progress strictly on the client after mount (zero SSR hydration mismatch)
  useEffect(() => {
    let initialTheme: ThemeMode = "dark";
    try {
      const saved = localStorage.getItem("codelab-theme");
      if (saved === "light" || saved === "dark") initialTheme = saved;
    } catch {
      // ignore
    }
    applyThemeDom(initialTheme);

    const loaded = readLocalProgress();
    progressRef.current = loaded;

    const id = requestAnimationFrame(() => {
      setThemeState(initialTheme);
      setProgress(loaded);
      setHydrated(true);
    });
    return () => cancelAnimationFrame(id);
  }, [applyThemeDom]);

  // Fetch public integration capabilities (Judge0 / Gemini AI) without any auth/session
  useEffect(() => {
    let active = true;
    fetch("/api/system/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setSystemStatus(data as SystemStatus);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next);
      applyThemeDom(next);
    },
    [applyThemeDom]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const enrollCourse = useCallback(
    (courseId: string, courseSlug: string, lastLessonSlug?: string | null) => {
      const next = enrollCourseState(progressRef.current, courseId, courseSlug, lastLessonSlug ?? null);
      commitProgress(next);
    },
    [commitProgress]
  );

  const saveLessonCode = useCallback(
    (meta: LessonMetaInput, code: string) => {
      const next = saveLessonCodeState(progressRef.current, meta, code);
      commitProgress(next);
    },
    [commitProgress]
  );

  const recordLessonHeartbeat = useCallback(
    (meta: LessonMetaInput, secondsDelta: number) => {
      const next = recordLessonHeartbeatState(progressRef.current, meta, secondsDelta);
      commitProgress(next);
    },
    [commitProgress]
  );

  const markLessonCheckpoint = useCallback(
    (meta: LessonMetaInput) => {
      const next = markLessonCheckpointState(progressRef.current, meta);
      commitProgress(next);
    },
    [commitProgress]
  );

  const completeLesson = useCallback(
    (meta: LessonMetaInput) => {
      const result = completeLessonState(progressRef.current, meta);
      commitProgress(result.nextState);
      return { xpGranted: result.xpGranted, newlyUnlocked: result.newlyUnlocked };
    },
    [commitProgress]
  );

  const toggleLessonBookmark = useCallback(
    (lessonId: string) => {
      const result = toggleLessonBookmarkState(progressRef.current, lessonId);
      commitProgress(result.nextState);
      return result.bookmarked;
    },
    [commitProgress]
  );

  const toggleExerciseBookmark = useCallback(
    (exerciseId: string) => {
      const result = toggleExerciseBookmarkState(progressRef.current, exerciseId);
      commitProgress(result.nextState);
      return result.bookmarked;
    },
    [commitProgress]
  );

  const saveExerciseCode = useCallback(
    (exerciseSlug: string, code: string) => {
      const next = saveExerciseCodeState(progressRef.current, exerciseSlug, code);
      commitProgress(next);
    },
    [commitProgress]
  );

  const recordExerciseSubmission = useCallback(
    (params: Parameters<typeof recordExerciseSubmissionState>[1]) => {
      const result = recordExerciseSubmissionState(progressRef.current, params);
      commitProgress(result.nextState);
      return {
        submission: result.submission,
        xpAwarded: result.xpAwarded,
        newlyUnlocked: result.newlyUnlocked,
      };
    },
    [commitProgress]
  );

  const recordQuizAttempt = useCallback(
    (params: Parameters<typeof recordQuizAttemptState>[1]) => {
      const result = recordQuizAttemptState(progressRef.current, params);
      commitProgress(result.nextState);
      return {
        attempt: result.attempt,
        xpAwarded: result.xpAwarded,
        newlyUnlocked: result.newlyUnlocked,
      };
    },
    [commitProgress]
  );

  const saveAiTurn = useCallback(
    (params: Parameters<typeof saveAiConversationTurnState>[1]) => {
      const result = saveAiConversationTurnState(progressRef.current, params);
      commitProgress(result.nextState);
      return result.conversationId;
    },
    [commitProgress]
  );

  const deleteAiConversation = useCallback(
    (conversationId: string) => {
      const next = deleteAiConversationState(progressRef.current, conversationId);
      commitProgress(next);
    },
    [commitProgress]
  );

  const importProgressBackup = useCallback(
    (nextState: LocalProgressState) => {
      commitProgress(nextState);
    },
    [commitProgress]
  );

  const toast = useCallback((item: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...item, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <SystemStatusContext.Provider value={{ systemStatus }}>
      <LocalProgressContext.Provider
        value={{
          progress,
          hydrated,
          enrollCourse,
          saveLessonCode,
          recordLessonHeartbeat,
          markLessonCheckpoint,
          completeLesson,
          toggleLessonBookmark,
          toggleExerciseBookmark,
          saveExerciseCode,
          recordExerciseSubmission,
          recordQuizAttempt,
          saveAiTurn,
          deleteAiConversation,
          importProgressBackup,
        }}
      >
        <AiModeProvider>
          <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
            <ToastContext.Provider value={{ toast }}>
              <PwaInstallProvider>{children}</PwaInstallProvider>
              {/* Global Toast Portal */}
              <div
                aria-live="polite"
                className="fixed bottom-4 right-4 z-[100] flex max-w-sm flex-col gap-2.5 pointer-events-none"
              >
                {toasts.map((t) => (
                  <div
                    key={t.id}
                    className="pointer-events-auto animate-fade-in flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-4 shadow-xl shadow-slate-950/15"
                  >
                    <div className="mt-0.5 shrink-0">
                      {t.variant === "success" && <CheckCircle2 className="h-5 w-5 text-emerald-500" />}
                      {t.variant === "error" && <XCircle className="h-5 w-5 text-rose-500" />}
                      {t.variant === "achievement" && <Award className="h-5 w-5 text-amber-500" />}
                      {(!t.variant || t.variant === "info") && <Info className="h-5 w-5 text-blue-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.title}</p>
                      {t.description && (
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {t.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissToast(t.id)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      aria-label="Đóng thông báo"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </ToastContext.Provider>
          </ThemeContext.Provider>
        </AiModeProvider>
      </LocalProgressContext.Provider>
    </SystemStatusContext.Provider>
  );
}

export function useLocalProgress() {
  const ctx = useContext(LocalProgressContext);
  if (!ctx) throw new Error("useLocalProgress must be used inside AppProviders");
  return ctx;
}

export function useSystemStatus() {
  const ctx = useContext(SystemStatusContext);
  if (!ctx) throw new Error("useSystemStatus must be used inside AppProviders");
  return ctx;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside AppProviders");
  return ctx;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside AppProviders");
  return ctx;
}
