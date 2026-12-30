export type ConsoleLogLevel = "log" | "info" | "warn" | "error" | "system";

export interface WebConsoleEntry {
  id: string;
  level: ConsoleLogLevel;
  args: string[];
  timestamp: string;
  line?: number;
  col?: number;
}

export interface WebProjectFiles {
  html: string;
  css: string;
  js: string;
}

export interface WebSandboxTemplate {
  id: string;
  title: string;
  description: string;
  files: WebProjectFiles;
}

export const WEB_SANDBOX_STORAGE_KEY = "codelab:web-sandbox:v1";
export const WEB_SANDBOX_MESSAGE_SOURCE = "codelab-web-sandbox";

export const WEB_SANDBOX_TEMPLATES: WebSandboxTemplate[] = [
  {
    id: "web-counter-app",
    title: "HTML + CSS + JS · Ứng dụng Đếm & Tương tác DOM",
    description: "Kết hợp giao diện thẻ hiện đại, sự kiện click và ghi log trực tiếp ra bảng Console.",
    files: {
      html: `<main class="card">
  <span class="badge">CODELAB Web Sandbox</span>
  <h1>Bộ đếm tương tác</h1>
  <p class="subtitle">Sửa HTML, CSS hoặc JavaScript bên trái để xem Live Preview &amp; Console cập nhật tức thì!</p>

  <div class="counter-box">
    <span id="count">0</span>
  </div>

  <div class="actions">
    <button id="btn-dec" class="btn secondary">− Giảm</button>
    <button id="btn-reset" class="btn ghost">Đặt lại</button>
    <button id="btn-inc" class="btn primary">+ Tăng</button>
  </div>
</main>`,
      css: `* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 20px;
  font-family: system-ui, -apple-system, sans-serif;
  background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
  color: #f8fafc;
}

.card {
  width: 100%;
  max-width: 400px;
  padding: 28px;
  border-radius: 20px;
  background: rgba(30, 41, 59, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.2);
  box-shadow: 0 20px 45px rgba(2, 6, 23, 0.45);
  text-align: center;
}

.badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.2);
  color: #93c5fd;
  font-size: 12px;
  font-weight: 700;
}

h1 {
  margin: 14px 0 6px;
  font-size: 24px;
}

.subtitle {
  margin: 0 0 20px;
  color: #94a3b8;
  font-size: 13px;
  line-height: 1.5;
}

.counter-box {
  margin: 12px auto 22px;
  width: 112px;
  height: 112px;
  display: grid;
  place-items: center;
  border-radius: 24px;
  background: linear-gradient(135deg, #2563eb, #4f46e5);
  font-size: 46px;
  font-weight: 800;
  box-shadow: 0 12px 28px rgba(37, 99, 235, 0.4);
  transition: transform 0.15s ease;
}

.actions {
  display: flex;
  gap: 8px;
  justify-content: center;
}

.btn {
  border: 0;
  border-radius: 10px;
  padding: 10px 14px;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  transition: transform 0.12s ease, opacity 0.15s ease;
}

.btn:active {
  transform: scale(0.96);
}

.btn.primary {
  background: #38bdf8;
  color: #0f172a;
}

.btn.secondary {
  background: #334155;
  color: #f8fafc;
}

.btn.ghost {
  background: transparent;
  color: #cbd5e1;
  border: 1px solid #475569;
}`,
      js: `let count = 0;
const countEl = document.getElementById("count");

function render(action) {
  countEl.textContent = String(count);
  console.log(\`[\${action}] Giá trị mới:\`, { count, isEven: count % 2 === 0 });
}

document.getElementById("btn-inc").addEventListener("click", () => {
  count += 1;
  render("Tăng");
});

document.getElementById("btn-dec").addEventListener("click", () => {
  count -= 1;
  if (count < 0) console.warn("Giá trị đang là số âm:", count);
  render("Giảm");
});

document.getElementById("btn-reset").addEventListener("click", () => {
  count = 0;
  console.info("Đã đặt lại bộ đếm về 0.");
  render("Reset");
});

console.log("Ứng dụng Web Sandbox đã sẵn sàng!", { version: "1.0", features: ["HTML5", "CSS3", "ES6+"] });`,
    },
  },
  {
    id: "web-todo-dom",
    title: "Todo List tương tác (DOM & Event)",
    description: "Thêm, đánh dấu hoàn thành và xóa công việc ngay trên Live Preview.",
    files: {
      html: `<div class="app">
  <h2>Danh sách việc cần học</h2>
  <form id="todo-form" class="row">
    <input id="todo-input" type="text" placeholder="Ví dụ: Luyện CSS Grid..." required />
    <button type="submit">Thêm</button>
  </form>
  <ul id="todo-list"></ul>
</div>`,
      css: `* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 24px;
  font-family: system-ui, sans-serif;
  background: #f8fafc;
  color: #0f172a;
}
.app {
  max-width: 440px;
  margin: 0 auto;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.06);
}
h2 { margin: 0 0 14px; font-size: 18px; }
.row { display: flex; gap: 8px; margin-bottom: 14px; }
input {
  flex: 1;
  padding: 9px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 14px;
}
button {
  background: #2563eb;
  color: #fff;
  border: 0;
  border-radius: 10px;
  padding: 9px 16px;
  font-weight: 700;
  cursor: pointer;
}
ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f1f5f9;
  font-size: 14px;
}
li.done span { text-decoration: line-through; color: #64748b; }
li span { cursor: pointer; flex: 1; }
li .del {
  background: #ef4444;
  padding: 4px 8px;
  font-size: 12px;
  border-radius: 6px;
}`,
      js: `const tasks = [
  { id: 1, title: "Ôn lại CSS Flexbox", done: true },
  { id: 2, title: "Thực hành DOM & Event", done: false },
];

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");

function renderTasks() {
  list.innerHTML = "";
  tasks.forEach((task) => {
    const li = document.createElement("li");
    if (task.done) li.classList.add("done");

    const span = document.createElement("span");
    span.textContent = (task.done ? "✅ " : "⬜ ") + task.title;
    span.onclick = () => {
      task.done = !task.done;
      console.log("Cập nhật trạng thái:", task);
      renderTasks();
    };

    const del = document.createElement("button");
    del.className = "del";
    del.textContent = "Xóa";
    del.onclick = () => {
      const idx = tasks.findIndex((t) => t.id === task.id);
      if (idx >= 0) tasks.splice(idx, 1);
      console.warn("Đã xóa công việc:", task.title);
      renderTasks();
    };

    li.append(span, del);
    list.appendChild(li);
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  const item = { id: Date.now(), title, done: false };
  tasks.push(item);
  input.value = "";
  console.info("Thêm công việc mới:", item);
  renderTasks();
});

renderTasks();`,
    },
  },
  {
    id: "web-css-profile",
    title: "Thẻ Profile Flexbox & Gradient",
    description: "Mẫu CSS3 thuần đẹp mắt để thử nghiệm Flexbox, màu sắc và hiệu ứng hover.",
    files: {
      html: `<article class="profile">
  <div class="avatar">CL</div>
  <h2>Học viên CODELAB</h2>
  <p class="role">Frontend Developer · Đang học HTML/CSS/JS</p>
  <div class="tags">
    <span>HTML5</span>
    <span>CSS Grid</span>
    <span>JavaScript</span>
  </div>
  <button id="greet-btn">Gửi lời chào</button>
</article>`,
      css: `body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at top, #1d4ed8, #090e1a 70%);
  font-family: system-ui, sans-serif;
  color: #f8fafc;
}
.profile {
  width: 320px;
  padding: 28px 24px;
  border-radius: 22px;
  background: rgba(15, 23, 42, 0.82);
  border: 1px solid rgba(148, 163, 184, 0.25);
  text-align: center;
  box-shadow: 0 24px 50px rgba(0, 0, 0, 0.45);
}
.avatar {
  width: 68px;
  height: 68px;
  margin: 0 auto 14px;
  border-radius: 20px;
  background: linear-gradient(135deg, #38bdf8, #6366f1);
  display: grid;
  place-items: center;
  font-size: 24px;
  font-weight: 800;
}
h2 { margin: 0 0 6px; font-size: 20px; }
.role { margin: 0 0 16px; font-size: 13px; color: #94a3b8; }
.tags {
  display: flex;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}
.tags span {
  font-size: 11px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.16);
  color: #7dd3fc;
}
button {
  width: 100%;
  padding: 10px 14px;
  border: 0;
  border-radius: 12px;
  background: linear-gradient(90deg, #2563eb, #4f46e5);
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}
button:hover { filter: brightness(1.1); }`,
      js: `document.getElementById("greet-btn").addEventListener("click", () => {
  console.log("Xin chào từ CODELAB Web Sandbox! 👋");
  alert("Xin chào! Nút bấm JavaScript đang hoạt động hoàn hảo!");
});`,
    },
  },
  {
    id: "web-js-console",
    title: "JavaScript ES6+ · Console & Bắt lỗi",
    description: "Thử nghiệm map/filter/reduce, in Object/Array đẹp và xử lý cảnh báo/lỗi trên Console.",
    files: {
      html: `<section class="panel">
  <h2>Kết quả JavaScript ES6+</h2>
  <p>Mở bảng <strong>Console</strong> bên dưới hoặc xem danh sách học viên xuất sắc được render trực tiếp:</p>
  <div id="output"></div>
</section>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; background: #0f172a; color: #f8fafc; }
.panel { max-width: 460px; margin: 0 auto; background: #1e293b; padding: 20px; border-radius: 16px; }
h2 { margin: 0 0 8px; color: #38bdf8; }
p { color: #cbd5e1; font-size: 13px; }
.student {
  display: flex;
  justify-content: space-between;
  padding: 10px 12px;
  margin-top: 8px;
  border-radius: 10px;
  background: #0f172a;
}`,
      js: `const students = [
  { name: "Minh An", score: 92, track: "C++" },
  { name: "Gia Bảo", score: 68, track: "HTML/CSS" },
  { name: "Khánh Chi", score: 88, track: "JavaScript" },
  { name: "Đức Dũng", score: 96, track: "Full-stack" },
];

const topStudents = students.filter((s) => s.score >= 85);
const avg = topStudents.reduce((sum, s) => sum + s.score, 0) / topStudents.length;

console.info("Danh sách nhóm xuất sắc (>= 85):", topStudents);
console.log("Điểm trung bình nhóm xuất sắc:", Number(avg.toFixed(1)));
console.warn("Gợi ý: Thử sửa code để tạo lỗi runtime xem Console bắt lỗi chi tiết thế nào!");

const out = document.getElementById("output");
out.innerHTML = topStudents
  .map((s) => \`<div class="student"><strong>\${s.name} (\${s.track})</strong><span>\${s.score} điểm</span></div>\`)
  .join("");`,
    },
  },
];

