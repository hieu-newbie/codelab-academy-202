"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  Bug,
  ImagePlus,
  Loader2,
  Send,
  Sparkles,
  X,
  ZoomIn,
} from "lucide-react";
import { useToast } from "@/components/providers";
import { useAiMode } from "@/components/ai/AiModeProvider";
import { AiModeBadgePill, AiModeSettingsPanel } from "@/components/ai/AiModeSettingsPanel";
import { Badge, Button, SimpleMarkdown } from "@/components/ui/primitives";
import type { AiErrorContext, AiExecutionContext } from "@/components/editor/CodePlayground";
import {
  MAX_AI_IMAGES_PER_MESSAGE,
  MAX_AI_MESSAGE_CHARS,
  type AiImageAttachment,
  type TutorContext,
} from "@/lib/ai-tutor-shared";
import {
  extractClipboardImageFiles,
  processSelectedImageFiles,
} from "@/lib/image-upload";
import { generateOfflineTutorReply } from "@/lib/offline-tutor";
import { askWebLlmTutor } from "@/lib/webllm-tutor";

export interface AiProblemContext {
  title?: string;
  difficulty?: string;
  statement?: string;
  constraints?: string;
  sampleInput?: string;
  sampleOutput?: string;
  hints?: string[];
}

interface AiTutorDrawerProps {
  open: boolean;
  onClose: () => void;
  courseId?: string;
  lessonId?: string;
  exerciseId?: string;
  language?: string;
  contextTitle: string;
  currentCode: string;
  problemContext?: AiProblemContext | null;
  executionContext?: AiExecutionContext | null;
  errorContext?: AiErrorContext | null;
}

interface ChatItem {
  role: "user" | "assistant";
  content: string;
  images?: AiImageAttachment[];
  providerLabel?: string;
  fallbackNotice?: string | null;
}

