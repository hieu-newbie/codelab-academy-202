import { CPP_LESSONS_PART1 } from "@/lib/seed/cpp-lessons-part1";
import { CPP_LESSONS_PART2 } from "@/lib/seed/cpp-lessons-part2";
import { WEB_LESSONS } from "@/lib/seed/web-lessons";
import { SEED_EXERCISES } from "@/lib/seed/exercises-seed";

function stripAccents(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_+#&<>:.\s^*/()-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Expands common Vietnamese CS/student abbreviations so short/casual messages
 * hit the right topic reliably (e.g. "snt" -> "so nguyen to", "qhd" -> "quy hoach dong").
 */
export function expandVietnameseQuery(norm: string): string {
  const replacements: Array<[RegExp, string]> = [
    [/\bsnt\b/g, "so nguyen to"],
    [/\bptb2\b/g, "phuong trinh bac 2"],
    [/\bqhd\b/g, "quy hoach dong"],
    [/\btknp\b/g, "tim kiem nhi phan"],
    [/\bctdl\b/g, "cau truc du lieu"],
    [/\bcsdl\b/g, "co so du lieu sql"],
    [/\bhdh\b/g, "he dieu hanh"],
    [/\bktmt\b/g, "kien truc may tinh"],
    [/\bdslk\b/g, "danh sach lien ket linked list"],
    [/\bmang 2d\b/g, "mang 2 chieu ma tran"],
    [/\bsx\b/g, "sap xep"],
    [/\bfib\b/g, "fibonacci"],
    [/\bsv\b/g, "sinh vien"],
    [/\bjs\b/g, "javascript"],
    [/\bts\b/g, "typescript"],
    [/\bpy\b/g, "python"],
  ];
  let out = norm;
  for (const [re, rep] of replacements) {
    out = out.replace(re, rep);
  }
  return out;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < BigInt(0) ? -a : a;
  let y = b < BigInt(0) ? -b : b;
  while (y !== BigInt(0)) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function checkPrimeAndFactors(n: number): { isPrime: boolean; factors: Array<[number, number]>; smallestDivisor: number } {
  if (n < 2) return { isPrime: false, factors: [], smallestDivisor: 1 };
  let rem = n;
  const factors: Array<[number, number]> = [];
  let smallest = n;
  for (let d = 2; d * d <= rem; d++) {
    if (rem % d === 0) {
      if (smallest === n) smallest = d;
      let cnt = 0;
      while (rem % d === 0) {
        rem = Math.floor(rem / d);
        cnt++;
      }
      factors.push([d, cnt]);
    }
  }
  if (rem > 1) {
    factors.push([rem, 1]);
  }
  return { isPrime: smallest === n, factors, smallestDivisor: smallest };
}

/**
 * Live computational solver for concrete math/CS/base-conversion/primality/GCD/TLE/ASCII queries.
 * Computes the EXACT real answer with step-by-step Vietnamese explanation + C++ snippet!
 */
export function trySolveLiveQuery(message: string): string | null {
  const raw = message.trim();
  const norm = expandVietnameseQuery(stripAccents(raw));

  // 1) Decimal -> Binary / Octal / Hex for a specific number: "đổi 42 sang nhị phân", "255 sang hệ 16"
  const decToBase = norm.match(
    /(?:doi|chuyen|bien)\s+(?:so\s+)?(\d{1,15})\s+(?:thanh|sang|ra|ve)\s+(?:so\s+|he\s+)?(nhi phan|he 2|co so 2|bat phan|he 8|co so 8|thap luc phan|hex|he 16|co so 16)/
  );
  if (decToBase) {
    const num = BigInt(decToBase[1]);
    const target = decToBase[2];
    const base = /16|hex|thap luc/.test(target) ? 16 : /8|bat/.test(target) ? 8 : 2;
    const baseName = base === 16 ? "thập lục phân (hệ 16)" : base === 8 ? "bát phân (hệ 8)" : "nhị phân (hệ 2)";
    const converted = num.toString(base).toUpperCase();

    const steps: string[] = [];
    let tmp = num;
    const digits = "0123456789ABCDEF";
    if (tmp === BigInt(0)) {
      steps.push("- `0` đổi sang mọi hệ cơ số vẫn là `0`.");
    } else {
      while (tmp > BigInt(0) && steps.length < 18) {
        const rem = Number(tmp % BigInt(base));
        const q = tmp / BigInt(base);
        steps.push(`- \`${tmp} / ${base} = ${q}\` dư **\`${digits[rem]}\`**`);
        tmp = q;
      }
      if (tmp > BigInt(0)) steps.push("- *(tiếp tục chia tương tự cho tới khi thương bằng 0)*");
    }

    return [
      `### Chuyển đổi trực tiếp: \`${num}\` (hệ 10) → ${baseName}`,
      "",
      `**Kết quả chính xác:** \`${num}\`₁₀ = **\`${converted}\`**${base === 2 ? "₂" : base === 8 ? "₈" : "₁₆"}`,
      "",
      "**Từng bước chia lấy dư (đọc số dư từ dưới lên trên):**",
      ...steps,
      "",
      "**Code C++ tổng quát:**",
      "```cpp",
      "#include <bits/stdc++.h>",
      "using namespace std;",
      "int main() {",
      `    long long n = ${num};`,
      `    const string D = "0123456789ABCDEF";`,
      `    string res = (n == 0 ? "0" : "");`,
      `    while (n > 0) { res.push_back(D[n % ${base}]); n /= ${base}; }`,
      `    reverse(res.begin(), res.end());`,
      `    cout << res << "\\n";`,
      "    return 0;",
      "}",
      "```",
    ].join("\n");
  }

  // 2) Binary / Hex -> Decimal: "101101 nhị phân bằng bao nhiêu", "0xFF bằng bao nhiêu"
  const hexMatch = raw.match(/\b0[xX]([0-9a-fA-F]{1,12})\b/);
  if (hexMatch && /(bang bao nhieu|he 10|thap phan|doi|chuyen|gia tri|la gi)/.test(norm)) {
    const hexStr = hexMatch[1].toUpperCase();
    const dec = BigInt(`0x${hexStr}`);
    return [
      `### Chuyển đổi trực tiếp: \`0x${hexStr}\` (hệ 16) → Hệ thập phân (hệ 10)`,
      "",
      `- **Hệ 10:** **\`${dec.toString(10)}\`**`,
      `- **Hệ 2 (nhị phân):** \`${dec.toString(2)}\``,
      `- **Cách tính:** Mỗi chữ số hex nhân với lũy thừa tương ứng của \`16\` từ phải sang trái (\`A=10, B=11, C=12, D=13, E=14, F=15\`).`,
    ].join("\n");
  }

  const binToDec = norm.match(/\b([01]{3,32})\b.*(?:nhi phan|he 2|thap phan|he 10|bang bao nhieu)/);
  if (binToDec && !/sinh xau|tim kiem|cay nhi phan/.test(norm)) {
    const binStr = binToDec[1];
    const dec = BigInt(`0b${binStr}`);
    const terms: string[] = [];
    for (let i = 0; i < binStr.length; i++) {
      if (binStr[i] === "1") {
        const p = binStr.length - 1 - i;
        terms.push(`2^${p}`);
      }
    }
    return [
      `### Chuyển đổi trực tiếp: \`${binStr}\`₂ → Hệ thập phân (hệ 10)`,
      "",
      `- **Kết quả chính xác:** \`${binStr}\`₂ = **\`${dec.toString(10)}\`**₁₀`,
      `- **Hệ 16 (Hex):** \`0x${dec.toString(16).toUpperCase()}\``,
      `- **Cách tính:** ${terms.length > 0 ? terms.join(" + ") : "0"} = **${dec.toString(10)}**`,
    ].join("\n");
  }

  // 3) Live GCD / LCM calculation for 2 concrete numbers: "UCLN của 48 và 18", "BCNN 12 va 15"
  const gcdQuery = norm.match(/(?:ucln|gcd|uoc chung lon nhat|bcnn|lcm|boi chung nho nhat)[^\d]{1,20}(\d{1,12})[^\d]{1,12}(\d{1,12})/);
  if (gcdQuery) {
    const a = BigInt(gcdQuery[1]);
    const b = BigInt(gcdQuery[2]);
    const g = gcdBig(a, b);
    const l = g === BigInt(0) ? BigInt(0) : (a / g) * b;

    // Show Euclidean steps
    const steps: string[] = [];
    let x = a, y = b;
    while (y !== BigInt(0) && steps.length < 10) {
      steps.push(`- \`gcd(${x}, ${y})\` → \`${x} % ${y} = ${x % y}\``);
      const t = x % y;
      x = y;
      y = t;
    }
    steps.push(`- Dừng khi số thứ 2 bằng \`0\` → **UCLN = \`${g}\`**`);

    return [
      `### Tính trực tiếp UCLN & BCNN của \`${a}\` và \`${b}\``,
      "",
      `- **UCLN (GCD):** **\`${g}\`**`,
      `- **BCNN (LCM):** \`(${a} / ${g}) × ${b}\` = **\`${l}\`**`,
      "",
      "**Diễn giải từng bước thuật toán Euclid:**",
      ...steps,
      "",
      "**Trong C++17:** Dùng trực tiếp `std::gcd(a, b)` và `std::lcm(a, b)` (có sẵn trong `<numeric>` / `<bits/stdc++.h>`).",
    ].join("\n");
  }

  // 4) Live Primality & Prime Factorization for a specific integer: "97 có phải số nguyên tố không", "phân tích 360 ra thừa số nguyên tố"
  const primeCheck =
    norm.match(/\b(\d{1,10})\s+(?:co phai|la)\s+(?:so\s+)?nguyen to/) ||
    norm.match(/(?:kiem tra|phan tich|thua so nguyen to|uoc cua)\s+(?:so\s+)?(\d{1,10})\b/);
  if (primeCheck && /(nguyen to|thua so|uoc cua)/.test(norm)) {
    const num = Number(primeCheck[1]);
    if (Number.isSafeInteger(num) && num >= 0 && num <= 1_000_000_000) {
      const { isPrime, factors, smallestDivisor } = checkPrimeAndFactors(num);
      const factorText =
        factors.length > 0
          ? factors.map(([p, e]) => (e > 1 ? `${p}^${e}` : `${p}`)).join(" × ")
          : String(num);
      const numDivisors = factors.reduce((acc, [, e]) => acc * (e + 1), 1);

      return [
        `### Phân tích số \`${num}\``,
        "",
        `- **Kiểm tra số nguyên tố:** ${
          isPrime
            ? `**CÓ** — \`${num}\` là **số nguyên tố** (không chia hết cho bất kỳ số nào từ \`2\` đến \`√${num} ≈ ${Math.floor(Math.sqrt(num))}\`).`
            : `**KHÔNG** — \`${num}\` không phải số nguyên tố${
                num >= 2 ? ` (chia hết cho **\`${smallestDivisor}\`** = \`${smallestDivisor} × ${num / smallestDivisor}\`)` : " (số nguyên tố phải `>= 2`)"
              }.`
        }`,
        ...(num >= 2
          ? [
              `- **Phân tích thừa số nguyên tố:** \`${num} = ${factorText}\``,
              `- **Tổng số ước nguyên dương:** **\`${numDivisors}\`** ước`,
            ]
          : []),
        "",
        "**Code C++ kiểm tra nhanh `O(√N)`:**",
        "```cpp",
        "bool isPrime(long long n) {",
        "    if (n < 2) return false;",
        "    for (long long i = 2; i * i <= n; i++)",
        "        if (n % i == 0) return false;",
        "    return true;",
        "}",
        "```",
      ].join("\n");
    }
  }

  const isProblemStatementPrompt =
    raw.length >= 60 &&
    /\b(cho mang|cho day|cho so nguyen|cho do thi|cho ma tran|cho luoi|cho xau|de bai|truy van|cap nhat|doan con|day con|duong di ngan nhat|tim so cach)\b/.test(
      norm
    );

  // 5) Live TLE / Big-O Complexity Estimator: "N = 10^5 dùng O(N^2) có bị TLE không?"
  const tleCheck = norm.match(/\bn\s*(?:=|<=|<|khoang|toi)?\s*(10\^\d+|\d{2,9})\b/);
  if (
    !isProblemStatementPrompt &&
    tleCheck &&
    /(tle|o\(|do phuc tap|kip khong|chay duoc khong|qua thoi gian|thoi gian chay)/.test(norm)
  ) {
    const rawN = tleCheck[1];
    const nVal = rawN.startsWith("10^") ? Math.pow(10, Number(rawN.slice(3))) : Number(rawN);
    if (Number.isFinite(nVal) && nVal > 0 && nVal <= 1e18) {
      const n2 = nVal * nVal;
      const nLogN = Math.round(nVal * Math.log2(Math.max(2, nVal)));
      const verdictN2 = n2 <= 1e8 ? "✅ Chạy tốt (< 1 giây)" : n2 <= 3e8 ? "⚠️ Sát ngưỡng (dễ TLE)" : "❌ Chắc chắn **TLE** (vượt xa `10⁸` phép toán/giây!)";
      const verdictNLogN = nLogN <= 1e8 ? "✅ Rất nhanh (< 0.2 giây)" : "❌ Vẫn quá lớn — cần `O(log N)` hoặc `O(1)`";
      const recommended =
        nVal <= 20
          ? "`O(2^N)` (Quay lui / Bitmask DP)"
          : nVal <= 500
          ? "`O(N³)` (Floyd-Warshall / DP 3 chiều)"
          : nVal <= 5000
          ? "`O(N²)` (2 vòng lặp lồng nhau / DP 2D)"
          : nVal <= 5e5
          ? "`O(N log N)` hoặc `O(N)` (Sort, Binary Search, 2 con trỏ, Prefix Sum, Segment Tree)"
          : nVal <= 1e7
          ? "`O(N)` (Duyệt tuyến tính, Sàng nguyên tố)"
          : "`O(√N)`, `O(log N)` hoặc `O(1)` (Công thức toán, Lũy thừa nhị phân, Tìm kiếm nhị phân)";

      return [
        `### Ước lượng tốc độ & TLE với \`N = ${rawN}\` (Giới hạn chuẩn C++ ≈ \`10⁸\` phép toán/giây)`,
        "",
        `- **Thuật toán \`O(N²)\`:** ~\`${n2.toExponential(1)}\` phép toán → ${verdictN2}`,
        `- **Thuật toán \`O(N log N)\`:** ~\`${nLogN.toLocaleString("vi-VN")}\` phép toán → ${verdictNLogN}`,
        `- **Độ phức tạp tối ưu khuyến nghị cho \`N = ${rawN}\`:** ${recommended}`,
        "",
        "> *Mẹo:* Nhớ thêm `ios::sync_with_stdio(false); cin.tie(nullptr);` và dùng `'\\n'` thay vì `endl` khi `N >= 10^5`.",
      ].join("\n");
    }
  }

  // 6) Live ASCII lookup: "mã ASCII của 'A'" / "ascii 65 la ky tu gi"
  const asciiChar = raw.match(/(?:ascii|mã ascii)\s+(?:của|cua)?\s*['"`]?([A-Za-z0-9!@#$%^&*()])['"`]?(?:\s|\?|$)/i);
  if (asciiChar && /ascii/.test(norm)) {
    const ch = asciiChar[1];
    if (ch.length === 1) {
      const code = ch.charCodeAt(0);
      return [
        `### Tra cứu bảng mã ASCII: ký tự \`'${ch}'\``,
        "",
        `- **Mã thập phân (Dec):** **\`${code}\`**`,
        `- **Mã nhị phân (8-bit):** \`${code.toString(2).padStart(8, "0")}\``,
        `- **Mã thập lục phân (Hex):** \`0x${code.toString(16).toUpperCase()}\``,
        `- **Cách lấy trong C++:** \`cout << (int)'${ch}';\` (in ra \`${code}\`).`,
      ].join("\n");
    }
  }
  const asciiNum = norm.match(/ascii\s+(?:cua\s+)?(\d{2,3})\b/);
  if (asciiNum) {
    const num = Number(asciiNum[1]);
    if (num >= 32 && num <= 126) {
      return `### Tra cứu mã ASCII \`${num}\`\n\n- Mã ASCII **\`${num}\`** tương ứng với ký tự **\`'${String.fromCharCode(num)}'\`** (\`0x${num.toString(16).toUpperCase()}\`).\n- Trong C++: \`cout << (char)${num};\``;
    }
  }

  // 7) Live Power of 2 / small Factorial: "2^10 bằng bao nhiêu", "10! bằng bao nhiêu"
  const powMatch = norm.match(/\b(\d{1,3})\s*\^\s*(\d{1,2})\b/);
  if (
    !isProblemStatementPrompt &&
    raw.length <= 80 &&
    powMatch &&
    !/(<=|>=|truy van|gioi han|do phuc tap|thuat toan)/.test(norm) &&
    /(bang bao nhieu|tinh|gia tri|=|\?)/.test(raw.toLowerCase())
  ) {
    const base = BigInt(powMatch[1]);
    const exp = Number(powMatch[2]);
    if (exp <= 64) {
      const ans = base ** BigInt(exp);
      const fitsInt = ans <= BigInt(2_147_483_647);
      const fitsLL = ans <= BigInt("9223372036854775807");
      return [
        `### Kết quả tính nhanh: \`${base}^${exp}\``,
        "",
        `- **Giá trị chính xác:** **\`${ans.toString()}\`**`,
        `- **Kiểu dữ liệu C++ phù hợp:** ${
          fitsInt ? "`int` (đủ dùng)" : fitsLL ? "`long long` (64-bit — vượt quá `int`!)" : "Vượt quá `long long` (cần `unsigned long long` hoặc BigInt/Modulo)"
        }`,
      ].join("\n");
    }
  }

  const factMatch = raw.match(/\b(\d{1,2})!\s*(?:=|bằng bao nhiêu|bang bao nhieu|\?|$)/i);
  if (factMatch) {
    const n = Number(factMatch[1]);
    if (n >= 0 && n <= 25) {
      let ans = BigInt(1);
      for (let i = 2; i <= n; i++) ans *= BigInt(i);
      return [
        `### Kết quả giai thừa: \`${n}!\``,
        "",
        `- **Giá trị chính xác:** **\`${ans.toString()}\`**`,
        `- **Lưu ý C++:** ${
          n <= 12
            ? `\`${n}!\` vừa kiểu \`int\`.`
            : n <= 20
            ? `\`${n}!\` đã vượt \`int\` (2.14 tỷ), **bắt buộc dùng \`long long\`**!`
            : `\`${n}!\` đã vượt cả \`long long\` (\`20!\`), cần xử lý bằng chuỗi BigInt hoặc chia dư Modulo.`
        }`,
      ].join("\n");
    }
  }

  // 8) Live Quadratic Equation Solver: "giải phương trình x^2 - 5x + 6 = 0" or "2x^2 + 3x - 2 = 0"
  const quadMatch = raw
    .replace(/\s+/g, "")
    .match(/([+-]?\d*)x\^2([+-]\d*)x([+-]\d+)=0/i);
  if (quadMatch) {
    const parseCoeff = (s: string) => {
      if (!s || s === "+") return 1;
      if (s === "-") return -1;
      return Number(s);
    };
    const a = parseCoeff(quadMatch[1]);
    const b = parseCoeff(quadMatch[2]);
    const c = Number(quadMatch[3]);
    if (Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && a !== 0) {
      const delta = b * b - 4 * a * c;
      const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(4).replace(/\.?0+$/, ""));
      const lines = [
        `### Giải trực tiếp phương trình bậc 2: \`${a}x² ${b >= 0 ? "+" : "-"} ${Math.abs(b)}x ${c >= 0 ? "+" : "-"} ${Math.abs(c)} = 0\``,
        "",
        `- **Hệ số:** \`a = ${a}\`, \`b = ${b}\`, \`c = ${c}\``,
        `- **Biệt thức Delta:** \`Δ = b² - 4ac = (${b})² - 4·(${a})·(${c}) = ${fmt(delta)}\``,
      ];
      if (delta < 0) {
        lines.push("- **Kết luận:** Vì `Δ < 0`, phương trình **vô nghiệm thực**.");
      } else if (delta === 0) {
        const x = -b / (2 * a);
        lines.push(`- **Kết luận:** Vì \`Δ = 0\`, phương trình có **nghiệm kép**: **\`x = ${fmt(x)}\`**`);
      } else {
        const sqrtD = Math.sqrt(delta);
        const x1 = (-b - sqrtD) / (2 * a);
        const x2 = (-b + sqrtD) / (2 * a);
        lines.push(
          `- **Kết luận:** Vì \`Δ > 0\`, phương trình có **2 nghiệm phân biệt**: **\`x₁ = ${fmt(x1)}\`** và **\`x₂ = ${fmt(x2)}\`**`
        );
      }
      return lines.join("\n");
    }
  }

  // 9) Live Bitwise Operation Calculator: "15 & 6", "7 ^ 3", "1 << 10", "20 >> 2", "5 | 3"
  const bitOpMatch = raw.match(/\b(\d{1,9})\s*(&|\||\^|<<|>>)\s*(\d{1,9})\b/);
  if (!isProblemStatementPrompt && raw.length <= 120 && bitOpMatch && /(bang bao nhieu|tinh|ket qua|=|\?|bit)/.test(norm)) {
    const x = Number(bitOpMatch[1]);
    const op = bitOpMatch[2];
    const y = Number(bitOpMatch[3]);
    let res: number | null = null;
    if (op === "&") res = x & y;
    else if (op === "|") res = x | y;
    else if (op === "^") res = x ^ y;
    else if (op === "<<" && y <= 30) res = x << y;
    else if (op === ">>" && y <= 30) res = x >> y;
    if (res !== null) {
      return [
        `### Tính trực tiếp phép toán Bitwise: \`${x} ${op} ${y}\``,
        "",
        `- **Kết quả (hệ 10):** **\`${res}\`**`,
        `- **Nhị phân toán hạng 1 (\`${x}\`):** \`${x.toString(2)}\``,
        `- **Nhị phân toán hạng 2 (\`${y}\`):** \`${y.toString(2)}\``,
        `- **Nhị phân kết quả (\`${res}\`):** \`${(res >>> 0).toString(2)}\``,
      ].join("\n");
    }
  }

  // 10) Safe Arithmetic Expression Evaluator (recursive descent — no eval!): "tính (25 + 17) * 8 - 12 / 3"
  const exprCandidate = raw.match(/(?:tính|tinh|kết quả|ket qua|=)\s*([0-9+\-*/().%\s]{3,80})/i);
  if (!isProblemStatementPrompt && raw.length <= 120 && exprCandidate) {
    const expr = exprCandidate[1].trim();
    if (/^[0-9+\-*/().%\s]+$/.test(expr) && /[+\-*/%]/.test(expr)) {
      const val = safeEvaluateArithmetic(expr);
      if (val !== null && Number.isFinite(val)) {
        const display = Number.isInteger(val) ? String(val) : val.toFixed(6).replace(/\.?0+$/, "");
        return [
          `### Kết quả tính biểu thức: \`${expr}\``,
          "",
          `- **Giá trị chính xác:** **\`${display}\`**`,
          `- *Lưu ý trong C++:* Nếu dùng số nguyên \`int\`, phép chia \`/\` sẽ cắt bỏ phần thập phân; muốn giữ số thực hãy thêm \`.0\` (vd \`12.0 / 5\`).`,
        ].join("\n");
      }
    }
  }

  return null;
}

/**
 * Pure safe recursive-descent arithmetic parser (+, -, *, /, %, parentheses). Zero eval().
 */
function safeEvaluateArithmetic(expr: string): number | null {
  const tokens = expr.match(/\d+(?:\.\d+)?|[+\-*/%()]/g);
  if (!tokens || tokens.join("") !== expr.replace(/\s+/g, "")) return null;
  let pos = 0;

  const parseExpr = (): number => {
    let left = parseTerm();
    while (pos < tokens.length && (tokens[pos] === "+" || tokens[pos] === "-")) {
      const op = tokens[pos++];
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parseFactor();
    while (pos < tokens.length && (tokens[pos] === "*" || tokens[pos] === "/" || tokens[pos] === "%")) {
      const op = tokens[pos++];
      const right = parseFactor();
      if (op === "*") left *= right;
      else if (op === "/") {
        if (right === 0) return Number.NaN;
        left /= right;
      } else {
        if (right === 0) return Number.NaN;
        left %= right;
      }
    }
    return left;
  };

  const parseFactor = (): number => {
    if (tokens[pos] === "-") {
      pos++;
      return -parseFactor();
    }
    if (tokens[pos] === "+") {
      pos++;
      return parseFactor();
    }
    if (tokens[pos] === "(") {
      pos++;
      const v = parseExpr();
      if (tokens[pos] !== ")") return Number.NaN;
      pos++;
      return v;
    }
    const num = Number(tokens[pos++]);
    return Number.isFinite(num) ? num : Number.NaN;
  };

  const result = parseExpr();
  return pos === tokens.length && Number.isFinite(result) ? result : null;
}

/**
 * Problem-to-Algorithm Architect: analyzes arbitrary pasted programming problem statements
 * (constraints, input structure, optimization/counting objective) and synthesizes a concrete
 * Vietnamese algorithm design blueprint, data types, Big-O target, edge cases, and C++17 skeleton!
 */
export function analyzeProblemStatementOffline(message: string): string | null {
  const norm = expandVietnameseQuery(stripAccents(message));
  const looksLikeProblem =
    message.length >= 35 &&
    /\b(cho mang|cho day|cho so nguyen|cho n |cho do thi|cho ma tran|cho bang|cho luoi|cho xau|cho chuoi|de bai|truy van|tim so cach|duong di ngan nhat|doan con|day con|cap so|phan tu|lon nhat|nho nhat|input|output|gioi han)\b/.test(
      norm
    );
  if (!looksLikeProblem) return null;

  // Detect constraints & target complexity
  const has1e18 = /10\^?(1[0-8]|9)|1000000000|long long|1e1[0-8]|1e9/.test(norm);
  const nMatch = norm.match(/\bn\s*(?:<=|<|=|toi)?\s*(10\^\d+|1e\d+|\d{2,8})\b/);
  let nVal: number | null = null;
  let nRaw = "";
  if (nMatch) {
    nRaw = nMatch[1];
    nVal = /^10\^/.test(nRaw)
      ? Math.pow(10, Number(nRaw.slice(3)))
      : /^1e/i.test(nRaw)
      ? Math.pow(10, Number(nRaw.slice(2)))
      : Number(nRaw);
  }

  let complexityNote = "Ước lượng độ phức tạp hướng tới `O(N log N)` hoặc `O(N)` để an toàn với test lớn.";
  if (nVal !== null && Number.isFinite(nVal)) {
    if (nVal <= 20) complexityNote = `Với \`N <= ${nRaw}\`: có thể dùng **Quay lui (Backtracking)** hoặc **Bitmask DP \`O(2^N · N)\`**.`;
    else if (nVal <= 500) complexityNote = `Với \`N <= ${nRaw}\`: thuật toán **\`O(N³)\`** hoặc **DP 2D/3D** chạy thoải mái.`;
    else if (nVal <= 5000) complexityNote = `Với \`N <= ${nRaw}\`: thuật toán **\`O(N²)\`** (2 vòng lặp lồng nhau / DP 2D) đạt yêu cầu.`;
    else if (nVal <= 5e5) complexityNote = `Với \`N <= ${nRaw}\`: **CẤM \`O(N²)\`** (sẽ TLE!) — bắt buộc tối ưu xuống **\`O(N log N)\`** hoặc **\`O(N)\`**.`;
    else complexityNote = `Với \`N <= ${nRaw}\`: cần thuật toán **\`O(N)\`**, **\`O(√N)\`**, **\`O(log N)\`** hoặc công thức **\`O(1)\`**.`;
  }

  // Detect problem patterns
  const strategies: Array<{ title: string; detail: string; templateHint: string }> = [];

  if (/(truy van|q truy van|nhieu truy van)/.test(norm) && /(doan|l r|\[l|tong doan|min|max)/.test(norm)) {
    if (/(cap nhat|thay doi|update|gan)/.test(norm)) {
      strategies.push({
        title: "Segment Tree hoặc Fenwick Tree (BIT)",
        detail: "Có cả truy vấn trên đoạn `[L, R]` lẫn thao tác cập nhật giá trị → dùng **Fenwick Tree** (nếu chỉ tính tổng, code ~10 dòng) hoặc **Segment Tree** (nếu tính Min/Max/GCD), mỗi truy vấn `O(log N)`.",
        templateHint: "Fenwick Tree đánh chỉ số từ `1..N`, Segment Tree cấp phát `4 * N`.",
      });
    } else {
      strategies.push({
        title: "Mảng cộng dồn (Prefix Sum)",
        detail: "Mảng tĩnh + nhiều truy vấn tổng đoạn `[L, R]` → tiền xử lý `pref[i] = pref[i-1] + a[i]` trong `O(N)`, trả lời mỗi truy vấn trong `O(1)` bằng `pref[r] - pref[l - 1]`.",
        templateHint: "Luôn dùng `vector<long long> pref(n + 1, 0)` để tránh tràn tổng!",
      });
    }
  }

  if (/(do thi|dinh|canh|luoi|ma tran|o vuong|me cung)/.test(norm) && /(ngan nhat|it buoc nhat|duong di)/.test(norm)) {
    if (/(trong so|chi phi|weight|gia)/.test(norm)) {
      strategies.push({
        title: "Dijkstra với Min-Heap (`priority_queue`)",
        detail: "Đồ thị có trọng số không âm cần tìm đường đi ngắn nhất → dùng **Dijkstra `O((V+E) log V)`** với `dist` kiểu `long long` khởi tạo `1e18` (nếu có trọng số âm thì chuyển sang **Bellman-Ford**).",
        templateHint: "Đừng quên dòng `if (d > dist[u]) continue;` để tránh TLE!",
      });
    } else {
      strategies.push({
        title: "BFS (Tìm kiếm theo chiều rộng) trên đồ thị / lưới 2D",
        detail: "Mỗi bước đi có chi phí bằng 1 → **BFS** dùng `queue` đảm bảo chạm đích với số bước ít nhất trong `O(V + E)` (trên lưới dùng 4 hướng `dx = {-1,1,0,0}, dy = {0,0,-1,1}`).",
        templateHint: "Đánh dấu `visited` ngay lúc `push` vào `queue` để tránh đẩy trùng đỉnh!",
      });
    }
  }

  if (/(cap so|cap \(i|hai phan tu|tong bang k|tan suat|xuat hien nhieu nhat|trung lap)/.test(norm)) {
    strategies.push({
      title: "Hash Map (`unordered_map` / `map`) hoặc Hai con trỏ (Two Pointers)",
      detail: "Thay vì 2 vòng lặp `O(N²)` duyệt mọi cặp `(i, j)`, lưu tần suất/vị trí vào `unordered_map` (hoặc `sort` rồi kẹp 2 con trỏ `l, r`) để giảm xuống `O(N)` hoặc `O(N log N)`.",
      templateHint: "Đếm số cặp có tổng `K`: với mỗi `x`, cộng `ans += cnt[K - x]` TRƯỚC khi tăng `cnt[x]++`.",
    });
  }

  if (/(doan con|subarray|lien tiep)/.test(norm) && /(tong|dai nhat|ngan nhat|khong vuot qua|lon nhat)/.test(norm)) {
    strategies.push({
      title: "Cửa sổ trượt (Sliding Window) / Thuật toán Kadane / Prefix Sum + Map",
      detail: "Nếu mọi phần tử dương và tổng `<= S`: dùng **Sliding Window `O(N)`**. Nếu có số âm tìm tổng đoạn con lớn nhất: dùng **Kadane `O(N)`**. Nếu tìm đoạn con tổng đúng bằng `K` (có số âm): dùng **Prefix Sum + `unordered_map`**!",
      templateHint: "Với Prefix Sum + Map, luôn khởi tạo `cnt[0] = 1` trước vòng lặp.",
    });
  }

  if (/(so cach|dem so cach|chia du|10\^9|modulo|toi uu|lon nhat|nho nhat)/.test(norm) && /(chon|day con|buoc|cai tui|xau con|dp)/.test(norm)) {
    strategies.push({
      title: "Quy hoạch động (Dynamic Programming)",
      detail: "Bài toán tối ưu hoặc đếm số cách (thường kèm modulo `10⁹+7`) có cấu trúc bài toán con gối nhau → xác định rõ **trạng thái `dp[i]`** (hoặc `dp[i][j]`), **bài toán cơ sở** và **công thức chuyển trạng thái**.",
      templateHint: "Luôn lấy `% MOD` ở từng bước cộng/nhân để không bị tràn số.",
    });
  }

  if (/(nho nhat co the|lon nhat co the|toi thieu hoa|toi da hoa|chat nhi phan|chia thanh k)/.test(norm)) {
    strategies.push({
      title: "Tìm kiếm nhị phân trên đáp án (Binary Search on Answer)",
      detail: "Khi hàm kiểm tra `check(mid)` có tính đơn điệu (đúng với mọi giá trị >= `ans` hoặc <= `ans`), hãy chặt nhị phân trực tiếp trên miền giá trị đáp án `[lo, hi]` trong `O(N log(MAX))`!",
      templateHint: "Tính `mid = lo + (hi - lo) / 2` để tránh tràn khi `lo + hi > 2×10⁹`.",
    });
  }

  if (strategies.length === 0) {
    strategies.push({
      title: "Phân rã bài toán theo quy trình 3 bước",
      detail: "Tách bài thành: (1) Đọc dữ liệu chuẩn & chọn kiểu dữ liệu đủ rộng, (2) Viết lời giải vét cạn đúng trên test nhỏ để kiểm chứng quy luật, (3) Tối ưu bước lặp tốn thời gian nhất bằng `sort`, `map/set`, `Prefix Sum` hoặc `Binary Search`.",
      templateHint: "Thử chạy tay với 2–3 ví dụ nhỏ (`N = 1`, `N = 2`, số âm, phần tử trùng nhau) trước khi code.",
    });
  }

  const lines: string[] = [
    "### Phân tích đề bài & Kiến trúc thuật toán đề xuất (AI Offline Architect)",
    "",
    "**1. Phân tích giới hạn & Kiểu dữ liệu:**",
    `- ${complexityNote}`,
    `- **Kiểu dữ liệu:** ${
      has1e18
        ? "Đề có giá trị lớn (`>= 10⁹`) → **BẮT BUỘC dùng `long long`** cho biến nhập, biến tổng/tích và đáp án để tránh tràn số!"
        : "Ưu tiên dùng `long long` cho các biến tổng/tích/đếm cặp để phòng tràn số `int` (tối đa ~2.14 tỷ)."
    }`,
    "",
    "**2. Thuật toán & Cấu trúc dữ liệu phù hợp nhất:**",
  ];

  strategies.slice(0, 2).forEach((st, idx) => {
    lines.push(`- **Phương án ${idx + 1} — ${st.title}:** ${st.detail}`);
    lines.push(`  - *Mẹo cài đặt:* ${st.templateHint}`);
  });

  lines.push(
    "",
    "**3. Bộ test biên bắt buộc tự kiểm tra trước khi nộp:**",
    "- Trường hợp nhỏ nhất (`N = 0` hoặc `N = 1`), tất cả phần tử bằng nhau, toàn số âm (nếu đề cho), và giá trị lớn nhất sát giới hạn.",
    "",
    "**4. Khung C++17 Fast I/O sẵn sàng triển khai:**",
    "```cpp",
    "#include <bits/stdc++.h>",
    "using namespace std;",
    "",
    "int main() {",
    "    ios::sync_with_stdio(false);",
    "    cin.tie(nullptr);",
    "    // Bước 1: Đọc dữ liệu đầu vào (dùng long long nếu giá trị lớn)",
    "    // Bước 2: Áp dụng thuật toán ở mục 2",
    "    // Bước 3: In đúng định dạng đề bài (dùng '\\n' thay endl)",
    "    return 0;",
    "}",
    "```",
    "",
    "> *Mẹo:* Bạn hãy thử viết bước đầu tiên rồi dán code vào đây để mình kiểm tra lỗi từng dòng, hoặc dán **API key Gemini/Groq miễn phí** ở thanh trên nếu muốn AI phân tích sâu từng chi tiết riêng của đề thi này!"
  );

  return lines.join("\n");
}

const CURRICULUM_STOP_WORDS = new Set([
  "cua", "bai", "code", "viet", "cho", "toi", "minh", "ban", "voi", "trong",
  "khi", "nao", "nhu", "the", "lam", "sao", "cach", "hoc", "tim", "kiem",
  "tra", "tinh", "thanh", "sang", "nhung", "mot", "hai", "cac", "hay",
  "giup", "giai", "thich", "duoc", "khong", "phai", "dung", "cai", "nay",
  "kia", "van", "rat", "nhieu", "hon", "nhat", "va", "hoac", "ve", "la", "gi",
]);

/**
 * Full-text search across CODELAB's 24 interactive lessons (C++, HTML, CSS, JS)
 * and 12 algorithmic challenges so any curriculum topic is retrieved accurately.
 */
export function searchCodelabCurriculum(message: string): string | null {
  const norm = expandVietnameseQuery(stripAccents(message));
  const tokens = norm
    .split(" ")
    .filter((w) => w.length >= 2 && !CURRICULUM_STOP_WORDS.has(w));
  if (tokens.length === 0) return null;

  const allLessons = [...CPP_LESSONS_PART1, ...CPP_LESSONS_PART2, ...WEB_LESSONS];

  let bestLesson: (typeof allLessons)[number] | null = null;
  let bestLessonScore = 0;

  for (const lesson of allLessons) {
    const titleNorm = stripAccents(lesson.title);
    const summaryNorm = stripAccents(lesson.summary);
    const headingsNorm = stripAccents(lesson.content.theoryBlocks.map((b) => b.heading).join(" "));
    const glossaryNorm = stripAccents(
      lesson.content.theoryBlocks
        .flatMap((b) => b.glossary ?? [])
        .map((g) => `${g.term} ${g.definition}`)
        .join(" ")
    );

    let score = 0;
    let distinctHits = 0;
    for (const tk of tokens) {
      let hit = false;
      if (titleNorm.includes(tk)) { score += 8 + tk.length; hit = true; }
      if (glossaryNorm.includes(tk)) { score += 6; hit = true; }
      if (headingsNorm.includes(tk)) { score += 5; hit = true; }
      if (summaryNorm.includes(tk)) { score += 3; hit = true; }
      if (hit) distinctHits++;
    }

    // Require strong relevance so unrelated random queries don't produce false hits
    if (distinctHits >= Math.min(2, tokens.length) && score >= 14 && score > bestLessonScore) {
      bestLessonScore = score;
      bestLesson = lesson;
    }
  }

  let bestExercise: (typeof SEED_EXERCISES)[number] | null = null;
  let bestExScore = 0;
  for (const ex of SEED_EXERCISES) {
    const hay = stripAccents(`${ex.code} ${ex.title} ${ex.category} ${ex.description}`);
    let score = 0;
    let hits = 0;
    for (const tk of tokens) {
      if (hay.includes(tk)) {
        score += stripAccents(ex.title).includes(tk) ? 10 : 4;
        hits++;
      }
    }
    if (hits >= Math.min(2, tokens.length) && score >= 14 && score > bestExScore) {
      bestExScore = score;
      bestExercise = ex;
    }
  }

  if (bestExercise && bestExScore > bestLessonScore) {
    return [
      `### Hướng dẫn giải bài tập CODELAB: ${bestExercise.code} — ${bestExercise.title}`,
      "",
      `- **Chủ đề:** ${bestExercise.category} · **Độ khó:** ${bestExercise.difficulty}`,
      `- **Giới hạn quan trọng:** \`${bestExercise.constraints}\``,
      "",
      "**Gợi ý tư duy từng bước:**",
      ...bestExercise.hints.map((h, i) => `${i + 1}. ${h}`),
      "",
      `**Ví dụ:** Input \`${bestExercise.sample_input.replace(/\n/g, " / ")}\` → Output \`${bestExercise.sample_output}\``,
      "",
      "Hãy mở mục **Luyện tập Code** để viết và chấm tự động với bộ test case ẩn của bài này!",
    ].join("\n");
  }

  if (bestLesson) {
    const firstBlock = bestLesson.content.theoryBlocks[0];
    const firstExample = bestLesson.content.examples[0];
    const glossary = bestLesson.content.theoryBlocks.flatMap((b) => b.glossary ?? []).slice(0, 2);

    const lines: string[] = [
      `### Trích từ giáo trình CODELAB: ${bestLesson.title}`,
      "",
      bestLesson.summary,
    ];

    if (firstBlock?.paragraphs?.[0]) {
      lines.push("", firstBlock.paragraphs[0]);
    }

    if (glossary.length > 0) {
      lines.push("", "**Thuật ngữ trọng tâm:**");
      for (const g of glossary) {
        lines.push(`- **${g.term}:** ${g.definition}`);
      }
    }

    if (firstExample?.code) {
      lines.push(
        "",
        `**Ví dụ minh họa (${firstExample.title}):**`,
        `\`\`\`${bestLesson.language}\n${firstExample.code}\n\`\`\``
      );
    }

    if (bestLesson.content.takeaways?.length) {
      lines.push("", "**Điểm cần ghi nhớ:**", ...bestLesson.content.takeaways.slice(0, 3).map((t) => `- ${t}`));
    }

    return lines.join("\n");
  }

  return null;
}