export const DEFAULT_WEB_FILES: WebProjectFiles = WEB_SANDBOX_TEMPLATES[0].files;

function escapeClosingStyleTag(css: string): string {
  return css.replace(/<\/style/gi, "<\\/style");
}

function escapeClosingScriptTag(js: string): string {
  return js.replace(/<\/script/gi, "<\\/script");
}

/**
 * Generates the isolated console & error-capture bridge injected BEFORE user scripts inside iframe srcDoc.
 * Uses window.parent.postMessage strictly — zero eval() on parent window.
 */
function buildBridgeScript(runId: string, lineOffset: number): string {
  return `<script>
(function () {
  var RUN_ID = ${JSON.stringify(runId)};
  var SOURCE = ${JSON.stringify(WEB_SANDBOX_MESSAGE_SOURCE)};
  var LINE_OFFSET = ${lineOffset};
  var msgCount = 0;
  var MAX_MSGS = 250;

  function post(payload) {
    if (msgCount >= MAX_MSGS) {
      if (msgCount === MAX_MSGS) {
        msgCount++;
        try {
          window.parent.postMessage({
            source: SOURCE,
            runId: RUN_ID,
            kind: "console",
            level: "warn",
            args: ["Đã đạt giới hạn 250 dòng log cho mỗi lần chạy (tránh treo trình duyệt)."],
            timestamp: new Date().toLocaleTimeString("vi-VN")
          }, "*");
        } catch (e) {}
      }
      return;
    }
    msgCount++;
    try {
      window.parent.postMessage(Object.assign({
        source: SOURCE,
        runId: RUN_ID,
        timestamp: new Date().toLocaleTimeString("vi-VN")
      }, payload), "*");
    } catch (e) {}
  }

  function formatValue(val, depth) {
    depth = depth || 0;
    if (val === null) return "null";
    if (val === undefined) return "undefined";
    var t = typeof val;
    if (t === "string") return depth === 0 ? val : JSON.stringify(val);
    if (t === "number" || t === "boolean" || t === "bigint") return String(val);
    if (t === "symbol") return val.toString();
    if (t === "function") return "[Function" + (val.name ? ": " + val.name : "") + "]";
    if (val instanceof Error) {
      return (val.name || "Error") + ": " + (val.message || String(val));
    }
    if (typeof Element !== "undefined" && val instanceof Element) {
      var tag = val.tagName.toLowerCase();
      var idPart = val.id ? "#" + val.id : "";
      var clsPart = typeof val.className === "string" && val.className.trim()
        ? "." + val.className.trim().split(/\\s+/).join(".")
        : "";
      return "<" + tag + idPart + clsPart + ">";
    }
    try {
      var seen = new WeakSet();
      var text = JSON.stringify(val, function (key, value) {
        if (typeof value === "object" && value !== null) {
          if (seen.has(value)) return "[Circular]";
          seen.add(value);
        }
        if (typeof value === "function") return "[Function" + (value.name ? ": " + value.name : "") + "]";
        if (typeof value === "undefined") return "[undefined]";
        if (typeof value === "bigint") return value.toString() + "n";
        return value;
      }, 2);
      if (typeof text === "string") {
        return text.length > 4000 ? text.slice(0, 4000) + "\\n... (đã rút gọn)" : text;
      }
      return String(val);
    } catch (e) {
      return String(val);
    }
  }

  ["log", "info", "warn", "error"].forEach(function (level) {
    var orig = console[level];
    console[level] = function () {
      var formatted = [];
      for (var i = 0; i < arguments.length; i++) {
        formatted.push(formatValue(arguments[i], 0));
      }
      post({ kind: "console", level: level, args: formatted });
      if (orig && orig.apply) {
        try { orig.apply(console, arguments); } catch (e) {}
      }
    };
  });

  var origClear = console.clear;
  console.clear = function () {
    post({ kind: "clear" });
    if (origClear && origClear.apply) {
      try { origClear.apply(console, arguments); } catch (e) {}
    }
  };

  window.addEventListener("error", function (event) {
    event.preventDefault();
    var rawLine = typeof event.lineno === "number" && event.lineno > 0 ? event.lineno : undefined;
    var adjustedLine = rawLine && rawLine >= LINE_OFFSET ? rawLine - LINE_OFFSET + 1 : rawLine;
    var col = typeof event.colno === "number" && event.colno > 0 ? event.colno : undefined;
    var msg = (event.error && event.error.name && event.error.message)
      ? event.error.name + ": " + event.error.message
      : (event.message || "Lỗi thực thi JavaScript");
    post({
      kind: "console",
      level: "error",
      args: [msg],
      line: adjustedLine,
      col: col
    });
  });

  window.addEventListener("unhandledrejection", function (event) {
    event.preventDefault();
    var reason = event.reason;
    var msg = reason instanceof Error
      ? "Unhandled Promise Rejection — " + reason.name + ": " + reason.message
      : "Unhandled Promise Rejection: " + formatValue(reason, 0);
    post({
      kind: "console",
      level: "error",
      args: [msg]
    });
  });

  window.addEventListener("load", function () {
    post({ kind: "ready" });
  });
})();
</script>`;
}

