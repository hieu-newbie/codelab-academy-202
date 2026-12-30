"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Bot,
  Bug,
  Code2,
  Compass,
  History,
  ImagePlus,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Wand2,
  X,
  ZoomIn,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useLocalProgress, useToast } from "@/components/providers";
import { useAiMode } from "@/components/ai/AiModeProvider";
import { AiModeBadgePill, AiModeSettingsPanel } from "@/components/ai/AiModeSettingsPanel";
import { Button, LoadingState, SimpleMarkdown } from "@/components/ui/primitives";
import {
  MAX_AI_CODE_CHARS,
  MAX_AI_IMAGES_PER_MESSAGE,
  MAX_AI_MESSAGE_CHARS,
  type AiImageAttachment,
} from "@/lib/ai-tutor-shared";
import {
  extractClipboardImageFiles,
  processSelectedImageFiles,
} from "@/lib/image-upload";
import { generateOfflineTutorReply } from "@/lib/offline-tutor";
import { generateId } from "@/lib/utils";
import { askWebLlmTutor } from "@/lib/webllm-tutor";
import type { AiMessageRecord, CourseRecord } from "@/types/codelab";

const MODES = [
  { id: "explain", label: "Giải thích", fullLabel: "Giải thích kiến thức", icon: Sparkles },
  { id: "debug", label: "Soi lỗi code", fullLabel: "Phân tích lỗi code", icon: Bug },
  { id: "hint", label: "Giải bài tập", fullLabel: "Hỗ trợ giải bài tập", icon: Compass },
  { id: "generate_practice", label: "Tạo Quiz", fullLabel: "Tạo bài tập & Quiz", icon: Wand2 },
] as const;

interface UiMessage extends AiMessageRecord {
  providerLabel?: string;
  fallbackNotice?: string | null;
}

