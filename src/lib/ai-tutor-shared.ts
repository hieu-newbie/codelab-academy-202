export type AiProviderMode = "gemini" | "offline" | "webllm";
export type AiModePreference = "auto" | "gemini" | "offline" | "webllm";

export const MAX_AI_MESSAGE_CHARS = 30_000;
export const MAX_AI_CODE_CHARS = 80_000;
export const MAX_AI_IMAGES_PER_MESSAGE = 3;

export interface AiImageAttachment {
  dataUrl: string;
  mimeType: string;
  name?: string;
}

export type AiFallbackErrorCode =
  | "no_key"
  | "quota_exceeded"
  | "invalid_key"
  | "network_error"
  | "webgpu_unsupported"
  | "webllm_error"
  | "upstream_error";

export interface TutorContext {
  courseTitle?: string | null;
  courseLanguage?: string | null;
  lessonTitle?: string | null;
  lessonOrder?: number | null;
  exerciseTitle?: string | null;
  exerciseDifficulty?: string | null;
  problemStatement?: string | null;
  problemConstraints?: string | null;
  sampleInput?: string | null;
  sampleOutput?: string | null;
  problemHints?: string[] | null;
  codeContext?: string | null;
  images?: AiImageAttachment[] | null;
  stdin?: string | null;
  stdout?: string | null;
  expectedOutput?: string | null;
  executionStatus?: string | null;
  compileOutput?: string | null;
  stderr?: string | null;
  failedTestSummary?: string | null;
  mode?: "explain" | "debug" | "hint" | "generate_practice" | "general";
}

export interface TutorHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TutorReplyResult {
  configured: boolean;
  providerMode: AiProviderMode;
  provider: string;
  reply: string;
  interactionId?: string | null;
  fallbackUsed?: boolean;
  fallbackReason?: string | null;
  fallbackErrorCode?: AiFallbackErrorCode | null;
  setupGuide?: string[];
}

export function getAiModeDisplayLabel(mode: AiProviderMode): string {
  switch (mode) {
    case "gemini":
      return "Gemini";
    case "webllm":
      return "Trong trình duyệt";
    default:
      return "Offline";
  }
}

export function getAiTutorSetupGuide(): string[] {
  return [
    "Truy cập Google AI Studio (https://aistudio.google.com/apikey) và bấm 'Create API key' để lấy khóa Gemini miễn phí.",
    "Mở tệp .env.local tại thư mục gốc dự án CODELAB và thêm dòng: GEMINI_API_KEY=<khóa_API_của_bạn>",
    "Khởi động lại máy chủ Next.js (npm run dev hoặc npm run start). Khóa API chỉ được gọi ở phía server, tuyệt đối không lộ ra trình duyệt.",
  ];
}

export function numberCodeLines(code: string): string {
  return code
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line, idx) => `${String(idx + 1).padStart(2, " ")} | ${line}`)
    .join("\n");
}

