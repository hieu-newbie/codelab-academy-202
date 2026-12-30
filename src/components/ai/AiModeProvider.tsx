"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useSystemStatus } from "@/components/providers";
import type { AiModePreference, AiProviderMode } from "@/lib/ai-tutor-shared";
import {
  checkWebGpuSupport,
  getLoadedWebLlmInfo,
  initWebLlmEngine,
  unloadWebLlmEngine,
  type WebGpuCheckResult,
  type WebLlmLoadProgress,
  type WebLlmModelKey,
} from "@/lib/webllm-tutor";

export type WebLlmStatus = "idle" | "checking" | "downloading" | "ready" | "error";
export type UserApiKeyProvider = "gemini" | "groq";

interface StoredUserAiKey {
  provider: UserApiKeyProvider;
  apiKey: string;
}

interface AiModeContextValue {
  /** Effective provider mode displayed on "Hỏi AI" button and headers */
  activeMode: AiProviderMode;
  /** User-selected mode preference */
  preference: AiModePreference;
  /** Whether server has GEMINI_API_KEY / external AI key configured */
  serverGeminiConfigured: boolean;
  /** Whether either server env OR user-entered browser key is ready */
  cloudAiReady: boolean;
  /** Optional user-entered API key stored locally in browser only */
  userApiKey: string;
  userApiKeyProvider: UserApiKeyProvider;
  serverProviderLabel: string;
  /** WebGPU capability check result */
  webGpu: WebGpuCheckResult & { checked: boolean };
  /** WebLLM loading state */
  webLlmStatus: WebLlmStatus;
  webLlmProgress: WebLlmLoadProgress;
  webLlmModelKey: WebLlmModelKey;
  webLlmError: string | null;
  /** Latest automatic fallback notice (e.g. quota exceeded / invalid key / network drop) */
  fallbackNotice: string | null;
  setPreference: (next: AiModePreference) => void;
  saveUserApiKey: (apiKey: string, provider?: UserApiKeyProvider) => void;
  clearUserApiKey: () => void;
  getCustomApiHeaders: () => Record<string, string>;
  setWebLlmModelKey: (next: WebLlmModelKey) => void;
  checkWebGpu: () => Promise<WebGpuCheckResult>;
  enableWebLlm: (modelOverride?: WebLlmModelKey) => Promise<boolean>;
  disableWebLlm: () => Promise<void>;
  reportFallbackToOffline: (reason: string) => void;
  clearFallbackNotice: () => void;
}

const AiModeContext = createContext<AiModeContextValue | null>(null);

const PREF_STORAGE_KEY = "codelab:ai_mode_preference";
const USER_KEY_STORAGE_KEY = "codelab:user_ai_key:v1";

export function detectApiKeyProvider(key: string): UserApiKeyProvider {
  return key.trim().startsWith("gsk_") ? "groq" : "gemini";
}

