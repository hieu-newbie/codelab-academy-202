"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { OnMount } from "@monaco-editor/react";
import {
  AlertTriangle,
  Bot,
  Check,
  Code2,
  Copy,
  Eye,
  FileCode2,
  GripVertical,
  Info,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  Terminal,
  Trash2,
  XCircle,
  Zap,
} from "lucide-react";
import { useTheme, useToast } from "@/components/providers";
import { AiModeBadgePill } from "@/components/ai/AiModeSettingsPanel";
import { Badge, Button } from "@/components/ui/primitives";
import {
  buildCombinedWebSrcDoc,
  DEFAULT_WEB_FILES,
  WEB_SANDBOX_MESSAGE_SOURCE,
  type WebConsoleEntry,
  type WebProjectFiles,
} from "@/lib/web-sandbox";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-slate-950 text-slate-400 text-xs gap-2">
      <Loader2 className="h-4 w-4 animate-spin" /> Đang tải Monaco Editor...
    </div>
  ),
});

type WebTabKey = "html" | "css" | "js";

const WEB_TABS: Array<{
  key: WebTabKey;
  fileName: string;
  monacoLang: string;
  dotColor: string;
}> = [
  { key: "html", fileName: "index.html", monacoLang: "html", dotColor: "bg-orange-500" },
  { key: "css", fileName: "style.css", monacoLang: "css", dotColor: "bg-cyan-500" },
  { key: "js", fileName: "script.js", monacoLang: "javascript", dotColor: "bg-amber-400" },
];

interface WebSandboxPlaygroundProps {
  files: WebProjectFiles;
  defaultFiles?: WebProjectFiles;
  onChange: (nextFiles: WebProjectFiles) => void;
  onOpenAiTutor?: () => void;
  onConsoleErrorsChange?: (errorSummary: string | null) => void;
  runTrigger?: number;
}