export function buildTutorSystemInstruction(ctx: TutorContext): string {
  const lines = [
    "Bạn là Gia sư Lập trình AI (AI Coding Tutor) chính thức của nền tảng học lập trình CODELAB — am hiểu sâu rộng Khoa học Máy tính, C++, STL, Thuật toán & Cấu trúc dữ liệu, Python, JavaScript/TypeScript, HTML/CSS, React/Next.js, SQL/Database, Git, Mạng máy tính và Hệ điều hành.",
    "Ngôn ngữ trả lời bắt buộc: Tiếng Việt rõ ràng, chính xác, sâu sắc nhưng dễ hiểu, có cấu trúc Markdown đẹp (tiêu đề, danh sách, khối code kèm ngôn ngữ).",
    "",
    "NGUYÊN TẮC SƯ PHẠM & CHẤT LƯỢNG TRẢ LỜI:",
    "1. Đi thẳng vào trọng tâm câu hỏi của học viên: giải thích từ trực giác → bản chất → ví dụ chạy được → phân tích độ phức tạp (Time/Space Big-O) và lỗi thường gặp.",
    "2. Khi học viên gửi HÌNH ẢNH (ảnh chụp đề bài, ảnh màn hình code, ảnh lỗi biên dịch, sơ đồ thuật toán): hãy đọc thật kỹ mọi chi tiết trong ảnh, trích lại ngắn gọn phần code/lỗi/đề bài bạn thấy được để học viên kiểm chứng, sau đó giải thích nguyên nhân gốc rễ và hướng dẫn giải quyết rõ ràng từng bước.",
    "3. KHÔNG ĐƯA LỜI GIẢI HOÀN CHỈNH NGAY KHI LÀM BÀI TẬP CHẤM ĐIỂM: Nếu học viên đang ở trong một bài tập cụ thể (mode debug/hint), chỉ ra chính xác dòng lỗi/nguyên nhân sai (tràn số, sai biên, sai I/O, TLE) và gợi ý từng bước để học viên tự sửa, không vội đổ nguyên đáp án hoàn chỉnh.",
    "4. Khi học viên hỏi kiến thức tổng quát, so sánh công nghệ, hoặc thuật toán kinh điển: trả lời toàn diện, chính xác, kèm ví dụ minh họa gọn đẹp.",
    "5. CÁ NHÂN HÓA THEO NGỮ CẢNH HIỆN TẠI:",
  ];

  if (ctx.courseTitle) {
    lines.push(`- Khóa học hiện tại: ${ctx.courseTitle} (${ctx.courseLanguage ?? ""}).`);
  }
  if (ctx.lessonTitle) {
    lines.push(
      `- Bài học hiện tại: ${ctx.lessonTitle}${ctx.lessonOrder ? ` (Chương/bài thứ ${ctx.lessonOrder})` : ""}.`
    );
    lines.push(
      "- QUAN TRỌNG: Chỉ sử dụng kiến thức từ bài học hiện tại trở về trước. Không sử dụng khái niệm nâng cao mà học viên chưa học."
    );
  }
  if (ctx.exerciseTitle) {
    lines.push(
      `- Bài tập đang làm: ${ctx.exerciseTitle}${ctx.exerciseDifficulty ? ` (Độ khó: ${ctx.exerciseDifficulty})` : ""}.`
    );
  }
  if (ctx.mode) {
    const modeNote: Record<NonNullable<TutorContext["mode"]>, string> = {
      explain: "Chế độ hiện tại: Giải thích kiến thức / giải thích từng dòng code thật dễ hiểu.",
      debug: "Chế độ hiện tại: Phân tích nguyên nhân lỗi (kèm số dòng) và gợi ý hướng sửa từng bước, không đưa đáp án hoàn chỉnh.",
      hint: "Chế độ hiện tại: Gợi ý tư duy giải bài từng bước, tuyệt đối không đưa toàn bộ lời giải ngay.",
      generate_practice: "Chế độ hiện tại: Tạo thêm bài tập thực hành hoặc câu hỏi kiểm tra nhanh.",
      general: "Chế độ hiện tại: Gia sư lập trình toàn diện, gợi ý từng bước.",
    };
    lines.push(`- ${modeNote[ctx.mode]}`);
  }

  return lines.join("\n");
}

export function buildTutorUserPrompt(message: string, ctx: TutorContext): string {
  const parts: string[] = [message.trim()];

  if (ctx.exerciseTitle || ctx.problemStatement || ctx.problemConstraints) {
    const problemLines: string[] = ["--- NGỮ CẢNH ĐỀ BÀI ---"];
    if (ctx.exerciseTitle) problemLines.push(`Tên bài: ${ctx.exerciseTitle}`);
    if (ctx.problemStatement) problemLines.push(`Mô tả: ${ctx.problemStatement}`);
    if (ctx.problemConstraints) problemLines.push(`Giới hạn: ${ctx.problemConstraints}`);
    if (ctx.sampleInput) problemLines.push(`Input mẫu: ${ctx.sampleInput}`);
    if (ctx.sampleOutput) problemLines.push(`Output mẫu: ${ctx.sampleOutput}`);
    parts.push(problemLines.join("\n"));
  }

  if (ctx.codeContext?.trim()) {
    parts.push(
      `--- CODE HIỆN TẠI CỦA HỌC VIÊN (có số dòng) ---\n\`\`\`${ctx.courseLanguage || "cpp"}\n${numberCodeLines(
        ctx.codeContext.trim()
      )}\n\`\`\``
    );
  }

  const runtimeLines: string[] = [];
  if (ctx.stdin?.trim()) runtimeLines.push(`Input (stdin):\n${ctx.stdin.trim()}`);
  if (ctx.stdout?.trim()) runtimeLines.push(`Output thực tế (stdout):\n${ctx.stdout.trim()}`);
  if (ctx.expectedOutput?.trim()) runtimeLines.push(`Output mong đợi (test công khai):\n${ctx.expectedOutput.trim()}`);
  if (ctx.executionStatus && ctx.executionStatus !== "Idle") {
    runtimeLines.push(`Trạng thái chạy/chấm: ${ctx.executionStatus}`);
  }
  if (ctx.compileOutput?.trim()) {
    runtimeLines.push(`Lỗi biên dịch:\n${ctx.compileOutput.trim()}`);
  }
  if (ctx.stderr?.trim()) {
    runtimeLines.push(`Lỗi thực thi (stderr):\n${ctx.stderr.trim()}`);
  }
  if (ctx.failedTestSummary?.trim()) {
    runtimeLines.push(`Chi tiết test sai:\n${ctx.failedTestSummary.trim()}`);
  }

  if (runtimeLines.length > 0) {
    parts.push(`--- KẾT QUẢ CHẠY & LỖI GẦN NHẤT ---\n${runtimeLines.join("\n\n")}`);
  }

  return parts.join("\n\n");
}