export function AiModeProvider({ children }: { children: React.ReactNode }) {
  const { systemStatus } = useSystemStatus();
  const serverGeminiConfigured = Boolean(systemStatus?.ai_tutor_configured);
  const serverProviderLabel = systemStatus?.ai_provider || "Gợi ý thông minh Offline";

  const [preference, setPreferenceState] = useState<AiModePreference>("auto");
  const [userApiKey, setUserApiKey] = useState<string>("");
  const [userApiKeyProvider, setUserApiKeyProvider] = useState<UserApiKeyProvider>("gemini");

  const [webGpu, setWebGpu] = useState<WebGpuCheckResult & { checked: boolean }>({
    checked: false,
    supported: false,
    hasF16: false,
    reason: "Chưa kiểm tra WebGPU.",
  });
  const [webLlmStatus, setWebLlmStatus] = useState<WebLlmStatus>(() =>
    getLoadedWebLlmInfo().ready ? "ready" : "idle"
  );
  const [webLlmProgress, setWebLlmProgress] = useState<WebLlmLoadProgress>({
    percent: getLoadedWebLlmInfo().ready ? 100 : 0,
    text: getLoadedWebLlmInfo().ready ? "Model WebLLM đã sẵn sàng!" : "",
  });
  const [webLlmModelKey, setWebLlmModelKey] = useState<WebLlmModelKey>("qwen-coder-1.5b");
  const [webLlmError, setWebLlmError] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  // Restore saved preference & optional browser-local user API key
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(PREF_STORAGE_KEY);
        if (saved === "offline" || saved === "auto" || saved === "gemini") {
          setPreferenceState(saved);
        }
        const rawKey = localStorage.getItem(USER_KEY_STORAGE_KEY);
        if (rawKey) {
          const parsed = JSON.parse(rawKey) as Partial<StoredUserAiKey>;
          if (typeof parsed.apiKey === "string" && parsed.apiKey.trim()) {
            const cleaned = parsed.apiKey.trim();
            setUserApiKey(cleaned);
            setUserApiKeyProvider(
              parsed.provider === "groq" ? "groq" : detectApiKeyProvider(cleaned)
            );
          }
        }
      } catch {
        // ignore storage errors
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const setPreference = useCallback((next: AiModePreference) => {
    setPreferenceState(next);
    if (next !== "offline") {
      setFallbackNotice(null);
    }
    try {
      if (next !== "webllm") {
        localStorage.setItem(PREF_STORAGE_KEY, next);
      }
    } catch {
      // ignore
    }
  }, []);

  const saveUserApiKey = useCallback((apiKey: string, provider?: UserApiKeyProvider) => {
    const cleaned = apiKey.trim();
    if (!cleaned) return;
    const resolvedProvider = provider ?? detectApiKeyProvider(cleaned);
    setUserApiKey(cleaned);
    setUserApiKeyProvider(resolvedProvider);
    setFallbackNotice(null);
    setPreferenceState("auto");
    try {
      localStorage.setItem(
        USER_KEY_STORAGE_KEY,
        JSON.stringify({ provider: resolvedProvider, apiKey: cleaned } satisfies StoredUserAiKey)
      );
      localStorage.setItem(PREF_STORAGE_KEY, "auto");
    } catch {
      // ignore
    }
  }, []);

  const clearUserApiKey = useCallback(() => {
    setUserApiKey("");
    setUserApiKeyProvider("gemini");
    try {
      localStorage.removeItem(USER_KEY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const getCustomApiHeaders = useCallback((): Record<string, string> => {
    if (!userApiKey.trim()) return {};
    return {
      "x-codelab-ai-key": userApiKey.trim(),
      "x-codelab-ai-provider": userApiKeyProvider,
    };
  }, [userApiKey, userApiKeyProvider]);

  const runWebGpuCheck = useCallback(async () => {
    const result = await checkWebGpuSupport();
    setWebGpu({ checked: true, ...result });
    return result;
  }, []);

  const enableWebLlm = useCallback(
    async (modelOverride?: WebLlmModelKey) => {
      const chosenKey = modelOverride ?? webLlmModelKey;
      setWebLlmModelKey(chosenKey);
      setWebLlmError(null);
      setFallbackNotice(null);
      setWebLlmStatus("checking");
      setWebLlmProgress({ percent: 0, text: "Đang kiểm tra khả năng hỗ trợ WebGPU của trình duyệt..." });

      const gpu = await runWebGpuCheck();
      if (!gpu.supported) {
        setWebLlmStatus("error");
        setWebLlmError(gpu.reason);
        setPreferenceState("offline");
        return false;
      }

      setWebLlmStatus("downloading");
      const res = await initWebLlmEngine(chosenKey, (p) => {
        setWebLlmProgress(p);
      });

      if (!res.ok) {
        setWebLlmStatus("error");
        setWebLlmError(res.error || "Không thể khởi chạy model WebLLM trong trình duyệt.");
        setPreferenceState("offline");
        return false;
      }

      setWebLlmStatus("ready");
      setPreferenceState("webllm");
      return true;
    },
    [webLlmModelKey, runWebGpuCheck]
  );

  const disableWebLlm = useCallback(async () => {
    await unloadWebLlmEngine();
    setWebLlmStatus("idle");
    setWebLlmProgress({ percent: 0, text: "" });
    setWebLlmError(null);
    setPreferenceState("auto");
  }, []);

  const reportFallbackToOffline = useCallback((reason: string) => {
    setFallbackNotice(reason);
    setPreferenceState("offline");
  }, []);

  const clearFallbackNotice = useCallback(() => {
    setFallbackNotice(null);
  }, []);

  const cloudAiReady = serverGeminiConfigured || Boolean(userApiKey.trim());

  // Compute effective display mode for "Hỏi AI" button & headers
  let activeMode: AiProviderMode;
  if (preference === "webllm" && webLlmStatus === "ready") {
    activeMode = "webllm";
  } else if (preference === "offline" || fallbackNotice) {
    activeMode = "offline";
  } else if (cloudAiReady) {
    activeMode = "gemini";
  } else {
    activeMode = "offline";
  }

  return (
    <AiModeContext.Provider
      value={{
        activeMode,
        preference,
        serverGeminiConfigured,
        cloudAiReady,
        userApiKey,
        userApiKeyProvider,
        serverProviderLabel,
        webGpu,
        webLlmStatus,
        webLlmProgress,
        webLlmModelKey,
        webLlmError,
        fallbackNotice,
        setPreference,
        saveUserApiKey,
        clearUserApiKey,
        getCustomApiHeaders,
        setWebLlmModelKey,
        checkWebGpu: runWebGpuCheck,
        enableWebLlm,
        disableWebLlm,
        reportFallbackToOffline,
        clearFallbackNotice,
      }}
    >
      {children}
    </AiModeContext.Provider>
  );
}

export function useAiMode() {
  const ctx = useContext(AiModeContext);
  if (!ctx) throw new Error("useAiMode must be used inside AiModeProvider");
  return ctx;
}
