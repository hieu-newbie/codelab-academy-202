import { NextResponse } from "next/server";
import { getSystemConfigStatus } from "@/lib/db/supabase-client";

export async function GET() {
  const status = getSystemConfigStatus();
  return NextResponse.json({
    judge0_configured: status.judge0_configured,
    ai_tutor_configured: status.ai_tutor_configured,
    ai_default_mode: status.ai_default_mode,
    ai_offline_ready: status.ai_offline_ready,
    ai_provider: status.ai_provider,
  });
}