export default function AiTutorPage() {
  const { progress, hydrated, saveAiTurn, deleteAiConversation } = useLocalProgress();
  const { activeMode, preference, getCustomApiHeaders, reportFallbackToOffline } = useAiMode();
  const { toast } = useToast();

  const conversations = progress.aiConversations;
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("explain");
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [input, setInput] = useState("");
  const [attachedImages, setAttachedImages] = useState<AiImageAttachment[]>([]);
  const [processingImages, setProcessingImages] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<AiImageAttachment | null>(null);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize multi-line composer textarea smoothly up to 160px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  // Close lightbox on Escape key
  useEffect(() => {
    if (!lightboxImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxImage]);

  const loadCourses = useCallback(async () => {
    setLoadingList(true);
    try {
      const courseRes = await fetch("/api/courses", { cache: "no-store" });
      if (courseRes.ok) {
        const cd = await courseRes.json();
        setCourses(cd.courses || []);
      }
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadCourses();
    }, 0);
    return () => clearTimeout(t);
  }, [loadCourses]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const openConversation = (id: string) => {
    setActiveConvId(id);
    setMobileHistoryOpen(false);
    setMessages(progress.aiMessages[id] ?? []);
  };

  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
    setCodeSnippet("");
    setShowCodeBox(false);
    setAttachedImages([]);
    setMobileHistoryOpen(false);
  };

  const handleDeleteConversation = (id: string) => {
    deleteAiConversation(id);
    if (activeConvId === id) startNewChat();
    toast({ title: "Đã xóa cuộc trò chuyện", variant: "info" });
  };

  const handleAddImageFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setProcessingImages(true);
    try {
      const { added, warnings } = await processSelectedImageFiles(files, attachedImages.length);
      if (added.length > 0) {
        setAttachedImages((prev) => [...prev, ...added].slice(0, MAX_AI_IMAGES_PER_MESSAGE));
        toast({
          title: `Đã đính kèm ${added.length} ảnh`,
          description: "Ảnh đã được nén tối ưu. Bấm Gửi để Gia sư AI phân tích!",
          variant: "success",
        });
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
    const pastedImages = extractClipboardImageFiles(e);
    if (pastedImages.length > 0) {
      e.preventDefault();
      void handleAddImageFiles(pastedImages);
    }
  };

  const handleSend = async (promptOverride?: string) => {
    const rawText = (promptOverride ?? input).trim();
    const imagesToSend = promptOverride ? [] : attachedImages;
    if ((!rawText && imagesToSend.length === 0) || sending) return;

    const effectiveText =
      rawText ||
      "Hãy đọc kỹ hình ảnh tôi vừa gửi, nhận diện nội dung/code/đề bài hoặc lỗi trong ảnh rồi giải thích chi tiết và hướng dẫn cách giải bằng tiếng Việt.";

    const historySnapshot = messages.map((m) => ({ role: m.role, content: m.content }));
    const nowIso = new Date().toISOString();
    const optimisticUser: UiMessage = {
      id: generateId("msg"),
      conversation_id: activeConvId ?? "new",
      role: "user",
      content: rawText || `[Đã gửi ${imagesToSend.length} hình ảnh để AI phân tích]`,
      code_context: codeSnippet.trim() || null,
      images: imagesToSend.length > 0 ? imagesToSend : undefined,
      created_at: nowIso,
    };
    setMessages((prev) => [...prev, optimisticUser]);
    if (!promptOverride) {
      setInput("");
      setAttachedImages([]);
    }
    setSending(true);

    const selectedCourse = courses.find((c) => c.id === selectedCourseId);
    const localTutorCtx = {
      courseTitle: selectedCourse?.title ?? null,
      courseLanguage: selectedCourse?.language ?? "cpp",
      codeContext: codeSnippet.trim() || null,
      images: imagesToSend.length > 0 ? imagesToSend : null,
      mode,
    };

    const persistTurnLocally = (assistantMsg: AiMessageRecord) => {
      const savedConvId = saveAiTurn({
        conversationId: activeConvId,
        titleHint: rawText || effectiveText,
        courseId: selectedCourseId || null,
        userMessage: optimisticUser,
        assistantMessage: assistantMsg,
      });
      if (!activeConvId) {
        setActiveConvId(savedConvId);
      }
    };

    try {
      // Path 1: In-browser WebLLM (WebGPU)
      if (activeMode === "webllm" && imagesToSend.length === 0) {
        try {
          const webRes = await askWebLlmTutor({
            message: effectiveText,
            history: historySnapshot,
            context: localTutorCtx,
          });
          const assistantMsg: UiMessage = {
            id: generateId("msg"),
            conversation_id: activeConvId || "new",
            role: "assistant",
            content: webRes.reply,
            code_context: null,
            created_at: new Date().toISOString(),
            providerLabel: webRes.provider,
          };
          setMessages((prev) => [...prev, assistantMsg]);
          persistTurnLocally(assistantMsg);
          setCodeSnippet("");
          setShowCodeBox(false);
          return;
        } catch (err) {
          const reason = `Model WebLLM trong trình duyệt gặp lỗi (${
            err instanceof Error ? err.message : "lỗi WebGPU"
          }). Hệ thống đã tự động chuyển sang chế độ Gợi ý thông minh Offline.`;
          reportFallbackToOffline(reason);
          const offlineReply = generateOfflineTutorReply({
            message: effectiveText,
            history: historySnapshot,
            context: localTutorCtx,
          });
          const assistantMsg: UiMessage = {
            id: generateId("msg"),
            conversation_id: activeConvId || "new",
            role: "assistant",
            content: offlineReply,
            code_context: null,
            created_at: new Date().toISOString(),
            providerLabel: "Gợi ý thông minh Offline",
            fallbackNotice: reason,
          };
          setMessages((prev) => [...prev, assistantMsg]);
          persistTurnLocally(assistantMsg);
          return;
        }
      }

      // Path 2: Stateless Server Provider (Gemini Vision / Groq Vision -> automatic Offline fallback)
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getCustomApiHeaders(),
        },
        body: JSON.stringify({
          conversationId: activeConvId,
          message: rawText,
          history: historySnapshot,
          codeContext: codeSnippet.trim() || null,
          images: imagesToSend,
          courseId: selectedCourseId || null,
          mode,
          preferredMode: preference === "offline" ? "offline" : "auto",
        }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.error || `HTTP ${res.status}`);
      }

      const data = await res.json();

      if (data.fallbackUsed && data.fallbackReason) {
        reportFallbackToOffline(data.fallbackReason);
      }

      const assistantMsg: UiMessage = {
        ...data.assistantMessage,
        providerLabel: data.provider || "Gợi ý thông minh Offline",
        fallbackNotice: data.fallbackUsed ? data.fallbackReason : null,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      persistTurnLocally(assistantMsg);
      setCodeSnippet("");
      setShowCodeBox(false);
    } catch {
      const reason =
        "Mất kết nối mạng tới máy chủ AI. Hệ thống đã tự động chuyển sang chế độ Gợi ý thông minh Offline cục bộ.";
      reportFallbackToOffline(reason);
      const offlineReply = generateOfflineTutorReply({
        message: effectiveText,
        history: historySnapshot,
        context: localTutorCtx,
      });
      const assistantMsg: UiMessage = {
        id: generateId("msg"),
        conversation_id: activeConvId || "new",
        role: "assistant",
        content: offlineReply,
        code_context: null,
        created_at: new Date().toISOString(),
        providerLabel: "Gợi ý thông minh Offline (Cục bộ)",
        fallbackNotice: reason,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      persistTurnLocally(assistantMsg);
    } finally {
      setSending(false);
    }
  };

  if (!hydrated || loadingList) {
    return (
      <AppShell fullBleed>
        <LoadingState message="Đang khởi tạo Gia sư Lập trình AI..." />
      </AppShell>
    );
  }

  const historyListContent = (
    <>
      <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <Button variant="primary" size="sm" className="w-full" onClick={startNewChat}>
          <Plus className="h-4 w-4" /> Cuộc trò chuyện mới
        </Button>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-500">Chế độ đang dùng:</span>
          <AiModeBadgePill />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {conversations.length === 0 ? (
          <p className="p-3 text-xs text-slate-500 text-center">
            Chưa có lịch sử hội thoại nào.
          </p>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs cursor-pointer transition-colors ${
                activeConvId === conv.id
                  ? "bg-blue-600/15 text-blue-600 dark:text-blue-400 font-semibold"
                  : "hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-600 dark:text-slate-300"
              }`}
              onClick={() => openConversation(conv.id)}
            >
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{conv.title}</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteConversation(conv.id);
                }}
                className="opacity-70 lg:opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                aria-label="Xóa hội thoại"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </>
  );

  const canSend = (input.trim().length > 0 || attachedImages.length > 0) && !sending && !processingImages;

  return (
    <AppShell fullBleed>
      <div className="flex flex-1 min-h-0 flex-col lg:flex-row overflow-hidden">
        {/* Desktop Conversation History Sidebar */}
        <aside className="hidden lg:flex lg:w-72 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] flex-col min-h-0">
          {historyListContent}
        </aside>

        {/* Mobile Slide-Over Conversation History Drawer */}
        {mobileHistoryOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileHistoryOpen(false)}
            />
            <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-3.5 py-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <History className="h-3.5 w-3.5 text-blue-500" /> Lịch sử hội thoại ({conversations.length})
                </span>
                <button
                  type="button"
                  onClick={() => setMobileHistoryOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Đóng lịch sử hội thoại"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {historyListContent}
            </div>
          </div>
        )}

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#f8fafc] dark:bg-[#090e1a]">
          {/* Mobile Quick Top Bar (History + New Chat + Mode Badge) */}
          <div className="flex lg:hidden items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] px-3 py-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileHistoryOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <History className="h-3.5 w-3.5 text-blue-500" />
                Lịch sử ({conversations.length})
              </button>
              <button
                type="button"
                onClick={startNewChat}
                className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Mới
              </button>
            </div>
            <AiModeBadgePill />
          </div>

          {/* Mode & Context Selector Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] px-3 sm:px-4 py-2 shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
              {MODES.map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      mode === m.id
                        ? "bg-blue-600 text-white shadow-xs"
                        : "border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-500/40"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="sm:hidden">{m.label}</span>
                    <span className="hidden sm:inline">{m.fullLabel}</span>
                  </button>
                );
              })}
            </div>

            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full sm:w-auto rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium"
              aria-label="Ngữ cảnh khóa học"
            >
              <option value="">Tự do (Mọi chủ đề lập trình & CNTT)</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  Ngữ cảnh: {c.title}
                </option>
              ))}
            </select>
          </div>

          {/* AI Provider Mode Switcher (Gemini Vision / Groq Vision / Offline / WebLLM) */}
          <div className="shrink-0">
            <AiModeSettingsPanel compact />
          </div>

          {/* Messages Feed */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3 py-4 sm:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="max-w-2xl mx-auto my-2 sm:my-6 space-y-5">
                <div className="text-center space-y-2">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25">
                    <Bot className="h-6 w-6" />
                  </div>
                  <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                    Xin chào! Tôi là Gia sư Lập trình AI của CODELAB
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    Hỗ trợ nhập câu hỏi/đề bài dài tới <strong>30.000 ký tự</strong>, <strong>gửi ảnh chụp đề bài &amp; màn hình lỗi</strong> (hoặc dán ảnh bằng <kbd className="font-mono text-[11px]">Ctrl+V</kbd>), thiết kế thuật toán tự động, tính toán trực tiếp &amp; soi lỗi đa ngôn ngữ (C++, JS, Python)!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  {[
                    {
                      title: "Thiết kế thuật toán từ đề bài mới",
                      prompt:
                        "Cho mảng N <= 10^5 phần tử và Q truy vấn cập nhật giá trị tại vị trí i và tính tổng đoạn [L, R]. Hãy phân tích giới hạn, độ phức tạp và khung code C++17?",
                    },
                    {
                      title: "Giải toán & phương trình trực tiếp",
                      prompt: "Giải phương trình bậc 2: x^2 - 5x + 6 = 0 và giải thích từng bước tính Delta?",
                    },
                    {
                      title: "Kiến thức CNTT rộng: Dijkstra, SQL, OS, Web",
                      prompt: "Giải thích thuật toán Dijkstra trong C++ kèm ví dụ và khi nào dùng BFS hay Bellman-Ford?",
                    },
                    {
                      title: "Phân tích độ phức tạp & tránh TLE",
                      prompt: "Với N = 10^5 dùng thuật toán O(N^2) có bị TLE không? Nên chọn thuật toán gì?",
                    },
                  ].map((s) => (
                    <button
                      key={s.title}
                      type="button"
                      onClick={() => void handleSend(s.prompt)}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 sm:p-4 text-left hover:border-blue-500/50 transition-all cursor-pointer"
                    >
                      <p className="text-xs font-bold text-blue-600 dark:text-blue-400 mb-1">
                        {s.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {s.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-4">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[92%] sm:max-w-[88%] rounded-2xl p-3.5 sm:p-4 space-y-2.5 ${
                        m.role === "user"
                          ? "bg-blue-600 text-white shadow-sm"
                          : "border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
                      }`}
                    >
                      {m.role === "user" ? (
                        <div className="space-y-2.5 text-sm">
                          {m.images && m.images.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {m.images.map((img, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setLightboxImage(img)}
                                  className="group relative overflow-hidden rounded-xl border border-white/25 bg-slate-950/30 cursor-pointer"
                                  title="Bấm để phóng to ảnh"
                                >
                                  <Image
                                    src={img.dataUrl}
                                    alt={img.name || `Ảnh đính kèm ${idx + 1}`}
                                    width={220}
                                    height={160}
                                    unoptimized
                                    className="h-28 w-auto max-w-[200px] sm:h-36 sm:max-w-[240px] object-cover"
                                  />
                                  <span className="absolute bottom-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-950/70 text-white opacity-85 group-hover:opacity-100">
                                    <ZoomIn className="h-3.5 w-3.5" />
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                          <p className="whitespace-pre-wrap break-words leading-relaxed">{m.content}</p>
                          {m.code_context && (
                            <pre className="overflow-x-auto rounded-xl bg-slate-950/80 p-3 font-mono text-xs text-slate-100">
                              <code>{m.code_context}</code>
                            </pre>
                          )}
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
                  </div>
                ))}
                {sending && (
                  <div className="flex items-center gap-2 text-xs text-blue-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {activeMode === "webllm"
                      ? "Model WebLLM đang suy luận trên WebGPU..."
                      : activeMode === "gemini"
                      ? "AI Cloud (Vision) đang phân tích & soạn câu trả lời..."
                      : "Đang phân tích đề bài, hình ảnh & code (Chế độ Offline thông minh)..."}
                  </div>
                )}
                <div ref={endRef} />
              </div>
            )}
          </div>

          {/* Upgraded Multi-Line Composer + Image Upload + 30K Char Limit */}
          <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4 shrink-0">
            <div className="max-w-3xl mx-auto space-y-2">
              {/* Optional Code Context Box (up to 80,000 chars) */}
              {showCodeBox && (
                <div className="space-y-1">
                  <textarea
                    rows={4}
                    maxLength={MAX_AI_CODE_CHARS}
                    value={codeSnippet}
                    onChange={(e) => setCodeSnippet(e.target.value)}
                    placeholder="Dán đoạn code dài (C++, JS, Python, HTML... tối đa 80.000 ký tự) để Gia sư AI phân tích lỗi hoặc giải thích từng dòng..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-950 p-3 font-mono text-base sm:text-xs text-slate-100 outline-none focus:border-blue-500"
                  />
                  <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
                    <span>Hỗ trợ phân tích C++, JavaScript, TypeScript, Python</span>
                    <span className="font-mono">
                      {codeSnippet.length.toLocaleString("vi-VN")} / {MAX_AI_CODE_CHARS.toLocaleString("vi-VN")} ký tự
                    </span>
                  </div>
                </div>
              )}

              {/* Attached Image Preview Strip */}
              {attachedImages.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-500/25 bg-blue-500/5 p-2">
                  {attachedImages.map((img, idx) => (
                    <div key={idx} className="relative group">
                      <button
                        type="button"
                        onClick={() => setLightboxImage(img)}
                        className="block overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                        title="Xem ảnh lớn"
                      >
                        <Image
                          src={img.dataUrl}
                          alt={img.name || `Ảnh ${idx + 1}`}
                          width={72}
                          height={56}
                          unoptimized
                          className="h-14 w-18 object-cover"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachedImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white shadow cursor-pointer hover:bg-rose-500"
                        aria-label="Xóa ảnh đính kèm"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <span className="text-[11px] text-slate-500 ml-1">
                    {attachedImages.length}/{MAX_AI_IMAGES_PER_MESSAGE} ảnh sẵn sàng gửi
                  </span>
                </div>
              )}

              {/* Hidden file input (supports gallery & mobile camera!) */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                aria-label="Chọn ảnh đính kèm câu hỏi"
                onChange={(e) => {
                  if (e.target.files) void handleAddImageFiles(e.target.files);
                }}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSend();
                }}
                className="flex items-end gap-1.5 sm:gap-2"
              >
                <div className="flex items-center gap-1.5 shrink-0 pb-0.5">
                  <Button
                    type="button"
                    size="md"
                    variant={attachedImages.length > 0 ? "secondary" : "outline"}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={processingImages || attachedImages.length >= MAX_AI_IMAGES_PER_MESSAGE}
                    title="Gửi ảnh chụp màn hình lỗi, đề bài hoặc sơ đồ (tối đa 3 ảnh · hỗ trợ Ctrl+V)"
                    aria-label="Đính kèm hình ảnh"
                    className="px-2.5 sm:px-3"
                  >
                    {processingImages ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ImagePlus className="h-4 w-4 text-blue-500" />
                    )}
                    <span className="hidden md:inline">
                      Ảnh{attachedImages.length > 0 ? ` (${attachedImages.length})` : ""}
                    </span>
                  </Button>

                  <Button
                    type="button"
                    size="md"
                    variant={showCodeBox ? "secondary" : "outline"}
                    onClick={() => setShowCodeBox(!showCodeBox)}
                    title="Đính kèm khung code lớn (tối đa 80.000 ký tự)"
                    aria-label="Đính kèm đoạn code"
                    className="px-2.5 sm:px-3"
                  >
                    <Code2 className="h-4 w-4" />
                    <span className="hidden md:inline">Code</span>
                  </Button>
                </div>

                <div className="flex-1 min-w-0">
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
                        void handleSend();
                      }
                    }}
                    placeholder="Nhập câu hỏi hoặc dán đề bài dài, code, ảnh (Ctrl+V)..."
                    className="block w-full resize-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-base sm:text-sm leading-snug outline-none focus:border-blue-500 max-h-40"
                  />
                </div>

                <Button
                  type="submit"
                  size="md"
                  loading={sending}
                  disabled={!canSend}
                  className="shrink-0 mb-0.5 px-3 sm:px-4"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Gửi</span>
                </Button>
              </form>

              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 px-1">
                <span className="truncate">
                  <span className="hidden sm:inline">Enter để gửi · Shift+Enter xuống dòng · </span>
                  Hỗ trợ dán ảnh (Ctrl+V) &amp; gửi đề bài dài tới 30.000 ký tự
                </span>
                {input.length > 0 && (
                  <span
                    className={`font-mono shrink-0 ${
                      input.length > MAX_AI_MESSAGE_CHARS * 0.9
                        ? "text-amber-500 font-bold"
                        : "text-slate-400"
                    }`}
                  >
                    {input.length.toLocaleString("vi-VN")} / {MAX_AI_MESSAGE_CHARS.toLocaleString("vi-VN")}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xs"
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
            className="relative max-h-[88vh] max-w-[94vw] overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={lightboxImage.dataUrl}
              alt={lightboxImage.name || "Xem ảnh phóng to"}
              width={1200}
              height={900}
              unoptimized
              className="max-h-[84vh] w-auto object-contain"
            />
            {lightboxImage.name && (
              <p className="border-t border-white/10 px-4 py-2 text-center text-xs text-slate-300 truncate">
                {lightboxImage.name}
              </p>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
