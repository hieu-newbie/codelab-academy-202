"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Flame,
  LayoutDashboard,
  Menu,
  Moon,
  Sun,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import { useLocalProgress, useTheme } from "@/components/providers";
import { PwaInstallButton } from "@/components/pwa/PwaInstallProvider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/courses", label: "Khóa học", icon: BookOpen },
  { href: "/challenges", label: "Luyện tập Code", icon: Terminal },
  { href: "/playground", label: "Tự code (Sandbox)", icon: Code2 },
  { href: "/quizzes", label: "Kiểm tra Quiz", icon: ClipboardCheck },
  { href: "/ai-tutor", label: "Gia sư AI", icon: Bot },
];

const MOBILE_BOTTOM_TABS = [
  { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/courses", label: "Khóa học", icon: BookOpen },
  { href: "/playground", label: "Tự code", icon: Code2 },
  { href: "/quizzes", label: "Quiz", icon: ClipboardCheck },
  { href: "/ai-tutor", label: "Gia sư AI", icon: Bot },
];

export function AppShell({
  children,
  fullBleed = false,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
}) {
  const pathname = usePathname();
  const { progress, hydrated } = useLocalProgress();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayXp = hydrated ? progress.xp : 0;
  const displayLevel = hydrated ? progress.level : 1;
  const displayStreak = hydrated ? progress.streak.current_streak : 0;

  return (
    <div
      className={cn(
        "min-h-[100dvh] flex flex-col bg-[#f8fafc] dark:bg-[#090e1a] text-slate-900 dark:text-slate-100",
        fullBleed && "h-[100dvh] overflow-hidden"
      )}
    >
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 h-14 sm:h-15 shrink-0 border-b border-slate-200/90 dark:border-slate-800/90 bg-white/90 dark:bg-[#0d1424]/90 backdrop-blur-md">
        <div className="flex h-full items-center justify-between px-2.5 sm:px-5 gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              aria-label="Mở menu điều hướng"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href="/courses" className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
              <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25">
                <Code2 className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
              </div>
              <div className="leading-tight min-w-0">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                  CODE<span className="text-blue-600 dark:text-blue-400">LAB</span>
                </span>
                <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Interactive Academy
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-orange-500/25 bg-orange-500/10 px-2.5 py-1 text-xs font-bold text-orange-600 dark:text-orange-400"
              title="Chuỗi ngày học liên tiếp (lưu cục bộ trên trình duyệt)"
            >
              <Flame className="h-3.5 w-3.5 fill-current" />
              {displayStreak} ngày
            </Link>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 sm:px-3 py-1 text-xs font-bold text-amber-600 dark:text-amber-400"
              title="Điểm kinh nghiệm tích lũy (lưu tự động trong localStorage)"
            >
              <Zap className="h-3.5 w-3.5 fill-current" />
              {displayXp.toLocaleString("vi-VN")} XP · Lv.{displayLevel}
            </Link>

            <PwaInstallButton compact />

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title={theme === "dark" ? "Chuyển sang Light Mode" : "Chuyển sang Dark Mode"}
              aria-label="Chuyển đổi giao diện Sáng / Tối"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden lg:flex flex-col shrink-0 border-r border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#0d1424] transition-all duration-200",
            collapsed ? "w-[72px]" : "w-60"
          )}
        >
          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all",
                    active
                      ? "bg-blue-600/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent"
                  )}
                >
                  <Icon className={cn("h-4 w-4 shrink-0", active && "text-blue-500")} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>

          {/* Quick Motivation Card & Collapse Button */}
          <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-2">
            {!collapsed && (
              <div className="rounded-xl bg-gradient-to-br from-blue-600/10 to-indigo-600/10 border border-blue-500/20 p-3">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400">
                  <Flame className="h-4 w-4 text-orange-500" />
                  Học mở — Lưu ngay tại trình duyệt
                </div>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  Tiến độ, code, XP, Streak và lịch sử Quiz được lưu cục bộ tự động, vào học ngay không cần đăng nhập!
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <>
                  <ChevronLeft className="h-4 w-4" /> Thu gọn thanh bên
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-white dark:bg-[#0d1424] border-r border-slate-200 dark:border-slate-800 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-base font-extrabold">
                  CODE<span className="text-blue-500">LAB</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Đóng menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mb-3 flex items-center justify-between rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-600 dark:text-amber-400">
                <span className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 fill-current" />
                  {displayXp.toLocaleString("vi-VN")} XP
                </span>
                <span>Lv.{displayLevel} · {displayStreak}d</span>
              </div>
              <nav className="space-y-1 flex-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold",
                        active
                          ? "bg-blue-600/10 text-blue-600 dark:text-blue-400"
                          : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <PwaInstallButton />
              </div>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main
          className={cn(
            "flex-1 min-w-0",
            fullBleed
              ? "flex flex-col min-h-0 overflow-hidden"
              : "p-3.5 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1440px] mx-auto w-full"
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (on standard scrollable pages) */}
      {!fullBleed && (
        <nav
          aria-label="Điều hướng nhanh trên điện thoại"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/90 dark:border-slate-800/90 bg-white/95 dark:bg-[#0d1424]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 h-15">
            {MOBILE_BOTTOM_TABS.map((tab) => {
              const Icon = tab.icon;
              const active =
                pathname === tab.href ||
                (tab.href !== "/dashboard" && pathname.startsWith(tab.href + "/"));
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors",
                    active
                      ? "text-blue-600 dark:text-blue-400"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                >
                  <Icon className={cn("h-5 w-5", active && "text-blue-600 dark:text-blue-400")} />
                  <span className="truncate max-w-full px-0.5">{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