export function WebSandboxPlayground({
  files,
  defaultFiles = DEFAULT_WEB_FILES,
  onChange,
  onOpenAiTutor,
  onConsoleErrorsChange,
  runTrigger = 0,
}: WebSandboxPlaygroundProps) {
  const { theme } = useTheme();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<WebTabKey>("html");
  const [fontSize, setFontSize] = useState(14);
  const [autoRun, setAutoRun] = useState(true);
  const [rightView, setRightView] = useState<"split" | "preview" | "console">("split");
  const [mobilePane, setMobilePane] = useState<"editor" | "output">("editor");
  const [copied, setCopied] = useState(false);

  const [runCounter, setRunCounter] = useState(1);
  const [srcDoc, setSrcDoc] = useState("");
  const [consoleLogs, setConsoleLogs] = useState<WebConsoleEntry[]>([]);

  // Resizable horizontal split on Desktop (left Monaco Editor | right Preview + Console)
  const [leftRatio, setLeftRatio] = useState(50);
  const splitRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const activeRunIdRef = useRef<string>("init");
  const filesRef = useRef<WebProjectFiles>(files);
  const logSeqRef = useRef(0);
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const onConsoleErrorsChangeRef = useRef(onConsoleErrorsChange);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    onConsoleErrorsChangeRef.current = onConsoleErrorsChange;
  }, [onConsoleErrorsChange]);

  const executePreview = useCallback((targetFiles: WebProjectFiles) => {
    const nextRunId = `web-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    activeRunIdRef.current = nextRunId;
    setConsoleLogs([]);
    setSrcDoc(
      buildCombinedWebSrcDoc({
        html: targetFiles.html,
        css: targetFiles.css,
        js: targetFiles.js,
        runId: nextRunId,
      })
    );
    setRunCounter((c) => c + 1);
  }, []);

  // Force immediate run when parent explicitly increments runTrigger (e.g., template switch)
  const prevRunTriggerRef = useRef(runTrigger);
  useEffect(() => {
    if (runTrigger !== prevRunTriggerRef.current) {
      prevRunTriggerRef.current = runTrigger;
      const frame = requestAnimationFrame(() => executePreview(filesRef.current));
      return () => cancelAnimationFrame(frame);
    }
  }, [runTrigger, executePreview]);

  // Initial mount run + debounced Auto-run (500ms) when autoRun is enabled
  const hasInitialRunRef = useRef(false);
  useEffect(() => {
    if (!hasInitialRunRef.current) {
      hasInitialRunRef.current = true;
      const frame = requestAnimationFrame(() => executePreview(files));
      return () => cancelAnimationFrame(frame);
    }
    if (!autoRun) return;
    const timer = setTimeout(() => {
      executePreview(files);
    }, 500);
    return () => clearTimeout(timer);
  }, [files, autoRun, executePreview]);

  // Listen to isolated iframe postMessage Console & Error events
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== WEB_SANDBOX_MESSAGE_SOURCE) return;
      if (data.runId !== activeRunIdRef.current) return;

      if (data.kind === "clear") {
        setConsoleLogs([]);
        return;
      }

      if (data.kind === "console") {
        logSeqRef.current += 1;
        const entry: WebConsoleEntry = {
          id: `log-${logSeqRef.current}`,
          level: data.level || "log",
          args: Array.isArray(data.args) ? data.args.map(String) : [String(data.args ?? "")],
          timestamp: typeof data.timestamp === "string" ? data.timestamp : "",
          line: typeof data.line === "number" ? data.line : undefined,
          col: typeof data.col === "number" ? data.col : undefined,
        };
        setConsoleLogs((prev) => [...prev.slice(-249), entry]);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  // Report latest console errors back to parent (e.g. for "Hỏi AI" context)
  useEffect(() => {
    if (!onConsoleErrorsChangeRef.current) return;
    const errs = consoleLogs.filter((l) => l.level === "error");
    if (errs.length === 0) {
      onConsoleErrorsChangeRef.current(null);
      return;
    }
    const summary = errs
      .map((e) => `${e.line ? `[Dòng ${e.line}] ` : ""}${e.args.join(" ")}`)
      .join("\n");
    onConsoleErrorsChangeRef.current(summary);
  }, [consoleLogs]);

  // Auto-scroll console smoothly
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [consoleLogs]);

  // Desktop split-pane drag handler
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current || !splitRef.current) return;
      const rect = splitRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftRatio(Math.max(28, Math.min(72, pct)));
    };
    const onUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = "";
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const handleManualRun = useCallback(() => {
    executePreview(filesRef.current);
  }, [executePreview]);

  const handleEditorMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      handleManualRun();
    });
  };

  const handleCopyCurrent = async () => {
    try {
      await navigator.clipboard.writeText(files[activeTab]);
      setCopied(true);
      toast({
        title: `Đã sao chép ${WEB_TABS.find((t) => t.key === activeTab)?.fileName}`,
        variant: "info",
      });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast({ title: "Không thể sao chép vào clipboard", variant: "error" });
    }
  };

  const handleReset = () => {
    onChange(defaultFiles);
    executePreview(defaultFiles);
    toast({ title: "Đã khôi phục code mẫu HTML/CSS/JS", variant: "info" });
  };

  const activeTabMeta = WEB_TABS.find((t) => t.key === activeTab) ?? WEB_TABS[0];
  const errorCount = consoleLogs.filter((l) => l.level === "error").length;
  const warnCount = consoleLogs.filter((l) => l.level === "warn").length;

  return (
    <div
      className="flex h-full min-h-0 flex-col overflow-hidden bg-white dark:bg-[#0d1424]"
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          handleManualRun();
        }
      }}
    >
      {/* Mobile Pane Switcher (< lg) */}
      <div className="lg:hidden grid grid-cols-2 gap-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane("editor")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors cursor-pointer ${
            mobilePane === "editor"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" /> Code (HTML/CSS/JS)
        </button>
        <button
          type="button"
          onClick={() => {
            setMobilePane("output");
            if (!autoRun) handleManualRun();
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors cursor-pointer ${
            mobilePane === "output"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <Eye className="h-3.5 w-3.5" /> Preview &amp; Console
          {errorCount > 0 && (
            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] text-white">
              {errorCount}
            </span>
          )}
        </button>
      </div>

      {/* Main Horizontal Split Workspace */}
      <div
        ref={splitRef}
        style={{ "--web-split": `${leftRatio}%` } as React.CSSProperties}
        className="flex flex-1 min-h-0 flex-col lg:grid lg:grid-cols-[var(--web-split)_10px_1fr] overflow-hidden"
      >
        {/* LEFT PANE: 3-Tab Monaco Editor (index.html, style.css, script.js) */}
        <div
          className={`${
            mobilePane === "editor" ? "flex flex-1 min-h-0" : "hidden"
          } lg:flex lg:h-full lg:min-h-0 flex-col overflow-hidden`}
        >
          {/* File Tabs & Editor Actions */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#11192e] px-2 sm:px-3 py-1.5 shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {WEB_TABS.map((t) => {
                const isActive = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveTab(t.key)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs border border-slate-200 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${t.dotColor}`} />
                    {t.fileName}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <select
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="hidden sm:block shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
                aria-label="Cỡ chữ trình soạn thảo"
              >
                <option value={13}>13px</option>
                <option value={14}>14px</option>
                <option value={16}>16px</option>
              </select>
              <Button size="sm" variant="ghost" onClick={handleReset} title="Khôi phục code mẫu HTML/CSS/JS">
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Mẫu gốc</span>
              </Button>
              <Button size="sm" variant="ghost" onClick={handleCopyCurrent} title="Sao chép tệp đang mở">
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
              {onOpenAiTutor && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onOpenAiTutor}
                  title="Hỏi Gia sư AI (tự gửi kèm HTML/CSS/JS và lỗi Console)"
                >
                  <Bot className="h-3.5 w-3.5 text-blue-500" />
                  <span className="hidden sm:inline">Hỏi AI</span>
                  <span className="hidden xl:inline-flex">
                    <AiModeBadgePill />
                  </span>
                </Button>
              )}
            </div>
          </div>

          {/* Monaco Editor */}
          <div className="relative flex-1 min-h-[220px] overflow-hidden">
            <MonacoEditor
              height="100%"
              path={activeTabMeta.fileName}
              language={activeTabMeta.monacoLang}
              theme={theme === "dark" ? "vs-dark" : "light"}
              value={files[activeTab]}
              onMount={handleEditorMount}
              onChange={(val) => {
                onChange({
                  ...files,
                  [activeTab]: val ?? "",
                });
              }}
              options={{
                fontSize,
                fontFamily: "var(--font-jetbrains), 'JetBrains Mono', monospace",
                minimap: { enabled: false },
                lineNumbers: "on",
                automaticLayout: true,
                tabSize: 2,
                insertSpaces: true,
                autoIndent: "full",
                autoClosingBrackets: "always",
                autoClosingQuotes: "always",
                quickSuggestions: true,
                scrollBeyondLastLine: false,
                padding: { top: 12, bottom: 12 },
                wordWrap: "on",
              }}
            />
          </div>
        </div>

        {/* Resizable Horizontal Splitter (Desktop) */}
        <div
          onPointerDown={() => {
            draggingRef.current = true;
            document.body.style.cursor = "col-resize";
          }}
          className="hidden lg:flex w-2.5 shrink-0 cursor-col-resize items-center justify-center border-x border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 hover:bg-blue-500/25 transition-colors"
          title="Kéo trái/phải để thay đổi tỷ lệ Editor & Live Preview"
        >
          <GripVertical className="h-4 w-4 text-slate-400" />
        </div>

        {/* RIGHT PANE: Live Preview iframe + Real-Time Console */}
        <div
          className={`${
            mobilePane === "output" ? "flex flex-1 min-h-0" : "hidden"
          } lg:flex lg:h-full lg:min-h-0 flex-col overflow-hidden bg-slate-50 dark:bg-[#090f1d]`}
        >
          {/* Preview & Console Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] px-2.5 sm:px-3 py-1.5 shrink-0">
            <div className="flex items-center gap-1">
              {[
                { id: "split", label: "Chia đôi", icon: FileCode2 },
                { id: "preview", label: "Preview", icon: Eye },
                { id: "console", label: "Console", icon: Terminal },
              ].map((v) => {
                const Icon = v.icon;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setRightView(v.id as typeof rightView)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      rightView === v.id
                        ? "bg-blue-600/15 text-blue-600 dark:text-blue-400"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{v.label}</span>
                    {v.id === "console" && consoleLogs.length > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono leading-none ${
                          errorCount > 0
                            ? "bg-rose-500/20 text-rose-500"
                            : warnCount > 0
                            ? "bg-amber-500/20 text-amber-500"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {consoleLogs.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <label
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none"
                title="Tự động cập nhật Live Preview sau 500ms khi ngừng gõ"
              >
                <input
                  type="checkbox"
                  checked={autoRun}
                  onChange={(e) => setAutoRun(e.target.checked)}
                  className="accent-blue-600 h-3.5 w-3.5 cursor-pointer"
                />
                <Zap className={`h-3 w-3 ${autoRun ? "text-amber-500" : "text-slate-400"}`} />
                <span className="hidden sm:inline">Auto-run</span>
              </label>

              <Button
                size="sm"
                variant="success"
                onClick={handleManualRun}
                title="Chạy code HTML/CSS/JS ngay (Ctrl + Enter)"
              >
                <Play className="h-3.5 w-3.5 fill-current" /> Chạy code
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={handleManualRun}
                title="Làm mới Live Preview (Reload)"
                aria-label="Làm mới Live Preview"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={() => setConsoleLogs([])}
                title="Xóa toàn bộ log Console"
                aria-label="Xóa Console"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Preview + Console Stacked Panels */}
          <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
            {/* Live Preview Iframe (kept mounted even in Console-only view so JS still executes) */}
            <div
              className={
                rightView === "console"
                  ? "hidden"
                  : `${rightView === "split" ? "flex-[3]" : "flex-1"} min-h-0 p-2 sm:p-2.5 flex flex-col`
              }
            >
              <iframe
                key={runCounter}
                title="CODELAB Web Live Preview"
                sandbox="allow-scripts allow-modals"
                srcDoc={srcDoc}
                className="h-full w-full flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white shadow-xs"
              />
            </div>

            {/* Real-Time Color-Coded Console Panel */}
            {rightView !== "preview" && (
              <div
                className={`${
                  rightView === "split"
                    ? "flex-[2] border-t border-slate-200 dark:border-slate-800"
                    : "flex-1"
                } min-h-[130px] flex flex-col bg-[#0b1120] text-slate-100 overflow-hidden`}
              >
                <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5 text-[11px] shrink-0">
                  <div className="flex items-center gap-2 font-semibold text-slate-300">
                    <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Console</span>
                    {errorCount > 0 && (
                      <Badge className="border-rose-500/40 bg-rose-500/15 text-rose-300 text-[10px]">
                        {errorCount} lỗi
                      </Badge>
                    )}
                    {warnCount > 0 && (
                      <Badge className="border-amber-500/40 bg-amber-500/15 text-amber-300 text-[10px]">
                        {warnCount} cảnh báo
                      </Badge>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setConsoleLogs([])}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" /> Xóa Console
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 font-mono text-xs">
                  {consoleLogs.length === 0 ? (
                    <p className="font-sans text-[11px] text-slate-500 italic px-1 py-2">
                      Chưa có log nào. Dùng <code className="font-mono text-slate-400">console.log(...)</code>,{" "}
                      <code className="font-mono text-amber-400">console.warn(...)</code> hoặc{" "}
                      <code className="font-mono text-rose-400">console.error(...)</code> trong{" "}
                      <code className="font-mono text-slate-300">script.js</code> để xem kết quả theo thời gian thực!
                    </p>
                  ) : (
                    consoleLogs.map((entry) => {
                      const rowClass =
                        entry.level === "error"
                          ? "border-rose-500/35 bg-rose-500/12 text-rose-200"
                          : entry.level === "warn"
                          ? "border-amber-500/35 bg-amber-500/12 text-amber-200"
                          : entry.level === "info"
                          ? "border-sky-500/30 bg-sky-500/10 text-sky-200"
                          : "border-slate-800 bg-slate-900/70 text-slate-100";
                      return (
                        <div
                          key={entry.id}
                          className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 leading-relaxed ${rowClass}`}
                        >
                          <span className="mt-0.5 shrink-0">
                            {entry.level === "error" ? (
                              <XCircle className="h-3.5 w-3.5 text-rose-400" />
                            ) : entry.level === "warn" ? (
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                            ) : entry.level === "info" ? (
                              <Info className="h-3.5 w-3.5 text-sky-400" />
                            ) : (
                              <span className="text-slate-500 select-none">&gt;</span>
                            )}
                          </span>
                          <pre className="flex-1 whitespace-pre-wrap break-words font-mono text-xs m-0">
                            {entry.args.join(" ")}
                          </pre>
                          <div className="flex items-center gap-1.5 shrink-0 text-[10px] opacity-70">
                            {entry.line && (
                              <span className="rounded bg-rose-500/25 px-1.5 py-0.5 font-bold text-rose-200">
                                script.js:{entry.line}
                                {entry.col ? `:${entry.col}` : ""}
                              </span>
                            )}
                            {entry.timestamp && <span className="hidden sm:inline">{entry.timestamp}</span>}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={consoleEndRef} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