export function AiTutorDrawer({
  open,
  onClose,
  courseId,
  lessonId,
  exerciseId,
  language = "cpp",
  contextTitle,
  currentCode,
  problemContext = null,
  executionContext = null,
  errorContext = null,
}: AiTutorDrawerProps) {
  const { toast } = useToast();
  const { activeMode, preference, getCustomApiHeaders, reportFallbackToOffline } = useAiMode();

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [input, setInput] = useState("");
  const [attachedImages, setAttachedImages] = useState<AiImageAttachment[]>([]);
  const [processingImages, setProcessingImages] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<AiImageAttachment | null>(null);
  const [mode, setMode] = useState<"explain" | "debug" | "hint" | "generate_practice">("explain");
  const [sending, setSending] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [input, open]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, sending, open]);

  if (!open) return null;

  const effectiveError: AiErrorContext | null =
    errorContext ||
    (executionContext &&
    executionContext.status !== "Idle" &&
    executionContext.status !== "Running" &&
    executionContext.status !== "Accepted"
      ? {
          status: executionContext.status,
          vietnameseSummary: executionContext.vietnameseSummary,
          compileOutput: executionContext.compileOutput,
          stderr: executionContext.stderr,
          failedSummary: executionContext.failedSummary,
        }
      : null);

  const buildTutorContext = (
    customMode: typeof mode,
    images: AiImageAttachment[]
  ): TutorContext => ({
    courseLanguage: language,
    exerciseTitle: problemContext?.title || contextTitle,
    exerciseDifficulty: problemContext?.difficulty || null,
    problemStatement: problemContext?.statement || null,
    problemConstraints: problemContext?.constraints || null,
    sampleInput: problemContext?.sampleInput || null,
    sampleOutput: problemContext?.sampleOutput || null,
    problemHints: problemContext?.hints || null,
    codeContext: currentCode.trim() || null,
    images: images.length > 0 ? images : null,
    stdin: executionContext?.stdin ?? problemContext?.sampleInput ?? null,
    stdout: executionContext?.stdout ?? null,
    expectedOutput: executionContext?.expectedOutput ?? problemContext?.sampleOutput ?? null,
    executionStatus: executionContext?.status ?? effectiveError?.status ?? null,
    compileOutput: executionContext?.compileOutput ?? effectiveError?.compileOutput ?? null,
    stderr: executionContext?.stderr ?? effectiveError?.stderr ?? null,
    failedTestSummary: executionContext?.failedSummary ?? effectiveError?.failedSummary ?? null,
    mode: customMode,
  });

  const handleAddImageFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setProcessingImages(true);
    try {
      const { added, warnings } = await processSelectedImageFiles(files, attachedImages.length);
      if (added.length > 0) {
        setAttachedImages((prev) => [...prev, ...added].slice(0, MAX_AI_IMAGES_PER_MESSAGE));
      }
      for (const w of warnings) {
        toast({ title: w, variant: "info" });
      }
    } finally {
      setProcessingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = extractClipboardImageFiles(e);
    if (pasted.length > 0) {
      e.preventDefault();
      void handleAddImageFiles(pasted);
    }
  };

  const sendPrompt = async (promptText: string, customMode = mode, isQuickChip = false) => {
    const trimmed = promptText.trim();
    const imagesToSend = isQuickChip ? [] : attachedImages;
    if ((!trimmed && imagesToSend.length === 0) || sending) return;

    const effectiveText =
      trimmed ||
      "Hãy đọc kỹ hình ảnh tôi vừa gửi, nhận diện nội dung/code/đề bài hoặc lỗi trong ảnh rồi giải thích chi tiết bằng tiếng Việt.";

    const historySnapshot = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: trimmed || `[Đã gửi ${imagesToSend.length} hình ảnh]`,
        images: imagesToSend.length > 0 ? imagesToSend : undefined,
      },
    ]);
    if (!isQuickChip) {
      setInput("");
      setAttachedImages([]);
    }
    setSending(true);

    const tutorCtx = buildTutorContext(customMode, imagesToSend);

    try {
      // Path 1: In-browser WebLLM (WebGPU) — text-only; image messages route to Vision/server
      if (activeMode === "webllm" && imagesToSend.length === 0) {
        try {
          const webRes = await askWebLlmTutor({
            message: effectiveText,
            history: historySnapshot,
            context: tutorCtx,
          });
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: webRes.reply,
              providerLabel: webRes.provider,
            },
          ]);
          return;
        } catch (err) {
          const reason = `Model WebLLM trong trình duyệt gặp lỗi (${
            err instanceof Error ? err.message : "lỗi WebGPU"
          }). Hệ thống đã tự động chuyển sang chế độ Gợi ý thông minh Offline.`;
          reportFallbackToOffline(reason);
          const offlineReply = generateOfflineTutorReply({
            message: effectiveText,
            history: historySnapshot,
            context: tutorCtx,
          });
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: offlineReply,
              providerLabel: "Gợi ý thông minh Offline",
              fallbackNotice: reason,
            },
          ]);
          return;
        }
      }

      // Path 2: Server Provider (Gemini Vision / Groq Vision if key exists -> automatic Offline fallback)
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getCustomApiHeaders(),
        },
        body: JSON.stringify({
          conversationId,
          message: trimmed,
          history: historySnapshot,
          codeContext: currentCode.trim() || null,
          images: imagesToSend,
          stdin: tutorCtx.stdin,
          stdout: tutorCtx.stdout,
          expectedOutput: tutorCtx.expectedOutput,
          executionStatus: tutorCtx.executionStatus,
          compileOutput: tutorCtx.compileOutput,
          stderr: tutorCtx.stderr,
          failedTestSummary: tutorCtx.failedTestSummary,
          problemStatement: tutorCtx.problemStatement,
          problemConstraints: tutorCtx.problemConstraints,
          courseId,
          lessonId,
          exerciseId,
          mode: customMode,
          preferredMode: preference === "offline" ? "offline" : "auto",
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.conversationId) setConversationId(data.conversationId);

      if (data.fallbackUsed && data.fallbackReason) {
        reportFallbackToOffline(data.fallbackReason);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            data.assistantMessage?.content ||
            generateOfflineTutorReply({ message: effectiveText, context: tutorCtx }),
          providerLabel: data.provider || "Gợi ý thông minh Offline",
          fallbackNotice: data.fallbackUsed ? data.fallbackReason : null,
        },
      ]);
    } catch {
      const reason =
        "Mất kết nối mạng hoặc không thể liên hệ máy chủ AI. Hệ thống đã tự động chuyển sang chế độ Gợi ý thông minh Offline để bạn tiếp tục sửa bài.";
      reportFallbackToOffline(reason);
      const offlineReply = generateOfflineTutorReply({
        message: effectiveText,
        history: historySnapshot,
        context: tutorCtx,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: offlineReply,
          providerLabel: "Gợi ý thông minh Offline (Cục bộ)",
          fallbackNotice: reason,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const hasInput = Boolean(executionContext?.stdin?.trim());
  const hasOutput = Boolean(executionContext?.stdout?.trim());
  const canSend = (input.trim().length > 0 || attachedImages.length > 0) && !sending && !processingImages;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 flex h-[100dvh] w-full sm:max-w-lg flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-3.5 sm:px-4 py-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Bot className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">Gia sư Lập trình AI</h3>
                <AiModeBadgePill />
              </div>
              <p className="text-[11px] text-slate-500 truncate">Ngữ cảnh: {contextTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Đóng Gia sư AI"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher + Free Google AI Studio / Groq Key Guide */}
        <div className="shrink-0">
          <AiModeSettingsPanel compact />
        </div>

        {/* Rich Attached Context Pill */}
        <div className="border-b border-slate-200 dark:border-slate-800 px-3.5 sm:px-4 py-2 bg-white dark:bg-[#0b1120] text-[11px] space-y-1.5 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Tự động gửi kèm:</span>
            {problemContext && (
              <Badge className="border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-[10px]">
                Đề bài
              </Badge>
            )}
            <Badge className="border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-300 text-[10px]">
              Code ({currentCode.split("\n").length} dòng)
            </Badge>
            {hasInput && (
              <Badge className="border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px]">
                Input
              </Badge>
            )}
            {hasOutput && (
              <Badge className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-[10px]">
                Output
              </Badge>
            )}
            {effectiveError && (
              <Badge className="border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300 text-[10px]">
                Lỗi ({effectiveError.status})
              </Badge>
            )}
          </div>
          {effectiveError && (
            <div className="flex items-start gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span className="line-clamp-2 font-mono text-[10px]">
                {effectiveError.vietnameseSummary ||
                  effectiveError.stderr ||
                  effectiveError.compileOutput ||
                  effectiveError.failedSummary}
              </span>
            </div>
          )}
        </div>

        {/* Quick Action Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 px-3.5 sm:px-4 py-2 bg-slate-50/70 dark:bg-slate-900/40 shrink-0">
          {effectiveError && (
            <button
              type="button"
              onClick={() => {
                setMode("debug");
                void sendPrompt(
                  `Đoạn code của tôi vừa gặp lỗi (${effectiveError.status}). Hãy chỉ ra dòng lỗi, nguyên nhân gốc rễ và gợi ý cách sửa từng bước (không đưa lời giải hoàn chỉnh).`,
                  "debug",
                  true
                );
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/25 cursor-pointer"
            >
              <Bug className="h-3 w-3" /> Sửa lỗi vừa gặp
            </button>
          )}
          {[
            {
              m: "debug" as const,
              label: "Kiểm tra lỗi tiềm ẩn",
              q: "Hãy rà soát đoạn code hiện tại (tràn số, thiếu dấu ;, vòng lặp, kiểu dữ liệu...) và gợi ý hướng sửa từng bước, chưa đưa đáp án hoàn chỉnh.",
            },
            {
              m: "hint" as const,
              label: "Gợi ý bước tiếp theo",
              q: "Đừng đưa ngay lời giải hoàn chỉnh, hãy gợi ý hướng tiếp cận từng bước giúp tôi.",
            },
            {
              m: "explain" as const,
              label: "Giải thích code",
              q: "Hãy giải thích từng dòng đoạn code hiện tại của tôi thật dễ hiểu bằng tiếng Việt.",
            },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => {
                setMode(chip.m);
                void sendPrompt(chip.q, chip.m, true);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-blue-500/25 bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-300 hover:bg-blue-500/20 cursor-pointer"
            >
              <Sparkles className="h-3 w-3" /> {chip.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 space-y-3.5">
          {messages.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-xs text-slate-500 space-y-1.5">
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                Gia sư AI sẵn sàng hoạt động ngay (không bắt buộc API key)!
              </p>
              <p className="leading-relaxed">
                Hệ thống tự gửi kèm <strong>đề bài, code, input, output và lỗi</strong>. Bạn cũng có thể gửi câu hỏi dài tới <strong>30.000 ký tự</strong> hoặc đính kèm <strong>ảnh chụp màn hình</strong> để AI hỗ trợ nhanh nhất.
              </p>
            </div>
          )}

          {messages.map((m, i) => (
            <div
              key={i}
              className={`rounded-2xl p-3.5 text-sm space-y-2 ${
                m.role === "user"
                  ? "ml-6 sm:ml-8 bg-blue-600 text-white"
                  : "mr-2 sm:mr-4 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80"
              }`}
            >
              {m.role === "user" ? (
                <div className="space-y-2">
                  {m.images && m.images.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {m.images.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setLightboxImage(img)}
                          className="group relative overflow-hidden rounded-lg border border-white/25 cursor-pointer"
                        >
                          <Image
                            src={img.dataUrl}
                            alt={img.name || `Ảnh ${idx + 1}`}
                            width={160}
                            height={120}
                            unoptimized
                            className="h-24 w-auto max-w-[180px] object-cover"
                          />
                          <span className="absolute bottom-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-950/70 text-white">
                            <ZoomIn className="h-3 w-3" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                </div>
              ) : (
                <>
                  {m.providerLabel && (
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {m.providerLabel}
                    </p>
                  )}
                  {m.fallbackNotice && (
                    <div className="flex items-start gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
                      <span>{m.fallbackNotice}</span>
                    </div>
                  )}
                  <SimpleMarkdown content={m.content} />
                </>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-blue-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              {activeMode === "webllm"
                ? "Model WebLLM trên WebGPU đang suy luận..."
                : activeMode === "gemini"
                ? "AI Cloud đang phân tích bài của bạn..."
                : "Đang phân tích code & lỗi (Chế độ Offline thông minh)..."}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Upgraded Multi-Line Composer + Image Upload */}
        <div className="border-t border-slate-200 dark:border-slate-800 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2 shrink-0 bg-white dark:bg-[#0d1424]">
          {attachedImages.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-500/25 bg-blue-500/5 p-2">
              {attachedImages.map((img, idx) => (
                <div key={idx} className="relative">
                  <button
                    type="button"
                    onClick={() => setLightboxImage(img)}
                    className="block overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                  >
                    <Image
                      src={img.dataUrl}
                      alt={img.name || `Ảnh ${idx + 1}`}
                      width={56}
                      height={44}
                      unoptimized
                      className="h-11 w-14 object-cover"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttachedImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute -right-1.5 -top-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-rose-600 text-white shadow cursor-pointer"
                    aria-label="Xóa ảnh đính kèm"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              ))}
              <span className="text-[10px] text-slate-500">
                {attachedImages.length}/{MAX_AI_IMAGES_PER_MESSAGE} ảnh
              </span>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            aria-label="Đính kèm hình ảnh cho Gia sư AI"
            onChange={(e) => {
              if (e.target.files) void handleAddImageFiles(e.target.files);
            }}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt(input);
            }}
            className="flex items-end gap-1.5"
          >
            <Button
              type="button"
              size="md"
              variant={attachedImages.length > 0 ? "secondary" : "outline"}
              onClick={() => fileInputRef.current?.click()}
              disabled={processingImages || attachedImages.length >= MAX_AI_IMAGES_PER_MESSAGE}
              title="Đính kèm ảnh chụp lỗi hoặc đề bài (tối đa 3 ảnh)"
              aria-label="Đính kèm ảnh"
              className="px-2.5 mb-0.5 shrink-0"
            >
              {processingImages ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4 text-blue-500" />
              )}
            </Button>

            <textarea
              ref={textareaRef}
              rows={1}
              maxLength={MAX_AI_MESSAGE_CHARS}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={handlePaste}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void sendPrompt(input);
                }
              }}
              placeholder="Hỏi về lỗi code, dán đề bài dài hoặc ảnh (Ctrl+V)..."
              className="flex-1 resize-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-base sm:text-sm leading-snug outline-none focus:border-blue-500 max-h-32"
            />

            <Button type="submit" size="md" loading={sending} disabled={!canSend} className="mb-0.5 shrink-0">
              <Send className="h-4 w-4" />
            </Button>
          </form>

          {input.length > 200 && (
            <p className="text-right font-mono text-[10px] text-slate-400">
              {input.length.toLocaleString("vi-VN")} / {MAX_AI_MESSAGE_CHARS.toLocaleString("vi-VN")} ký tự
            </p>
          )}
        </div>
      </div>

      {/* Lightbox inside Drawer */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xs"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            aria-label="Đóng xem ảnh lớn"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="relative max-h-[88vh] max-w-[94vw] overflow-hidden rounded-2xl border border-white/15 bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={lightboxImage.dataUrl}
              alt={lightboxImage.name || "Ảnh phóng to"}
              width={1200}
              height={900}
              unoptimized
              className="max-h-[84vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