/**
 * Builds a complete, safe HTML5 srcDoc combining index.html + style.css + script.js
 * with an embedded postMessage Console & Error Bridge.
 */
export function buildCombinedWebSrcDoc(params: {
  html: string;
  css: string;
  js: string;
  runId: string;
}): string {
  const safeCss = escapeClosingStyleTag(params.css || "");
  const safeJs = escapeClosingScriptTag(params.js || "");
  const bodyHtml = params.html || "";
  const hasJs = safeJs.trim().length > 0;

  // First assemble prefix with placeholder offset to compute exact line number of user <script>
  const placeholderBridge = buildBridgeScript(params.runId, 1);
  const computePrefix = (bridge: string) =>
    `<!DOCTYPE html>\n<html lang="vi">\n<head>\n<meta charset="utf-8" />\n<meta name="viewport" content="width=device-width, initial-scale=1" />\n<style>\n${safeCss}\n</style>\n${bridge}\n</head>\n<body>\n${bodyHtml}\n${hasJs ? "<script>\n" : ""}`;

  const draftPrefix = computePrefix(placeholderBridge);
  const lineOffset = draftPrefix.split("\n").length;
  const finalBridge = buildBridgeScript(params.runId, lineOffset);
  const finalPrefix = computePrefix(finalBridge);

  if (!hasJs) {
    return `${finalPrefix}</body>\n</html>`;
  }
  return `${finalPrefix}${safeJs}\n</script>\n</body>\n</html>`;
}

