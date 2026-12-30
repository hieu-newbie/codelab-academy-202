"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Cpu,
  ExternalLink,
  KeyRound,
  Loader2,
  Power,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import {
  detectApiKeyProvider,
  useAiMode,
  type UserApiKeyProvider,
} from "@/components/ai/AiModeProvider";
import { Badge, Button } from "@/components/ui/primitives";
import { getAiModeDisplayLabel } from "@/lib/ai-tutor-shared";
import { WEBLLM_MODEL_OPTIONS, type WebLlmModelKey } from "@/lib/webllm-tutor";

interface AiModeSettingsPanelProps {
  compact?: boolean;
}

export function AiModeBadgePill({ className = "" }: { className?: string }) {
  const { activeMode, userApiKey, userApiKeyProvider, serverGeminiConfigured } = useAiMode();
  const label =
    activeMode === "gemini" && !serverGeminiConfigured && userApiKey && userApiKeyProvider === "groq"
      ? "Groq AI"
      : getAiModeDisplayLabel(activeMode);
  const style =
    activeMode === "gemini"
      ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
      : activeMode === "webllm"
      ? "border-purple-500/35 bg-purple-500/15 text-purple-700 dark:text-purple-300"
      : "border-cyan-500/35 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold leading-none ${style} ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          activeMode === "gemini"
            ? "bg-emerald-500"
            : activeMode === "webllm"
            ? "bg-purple-500"
            : "bg-cyan-500"
        }`}
      />
      {label}
    </span>
  );
}

export function AiModeSettingsPanel({ compact = false }: AiModeSettingsPanelProps) {
  const {
    activeMode,
    serverGeminiConfigured,
    cloudAiReady,
    userApiKey,
    userApiKeyProvider,
    webGpu,
    webLlmStatus,
    webLlmProgress,
    webLlmModelKey,
    webLlmError,
    fallbackNotice,
    setPreference,
    saveUserApiKey,
    clearUserApiKey,
    setWebLlmModelKey,
    checkWebGpu,
    enableWebLlm,
    disableWebLlm,
    clearFallbackNotice,
  } = useAiMode();

  const [showKeyGuide, setShowKeyGuide] = useState(false);
  const [showWebLlmPanel, setShowWebLlmPanel] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [providerInput, setProviderInput] = useState<UserApiKeyProvider>("gemini");
  const [keySavedBanner, setKeySavedBanner] = useState(false);

  const handleSelectGemini = () => {
    setShowWebLlmPanel(false);
    if (!cloudAiReady) {
      setShowKeyGuide(true);
      setPreference("auto");
      return;
    }
    setShowKeyGuide(false);
    clearFallbackNotice();
    setPreference("auto");
  };

  const handleSelectOffline = () => {
    setShowWebLlmPanel(false);
    setPreference("offline");
  };

  const handleSelectWebLlm = async () => {
    setShowKeyGuide(false);
    setShowWebLlmPanel(true);
    if (!webGpu.checked) {
      await checkWebGpu();
    }
    if (webLlmStatus === "ready") {
      setPreference("webllm");
    }
  };

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    const detected = trimmed.startsWith("gsk_") ? "groq" : providerInput;
    saveUserApiKey(trimmed, detected);
    setKeyInput("");
    setKeySavedBanner(true);
    setTimeout(() => setKeySavedBanner(false), 3500);
  };

  const cloudLabel =
    !serverGeminiConfigured && userApiKey && userApiKeyProvider === "groq"
      ? "Groq AI"
      : "Gemini / AI Cloud";

  return (
    <div
      className={`border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 ${
        compact ? "px-4 py-2.5" : "p-3.5"
      } space-y-2.5 text-xs`}
    >
      {/* Mode switcher pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 mr-0.5">Chế độ:</span>
          <button
            type="button"
            onClick={handleSelectGemini}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              activeMode === "gemini"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-emerald-500/40"
            }`}
            title={
              cloudAiReady
                ? "Đang dùng AI Cloud thông minh (Gemini / Groq)"
                : "Bấm để dán API key miễn phí (Google Gemini hoặc Groq) dùng ngay!"
            }
          >
            <Cloud className="h-3 w-3" />
            {cloudLabel}
            {!cloudAiReady && <span className="text-[10px] opacity-70">(chưa có key)</span>}
          </button>

          <button
            type="button"
            onClick={handleSelectOffline}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              activeMode === "offline"
                ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40"
            }`}
            title="75+ chuyên đề sâu rộng, tính toán trực tiếp & soi lỗi code không cần API key"
          >
            <WifiOff className="h-3 w-3" />
            Offline
          </button>

          <button
            type="button"
            onClick={handleSelectWebLlm}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              activeMode === "webllm" || showWebLlmPanel
                ? "border-purple-500/40 bg-purple-500/15 text-purple-700 dark:text-purple-300"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-purple-500/40"
            }`}
            title="Tùy chọn nâng cao: chạy model Qwen2.5-Coder trực tiếp trên GPU trình duyệt"
          >
            <Cpu className="h-3 w-3" />
            Trong trình duyệt
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowWebLlmPanel(false);
            setShowKeyGuide((v) => !v);
          }}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
        >
          <KeyRound className="h-3 w-3" />
          {showKeyGuide
            ? "Ẩn cấu hình key"
            : userApiKey
            ? "Đổi / Xóa API key"
            : "Thêm key AI miễn phí"}
        </button>
      </div>

      {/* Clear mode hint when running Offline without cloud key */}
      {activeMode === "offline" && !cloudAiReady && !showWebLlmPanel && !showKeyGuide && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
          Đang dùng <strong>Offline thông minh</strong> (75+ chuyên đề, thiết kế thuật toán, tính toán trực tiếp &amp; soi lỗi C++/JS/Python). Muốn AI <strong>đọc ảnh chụp màn hình (Vision)</strong> &amp; suy luận không giới hạn?{" "}
          <button
            type="button"
            onClick={() => setShowKeyGuide(true)}
            className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            Dán API key Gemini / Groq miễn phí ngay tại đây
          </button>{" "}
          hoặc bật{" "}
          <button
            type="button"
            onClick={() => void handleSelectWebLlm()}
            className="font-semibold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
          >
            Qwen2.5-Coder trong trình duyệt
          </button>
          .
        </p>
      )}

      {/* Automatic fallback notice banner */}
      {fallbackNotice && (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-200">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
            <p className="leading-relaxed">{fallbackNotice}</p>
          </div>
          <button
            type="button"
            onClick={clearFallbackNotice}
            className="text-amber-600 dark:text-amber-300 hover:opacity-75 cursor-pointer"
            aria-label="Đóng cảnh báo chuyển chế độ"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Instant Direct Free API Key Setup (Gemini or Groq) — works immediately without editing .env */}
      {showKeyGuide && (
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-3 space-y-2.5 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Kích hoạt AI siêu thông minh miễn phí (dán trực tiếp, không cần sửa file)
            </p>
            <div className="flex items-center gap-3">
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Lấy key Gemini <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Lấy key Groq (Free) <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {userApiKey ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-800 dark:text-emerald-200">
              <span className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Đã kích hoạt {userApiKeyProvider === "groq" ? "Groq AI (Llama 3.3 70B)" : "Google Gemini"} (
                <code className="font-mono">{userApiKey.slice(0, 6)}••••{userApiKey.slice(-4)}</code>)
              </span>
              <button
                type="button"
                onClick={clearUserApiKey}
                className="inline-flex items-center gap-1 text-rose-500 font-semibold hover:underline cursor-pointer"
              >
                <Trash2 className="h-3 w-3" /> Xóa key
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveKey} className="flex flex-wrap items-center gap-2">
              <select
                value={providerInput}
                onChange={(e) => setProviderInput(e.target.value as UserApiKeyProvider)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold"
                aria-label="Chọn nhà cung cấp AI"
              >
                <option value="gemini">Google Gemini (AIza...)</option>
                <option value="groq">Groq Free Llama 70B (gsk_...)</option>
              </select>
              <input
                type="password"
                value={keyInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setKeyInput(val);
                  if (val.trim().length >= 4) {
                    setProviderInput(detectApiKeyProvider(val));
                  }
                }}
                placeholder="Dán API key miễn phí (AIza... hoặc gsk_...) vào đây"
                className="flex-1 min-w-[200px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono text-base sm:text-[11px] outline-none focus:border-blue-500"
              />
              <Button type="submit" size="sm" variant="primary" disabled={!keyInput.trim()}>
                Lưu & Bật ngay
              </Button>
            </form>
          )}

          {keySavedBanner && (
            <p className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Đã lưu vào trình duyệt! Hãy đặt câu hỏi bất kỳ để thử sức AI ngay.
            </p>
          )}

          <p className="text-[10px] text-slate-500 leading-relaxed">
            Key chỉ được lưu cục bộ trong trình duyệt của bạn (không lưu vào cơ sở dữ liệu). Khi chạy trên server/Vercel, bạn cũng có thể đặt biến môi trường <code className="font-mono">GEMINI_API_KEY</code> dùng chung cho mọi người.
          </p>
        </div>
      )}

      {/* Advanced In-Browser WebLLM (WebGPU) Panel — Opt-in ONLY */}
      {showWebLlmPanel && (
        <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-3 space-y-2.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5" />
              Model AI chạy trong trình duyệt (WebLLM · WebGPU)
            </p>
            <Badge
              className={
                webLlmStatus === "ready"
                  ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : webGpu.checked && !webGpu.supported
                  ? "border-rose-500/35 bg-rose-500/15 text-rose-600 dark:text-rose-300"
                  : "border-purple-500/35 bg-purple-500/15 text-purple-700 dark:text-purple-300"
              }
            >
              {webLlmStatus === "ready"
                ? "Đang bật"
                : webLlmStatus === "downloading"
                ? `Đang tải ${webLlmProgress.percent}%`
                : webGpu.checked && !webGpu.supported
                ? "Không có WebGPU"
                : "Tùy chọn nâng cao"}
            </Badge>
          </div>

          {webGpu.checked && !webGpu.supported ? (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Máy hoặc trình duyệt này chưa hỗ trợ WebGPU</p>
                <p className="leading-relaxed">{webGpu.reason}</p>
              </div>
            </div>
          ) : (
            <>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Chạy trực tiếp model LLM ngay trên GPU máy bạn — không cần API key và không gửi code ra ngoài. Model chỉ được tải về (và lưu cache) khi bạn chủ động bấm nút bên dưới.
              </p>

              {webGpu.checked && webGpu.supported && (
                <p className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> {webGpu.reason}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={webLlmModelKey}
                  disabled={webLlmStatus === "downloading" || webLlmStatus === "checking"}
                  onChange={(e) => setWebLlmModelKey(e.target.value as WebLlmModelKey)}
                  className="flex-1 min-w-[180px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-[11px] font-medium"
                  aria-label="Chọn model WebLLM"
                >
                  {WEBLLM_MODEL_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label} ({opt.sizeHint})
                    </option>
                  ))}
                </select>

                {webLlmStatus === "ready" ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => setPreference("webllm")}
                      disabled={activeMode === "webllm"}
                    >
                      {activeMode === "webllm" ? "Đang sử dụng" : "Dùng model này"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={disableWebLlm} title="Tắt model & giải phóng VRAM">
                      <Power className="h-3.5 w-3.5" /> Tắt
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="primary"
                    loading={webLlmStatus === "downloading" || webLlmStatus === "checking"}
                    onClick={() => void enableWebLlm()}
                  >
                    Tải & Bật WebLLM
                  </Button>
                )}
              </div>

              {(webLlmStatus === "downloading" || webLlmStatus === "checking") && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between gap-2 text-purple-700 dark:text-purple-300 font-semibold">
                    <span className="flex items-center gap-1.5 truncate">
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                      {webLlmProgress.text || "Đang tải model WebLLM..."}
                    </span>
                    <span className="font-mono shrink-0">{webLlmProgress.percent}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Tiến trình tải model WebLLM"
                    aria-valuenow={webLlmProgress.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-600 to-indigo-500 transition-all duration-200"
                      style={{ width: `${Math.max(3, Math.min(100, webLlmProgress.percent))}%` }}
                    />
                  </div>
                </div>
              )}

              {webLlmError && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-700 dark:text-rose-300">
                  {webLlmError}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