/**
 * Builds a clean standalone HTML file (without internal bridge) for downloading to disk.
 */
export function buildExportableHtmlFile(files: WebProjectFiles): string {
  const safeCss = escapeClosingStyleTag(files.css || "");
  const safeJs = escapeClosingScriptTag(files.js || "");
  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CODELAB Web Project</title>
  <style>
${safeCss}
  </style>
</head>
<body>
${files.html || ""}
  <script>
${safeJs}
  </script>
</body>
</html>
`;
}

/**
 * Builds a unified safe srcDoc for single-language Web lessons (HTML5, CSS3, or JavaScript).
 * Supports both Live Preview (including DOM manipulation in JS!) AND full Console/Error capture.
 */
export function buildLessonWebSrcDoc(params: {
  code: string;
  language: "html" | "css" | "javascript";
  runId: string;
}): string {
  if (params.language === "html") {
    return buildCombinedWebSrcDoc({
      html: params.code,
      css: `body { margin: 0; padding: 14px; font-family: system-ui, -apple-system, sans-serif; color: #0f172a; }`,
      js: "",
      runId: params.runId,
    });
  }

  if (params.language === "css") {
    return buildCombinedWebSrcDoc({
      html: `<div class="course-card">
  <span class="badge">CODELAB CSS Live</span>
  <h3>Thẻ khóa học tương tác</h3>
  <p>Chỉnh sửa CSS bên trái để quan sát Box Model, Flexbox, Grid và màu sắc thay đổi trực tiếp!</p>
</div>`,
      css: params.code,
      js: "",
      runId: params.runId,
    });
  }

  // JavaScript lesson: provide a clean root container so DOM code works visually AND console output streams live
  return buildCombinedWebSrcDoc({
    html: `<div id="app"></div>`,
    css: `body { margin: 0; padding: 14px; font-family: system-ui, -apple-system, sans-serif; color: #0f172a; background: #ffffff; }`,
    js: params.code,
    runId: params.runId,
  });
}

export function readStoredWebFiles(): WebProjectFiles {
  if (typeof window === "undefined") return DEFAULT_WEB_FILES;
  try {
    const raw = window.localStorage.getItem(WEB_SANDBOX_STORAGE_KEY);
    if (!raw) return DEFAULT_WEB_FILES;
    const parsed = JSON.parse(raw) as Partial<WebProjectFiles>;
    if (
      typeof parsed.html === "string" &&
      typeof parsed.css === "string" &&
      typeof parsed.js === "string"
    ) {
      return {
        html: parsed.html,
        css: parsed.css,
        js: parsed.js,
      };
    }
  } catch {
    // ignore corrupted localStorage
  }
  return DEFAULT_WEB_FILES;
}

export function writeStoredWebFiles(files: WebProjectFiles): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(WEB_SANDBOX_STORAGE_KEY, JSON.stringify(files));
    return true;
  } catch {
    return false;
  }
}
