import type { KnowledgeTopic } from "@/lib/offline-knowledge-base";

/**
 * Extended broad CS, Advanced C++, Algorithms, Classic Student Problems,
 * Python, TypeScript, React/Next.js, SQL, Git, Networking, OS & AI topics.
 * Keeps CODELAB's Smart Offline Tutor genuinely broad and insightful even with zero API key.
 */
export const EXTENDED_KNOWLEDGE_TOPICS: KnowledgeTopic[] = [
  // ===================== C++ NÂNG CAO & THỰC CHIẾN =====================
  {
    id: "cpp-deque-monotonic",
    title: "std::deque & Monotonic Deque (Hàng đợi hai đầu) trong C++",
    category: "C++ STL",
    language: "cpp",
    primaryTerms: ["deque", "std::deque", "hang doi hai dau", "monotonic deque", "sliding window maximum", "max tren doan tinh tien"],
    secondaryTerms: ["push_front", "push_back", "pop_front", "pop_back", "stl"],
    summary:
      "`std::deque<T>` (Double-Ended Queue) cho phép thêm/xóa phần tử ở **cả hai đầu** trong `O(1)` và truy cập chỉ số `dq[i]` trong `O(1)` — cực kỳ hữu ích cho bài toán **Tìm Max/Min trên cửa sổ trượt kích thước K** trong `O(N)`.",
    keyPoints: [
      "**Thao tác chính `O(1)`:** `dq.push_back(x)`, `dq.push_front(x)`, `dq.pop_back()`, `dq.pop_front()`, `dq.front()`, `dq.back()`.",
      "**Monotonic Deque (hàng đợi đơn điệu):** Lưu **chỉ số** phần tử thay vì giá trị, giữ các giá trị giảm dần để `dq.front()` luôn là phần tử lớn nhất trong cửa sổ `[i - k + 1, i]`.",
      "**Ứng dụng khác:** BFS 0-1 (đồ thị trọng số 0 hoặc 1 chạy `O(V + E)` nhanh hơn Dijkstra).",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<int> a = {1, 3, -1, -3, 5, 3, 6, 7};
    int k = 3;
    deque<int> dq; // lưu chỉ số, giá trị giảm dần
    for (int i = 0; i < (int)a.size(); i++) {
        while (!dq.empty() && dq.front() <= i - k) dq.pop_front();
        while (!dq.empty() && a[dq.back()] <= a[i]) dq.pop_back();
        dq.push_back(i);
        if (i >= k - 1) cout << a[dq.front()] << " ";
    }
    // Output: 3 3 5 5 6 7
    return 0;
}`,
    mistakes: [
      "Lưu giá trị thay vì **chỉ số** trong Monotonic Deque khiến không biết phần tử đầu đã trượt ra khỏi cửa sổ `[i - k + 1, i]` hay chưa.",
      "Gọi `dq.front()` hoặc `dq.back()` khi `dq.empty() == true` gây Runtime Error.",
    ],
    practice: {
      prompt: "Cho mảng `N` phần tử (`N <= 2*10^5`) và `K`, in ra giá trị nhỏ nhất của mọi đoạn liên tiếp độ dài `K` trong `O(N)`.",
      hint: "Chỉ cần đảo dấu so sánh `a[dq.back()] >= a[i]` để giữ deque tăng dần — khi đó `a[dq.front()]` luôn là min!",
    },
  },
  {
    id: "cpp-bitmask-bitset",
    title: "Phép toán Bitwise, Bitmask & std::bitset trong C++",
    category: "C++ STL",
    language: "cpp",
    primaryTerms: ["bitwise", "bitmask", "bitset", "std::bitset", "phep toan bit", "thao tac bit", "luy thua cua 2", "xor"],
    secondaryTerms: ["dich bit", "and or xor", "mask", "tap con bang bit"],
    summary:
      "Phép toán bit thao tác trực tiếp trên từng bit `0/1` của số nguyên với tốc độ cực nhanh (`O(1)` phần cứng). **Bitmask** dùng một số nguyên `N`-bit để biểu diễn một tập con của `N` phần tử (`N <= 20`).",
    keyPoints: [
      "**6 toán tử bit:** `&` (AND), `|` (OR), `^` (XOR), `~` (NOT đảo bit), `<<` (dịch trái: `1 << k` = `2^k`), `>>` (dịch phải: chia nguyên `2^k`).",
      "**4 công thức bit bắt buộc thuộc:** Kiểm tra bit `k`: `(mask >> k) & 1`; Bật bit `k`: `mask | (1 << k)`; Tắt bit `k`: `mask & ~(1 << k)`; Đảo bit `k`: `mask ^ (1 << k)`.",
      "**Mẹo siêu hay:** Kiểm tra số dương `n` là lũy thừa của 2: `n > 0 && (n & (n - 1)) == 0`. Đếm số bit 1: `__builtin_popcountll(x)`.",
      "**`std::bitset<N>`:** Lưu mảng bit lớn (tới hàng triệu bit) gọn gấp 8 lần `bool[]` và hỗ trợ phép toán `&`, `|`, `^` nhanh gấp 64 lần.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<int> a = {10, 20, 30};
    int n = a.size();
    // Duyệt toàn bộ 2^n tập con bằng Bitmask
    for (int mask = 0; mask < (1 << n); mask++) {
        cout << "{ ";
        for (int i = 0; i < n; i++) {
            if ((mask >> i) & 1) cout << a[i] << " ";
        }
        cout << "}\\n";
    }
    return 0;
}`,
    mistakes: [
      "**Độ ưu tiên toán tử thấp:** `a & 1 == 0` bị hiểu thành `a & (1 == 0)`! LUÔN đóng ngoặc: `(a & 1) == 0`.",
      "**Tràn số khi dịch bit:** `1 << 40` bị tràn `int` (32-bit)! Phải viết `1LL << 40` khi `k >= 31`.",
    ],
    practice: {
      prompt: "Cho mảng có `2*N + 1` số trong đó mọi số xuất hiện đúng 2 lần trừ 1 số xuất hiện 1 lần. Tìm số duy nhất đó trong `O(N)` thời gian và `O(1)` bộ nhớ.",
      hint: "Dùng tính chất `x ^ x = 0` và `x ^ 0 = x`: lấy XOR toàn bộ các phần tử trong mảng!",
    },
  },
  {
    id: "cpp-oop-class",
    title: "Lập trình hướng đối tượng (OOP) & Class trong C++",
    category: "C++ Cơ bản",
    language: "cpp",
    primaryTerms: ["oop", "huong doi tuong", "class", "ke thua", "da hinh", "dong goi", "truu tuong", "constructor", "destructor", "virtual"],
    secondaryTerms: ["object", "doi tuong", "lop", "private", "public", "protected", "nap chong toan tu", "operator overloading"],
    summary:
      "**OOP (Object-Oriented Programming)** tổ chức chương trình quanh các **Đối tượng (Object)** gồm dữ liệu (thuộc tính) và hành vi (phương thức), xây dựng trên **4 trụ cột**: Đóng gói, Kế thừa, Đa hình và Trừu tượng.",
    keyPoints: [
      "**1. Đóng gói (Encapsulation):** Giấu dữ liệu nhạy cảm trong `private:` và chỉ cho phép đọc/sửa an toàn qua hàm `public:` (getter/setter).",
      "**2. Kế thừa (Inheritance):** Lớp con `class Dog : public Animal` thừa hưởng thuộc tính & hàm của lớp cha, tránh lặp code.",
      "**3. Đa hình (Polymorphism):** Dùng từ khóa `virtual` ở lớp cha và `override` ở lớp con để cùng một lời gọi `Animal* p->speak()` chạy đúng hành vi của từng loài lúc runtime.",
      "**4. Trừu tượng (Abstraction):** Ẩn chi tiết cài đặt phức tạp qua hàm thuần ảo (`virtual double area() const = 0;`).",
      "**`struct` vs `class` trong C++:** Giống hệt nhau, chỉ khác quyền truy cập mặc định (`struct` mặc định `public`, `class` mặc định `private`).",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

class Shape {
public:
    virtual double area() const = 0; // Trừu tượng (pure virtual)
    virtual ~Shape() = default;      // Destructor ảo tránh rò rỉ bộ nhớ
};

class Rectangle : public Shape {
    double w, h; // Đóng gói (private mặc định)
public:
    Rectangle(double w, double h) : w(w), h(h) {}
    double area() const override { return w * h; }
};

int main() {
    unique_ptr<Shape> s = make_unique<Rectangle>(4, 5);
    cout << "Dien tich: " << s->area() << "\\n"; // 20
    return 0;
}`,
    mistakes: [
      "Quên từ khóa `virtual` ở lớp cha hoặc quên `virtual ~Base()` khiến đa hình không hoạt động hoặc gây rò rỉ bộ nhớ khi `delete` qua con trỏ lớp cha.",
      "Quên dấu chấm phẩy `;` ở cuối khai báo `class TenLop { ... };`.",
    ],
    practice: {
      prompt: "Tạo lớp `BankAccount` có `balance` (`private`), hàm `deposit()`, `withdraw()` (từ chối rút quá số dư) và nạp chồng toán tử `<<` để in số dư.",
      hint: "Kiểm tra `if (amount > 0 && amount <= balance)` trong `withdraw()` để bảo vệ tính toàn vẹn dữ liệu.",
    },
  },
  {
    id: "cpp-matrix-2d",
    title: "Mảng 2 chiều & Xử lý Ma trận trong C++",
    category: "C++ Cơ bản",
    language: "cpp",
    primaryTerms: ["mang 2 chieu", "mang hai chieu", "ma tran", "matrix", "duong cheo chinh", "duong cheo phu", "ma tran chuyen vi", "ma tran xoan oc", "nhan ma tran"],
    secondaryTerms: ["hang cot", "grid", "2d array", "vector 2 chieu"],
    summary:
      "**Mảng 2 chiều** giống một bảng gồm `R` hàng và `C` cột (`a[i][j]` là phần tử ở hàng `i`, cột `j`). Trong C++ hiện đại, nên dùng `vector<vector<int>> a(r, vector<int>(c, 0))` để linh hoạt kích thước mà không lo tràn stack.",
    keyPoints: [
      "**Đường chéo ma trận vuông `N × N`:** Đường chéo chính thỏa `i == j`; đường chéo phụ thỏa `i + j == n - 1`.",
      "**Chuyển vị ma trận (`R × C` → `C × R`):** `b[j][i] = a[i][j]`.",
      "**Duyệt 4 ô kề (trên/dưới/trái/phải):** Dùng mảng hướng `int dx[] = {-1, 1, 0, 0}; int dy[] = {0, 0, -1, 1};` và luôn kiểm tra biên `0 <= nx && nx < r && 0 <= ny && ny < c`!",
      "**Nhân 2 ma trận `A (m×k)` và `B (k×n)`:** `C[i][j] += A[i][t] * B[t][j]` với 3 vòng `for` (độ phức tạp `O(m·k·n)`).",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n = 3;
    vector<vector<int>> a = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
    int mainDiag = 0, antiDiag = 0;
    for (int i = 0; i < n; i++) {
        mainDiag += a[i][i];
        antiDiag += a[i][n - 1 - i];
    }
    cout << "Cheo chinh: " << mainDiag << ", Cheo phu: " << antiDiag << "\\n";
    return 0;
}`,
    mistakes: [
      "Khai báo mảng tĩnh quá lớn trong `main()` như `int a[2000][2000];` (16MB) gây **Stack Overflow**! Hãy dùng `vector<vector<int>>` hoặc khai báo toàn cục.",
      "Nhầm thứ tự `a[x][y]` (hàng trước, cột sau) khi duyệt ma trận.",
    ],
    practice: {
      prompt: "Nhập ma trận `R × C`, tìm hàng có tổng phần tử lớn nhất và in ra ma trận chuyển vị của nó.",
      hint: "Tính tổng từng hàng bằng biến `long long rowSum`, sau đó in chuyển vị bằng vòng `for (j = 0..C-1) for (i = 0..R-1) cout << a[i][j]`.",
    },
  },
  {
    id: "cpp-file-fastio",
    title: "Đọc/Ghi File & Tối ưu tốc độ Nhập/Xuất (Fast I/O) trong C++",
    category: "C++ Cơ bản",
    language: "cpp",
    primaryTerms: ["doc file", "ghi file", "ifstream", "ofstream", "fstream", "freopen", "fast io", "sync_with_stdio", "cin.tie", "endl"],
    secondaryTerms: ["file", "tep tin", "toi uu nhap xuat", "tle vi cout"],
    summary:
      "Khi xử lý dữ liệu lớn (`N >= 10^5`) hoặc thi HSG dùng file `.INP`/`.OUT`, tối ưu I/O và đọc ghi file đúng cách giúp chương trình chạy nhanh hơn **5–10 lần**.",
    keyPoints: [
      "**Bộ đôi Fast I/O kinh điển:** Đặt ngay đầu `main()`: `ios::sync_with_stdio(false); cin.tie(nullptr);` — tách `cin/cout` khỏi `stdio` C và không tự flush mỗi lần nhập.",
      "**Tránh `endl` trong vòng lặp lớn:** `endl` vừa xuống dòng vừa ép xả bộ đệm (flush) cực chậm; hãy dùng `'\\n'`!",
      "**Đọc/Ghi file thi HSG siêu gọn:** `freopen(\"BAI1.INP\", \"r\", stdin); freopen(\"BAI1.OUT\", \"w\", stdout);` rồi dùng `cin`/`cout` như bình thường.",
      "**Đọc/Ghi file chuẩn C++ (`<fstream>`):** `ifstream fin(\"in.txt\");` để đọc và `ofstream fout(\"out.txt\");` để ghi.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Nếu thi dùng file, bỏ comment 2 dòng dưới:
    // freopen("INPUT.INP", "r", stdin);
    // freopen("OUTPUT.OUT", "w", stdout);

    int n;
    if (!(cin >> n)) return 0;
    long long sum = 0, x;
    for (int i = 0; i < n; i++) {
        cin >> x;
        sum += x;
    }
    cout << sum << '\\n';
    return 0;
}`,
    mistakes: [
      "Trộn `scanf/printf` với `cin/cout` sau khi đã gọi `ios::sync_with_stdio(false);` sẽ làm lệch thứ tự nhập xuất!",
      "Dùng `cout << x << endl;` trong vòng lặp `10^5` dòng dễ gây **Time Limit Exceeded (TLE)**.",
    ],
    practice: {
      prompt: "Viết chương trình đọc toàn bộ các dòng từ tệp `notes.txt` bằng `ifstream` + `getline` và đếm tổng số dòng.",
      hint: "Dùng `while (getline(fin, line)) count++;` và kiểm tra `if (!fin.is_open())` trước khi đọc.",
    },
  },
  {
    id: "cpp-linked-list",
    title: "Danh sách liên kết đơn (Singly Linked List) trong C++",
    category: "C++ Cơ bản",
    language: "cpp",
    primaryTerms: ["linked list", "danh sach lien ket", "dslk", "node", "con tro next", "dao nguoc linked list"],
    secondaryTerms: ["head", "tail", "chen dau", "chen cuoi", "xoa node", "ctdl"],
    summary:
      "**Danh sách liên kết (Linked List)** gồm các nút (`Node`) nối nhau bằng con trỏ `next`, không cần bộ nhớ liền kề như mảng nên chèn/xóa ở đầu mất `O(1)` nhưng truy cập phần tử thứ `k` mất `O(k)`.",
    keyPoints: [
      "**Cấu trúc 1 Node:** `struct Node { int val; Node* next; Node(int x) : val(x), next(nullptr) {} };`.",
      "**Chèn đầu `O(1)`:** `Node* p = new Node(x); p->next = head; head = p;`.",
      "**Đảo ngược Linked List `O(N)` tại chỗ:** Dùng 3 con trỏ `prev = nullptr`, `cur = head`, `nxt = cur->next`.",
      "**Mẹo tìm nút giữa / phát hiện chu trình:** Dùng 2 con trỏ nhanh-chậm (`slow = slow->next; fast = fast->next->next;`).",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

struct Node {
    int val;
    Node* next;
    Node(int v) : val(v), next(nullptr) {}
};

Node* reverseList(Node* head) {
    Node *prev = nullptr, *cur = head;
    while (cur) {
        Node* nxt = cur->next;
        cur->next = prev;
        prev = cur;
        cur = nxt;
    }
    return prev;
}

int main() {
    Node* head = new Node(1);
    head->next = new Node(2);
    head->next->next = new Node(3);
    head = reverseList(head);
    for (Node* p = head; p; p = p->next) cout << p->val << " "; // 3 2 1
    return 0;
}`,
    mistakes: [
      "Truy cập `p->next` khi `p == nullptr` gây **Segmentation Fault**!",
      "Quên lưu `Node* nxt = cur->next` trước khi đổi `cur->next = prev` làm mất dấu phần còn lại của danh sách.",
    ],
    practice: {
      prompt: "Viết hàm xóa nút đầu tiên có giá trị `x` khỏi danh sách liên kết đơn (nhớ xử lý cả trường hợp nút cần xóa là `head`!).",
      hint: "Dùng nút giả `Node dummy(0); dummy.next = head;` giúp gộp trường hợp xóa `head` và xóa giữa thành đúng 1 nhánh code gọn gàng!",
    },
  },
  {
    id: "cpp-lambda-comparator",
    title: "Lambda & Hàm so sánh tùy chỉnh (Custom Comparator) trong C++",
    category: "C++ STL",
    language: "cpp",
    primaryTerms: ["lambda", "comparator", "ham so sanh", "custom sort", "sap xep nhieu tieu chi", "sap xep struct", "cmp"],
    secondaryTerms: ["sort", "priority_queue", "strict weak ordering"],
    summary:
      "Khi cần sắp xếp `struct` (ví dụ: sắp sinh viên theo điểm giảm dần, nếu bằng điểm thì theo tên tăng dần), bạn truyền một **hàm so sánh `cmp`** hoặc **Lambda `[](const T& a, const T& b) { ... }`** vào `std::sort`.",
    keyPoints: [
      "**Quy tắc vàng của `sort`:** `cmp(a, b)` trả về `true` nghĩa là **`a` phải đứng TRƯỚC `b`**.",
      "**Strict Weak Ordering (bắt buộc!):** Khi `a` và `b` bằng nhau, `cmp(a, b)` PHẢI trả về **`false`** (tuyệt đối KHÔNG dùng `<=` hay `>=`, sẽ gây crash/Runtime Error!).",
      "**Cú pháp Lambda:** `[capture](tham_so) { return ...; }` — viết gọn ngay tại chỗ mà không cần tách hàm ngoài.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

struct Student { string name; double gpa; };

int main() {
    vector<Student> sv = {{"Binh", 8.5}, {"An", 9.2}, {"Cuong", 8.5}};
    sort(sv.begin(), sv.end(), [](const Student &a, const Student &b) {
        if (a.gpa != b.gpa) return a.gpa > b.gpa; // GPA giảm dần
        return a.name < b.name;                   // cùng GPA -> tên tăng dần
    });
    for (auto &s : sv) cout << s.name << " (" << s.gpa << ")\\n";
    return 0;
}`,
    mistakes: [
      "Viết `return a.gpa >= b.gpa;` trong comparator — khi 2 phần tử bằng nhau sẽ trả về `true` vi phạm Strict Weak Ordering và làm `std::sort` bị treo hoặc crash!",
      "Trong `priority_queue`, chiều so sánh của struct comparator bị **ngược** với `std::sort` (`a < b` tạo Max-Heap).",
    ],
    practice: {
      prompt: "Sắp xếp danh sách các điểm `(x, y)` theo khoảng cách tới gốc tọa độ `x² + y²` tăng dần; nếu bằng nhau thì ưu tiên `x` nhỏ hơn.",
      hint: "So sánh trực tiếp `1LL*a.x*a.x + 1LL*a.y*a.y` để tránh sai số số thực của `sqrt()`!",
    },
  },
  {
    id: "cpp-permutation",
    title: "Sinh Hoán vị & Tổ hợp bằng next_permutation trong C++",
    category: "Thuật toán",
    language: "cpp",
    primaryTerms: ["next_permutation", "prev_permutation", "hoan vi", "sinh hoan vi", "to hop", "sinh to hop"],
    secondaryTerms: ["stl", "algorithm", "quay lui", "duyet toan bo"],
    summary:
      "`std::next_permutation(a.begin(), a.end())` tự biến đổi mảng/chuỗi sang **hoán vị lớn hơn kế tiếp theo thứ tự từ điển** trong `O(N)` — cực tiện khi `N <= 10` (`10! = 3.628.800`).",
    keyPoints: [
      "**Bắt buộc sắp xếp tăng dần trước:** Gọi `sort(a.begin(), a.end())` rồi dùng `do { ... } while (next_permutation(a.begin(), a.end()));` để không bỏ sót bất kỳ hoán vị nào.",
      "**Tự động xử lý phần tử trùng lặp:** Nếu chuỗi là `\"AAB\"`, `next_permutation` chỉ sinh đúng 3 hoán vị khác nhau (`AAB`, `ABA`, `BAA`).",
      "**Mẹo sinh tổ hợp `k` trong `n`:** Tạo mảng mask gồm `k` số `1` và `n - k` số `0`, sắp xếp rồi dùng `next_permutation`!",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<int> p = {1, 2, 3};
    do {
        for (int x : p) cout << x << " ";
        cout << "\\n";
    } while (next_permutation(p.begin(), p.end()));
    return 0;
}`,
    mistakes: [
      "Quên gọi `sort(a.begin(), a.end())` trước vòng `do-while`, dẫn đến chỉ sinh được các hoán vị đứng sau trạng thái ban đầu!",
      "Dùng `while (next_permutation(...))` thay vì `do { ... } while (...)` làm mất mất hoán vị đầu tiên.",
    ],
    practice: {
      prompt: "In ra tất cả các chuỗi hoán vị khác nhau của chuỗi `" + "CAB" + "` theo thứ tự từ điển tăng dần.",
      hint: "Sắp xếp chuỗi thành `\"ABC\"` bằng `sort(s.begin(), s.end())` rồi chạy `do { cout << s << '\\n'; } while (next_permutation(s.begin(), s.end()));`.",
    },
  },
  {
    id: "cpp-string-advanced",
    title: "Xử lý Chuỗi (std::string) nâng cao, stringstream & Bảng mã ASCII",
    category: "C++ Cơ bản",
    language: "cpp",
    primaryTerms: ["stringstream", "tach tu", "substr", "ascii", "ma ascii", "stoi", "stoll", "to_string", "toupper", "tolower"],
    secondaryTerms: ["string", "chuoi", "xau", "chuyen chu hoa", "chuyen chu thuong", "find"],
    summary:
      "`std::string` cùng `stringstream` và bảng mã **ASCII** giúp xử lý tách từ, chuyển đổi số ↔ chuỗi và biến đổi ký tự HOA/thường cực kỳ ngắn gọn trong C++.",
    keyPoints: [
      "**Bảng mã ASCII cần nhớ:** `'0'..'9'` = `48..57`, `'A'..'Z'` = `65..90`, `'a'..'z'` = `97..122` (chữ thường lớn hơn chữ hoa đúng **32**). Đổi ký tự số sang số: `int d = c - '0';`.",
      "**Tách từ tự động bỏ khoảng trắng thừa:** `stringstream ss(line); string word; while (ss >> word) { ... }`.",
      "**Cắt & tìm chuỗi con:** `s.substr(pos, len)` cắt từ vị trí `pos` độ dài `len`; `s.find(sub) != string::npos` kiểm tra có chứa chuỗi con `sub`.",
      "**Số ↔ Chuỗi:** `stoi(s)` (`int`), `stoll(s)` (`long long`), `to_string(x)` (số sang `string`).",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string line = "   Hoc   C++   tai   CODELAB   ";
    stringstream ss(line);
    string word;
    int count = 0;
    while (ss >> word) {
        count++;
        cout << word << " | ";
    }
    cout << "\\nTong so tu: " << count << "\\n"; // 4
    return 0;
}`,
    mistakes: [
      "Nhầm tham số thứ 2 của `s.substr(pos, len)` là vị trí kết thúc — thực tế đó là **độ dài** đoạn cần cắt!",
      "Dùng `stoi` cho số có hơn 10 chữ số sẽ văng `std::out_of_range` — hãy dùng `stoll`.",
    ],
    practice: {
      prompt: "Nhập một dòng văn bản, đếm số từ, số chữ số và in ra từ dài nhất trong câu.",
      hint: "Dùng `getline(cin, line)` + `stringstream ss(line)` để duyệt từng từ, so sánh `word.size()`.",
    },
  },

  // ===================== THUẬT TOÁN & CTDL CHUYÊN SÂU =====================
  {
    id: "algo-dijkstra",
    title: "Thuật toán Dijkstra — Tìm đường đi ngắn nhất có trọng số không âm",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 10,
    primaryTerms: ["dijkstra", "duong di ngan nhat", "shortest path", "bellman ford", "floyd warshall", "floyd"],
    secondaryTerms: ["do thi", "trong so", "priority_queue", "graph"],
    summary:
      "**Dijkstra** tìm đường đi ngắn nhất từ 1 đỉnh nguồn `S` tới mọi đỉnh khác trên đồ thị **có trọng số không âm (`w >= 0`)** với độ phức tạp **`O((V + E) log V)`** bằng Min-Heap (`priority_queue`).",
    keyPoints: [
      "**Khi nào chọn thuật toán đường đi ngắn nhất nào?**",
      "- Đồ thị **không trọng số** (mọi cạnh = 1): dùng **BFS** (`O(V + E)`).",
      "- Đồ thị **trọng số >= 0**: dùng **Dijkstra** (`O((V + E) log V)`).",
      "- Đồ thị có **cạnh trọng số âm**: dùng **Bellman-Ford** (`O(V·E)`).",
      "- Cần khoảng cách giữa **mọi cặp đỉnh** (`N <= 400`): dùng **Floyd-Warshall** (`O(N³)`).",
      "**Cốt lõi Dijkstra:** Luôn lấy ra đỉnh `u` có `dist[u]` nhỏ nhất hiện tại; nếu `d > dist[u]` thì bỏ qua (lazy deletion), rồi thư giãn (`relax`) các cạnh kề `(v, w)`.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;
using pii = pair<long long, int>; // {dist, node}

int main() {
    int n = 4;
    vector<vector<pair<int, int>>> adj(n + 1);
    adj[1].push_back({2, 4}); adj[1].push_back({3, 1});
    adj[3].push_back({2, 2}); adj[2].push_back({4, 1});

    const long long INF = 1e18;
    vector<long long> dist(n + 1, INF);
    priority_queue<pii, vector<pii>, greater<pii>> pq;
    dist[1] = 0; pq.push({0, 1});

    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue; // QUAN TRỌNG: bỏ qua bản ghi cũ!
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    cout << "Khoang cach 1 -> 4: " << dist[4] << "\\n"; // 4 (1->3->2->4)
    return 0;
}`,
    mistakes: [
      "Quên dòng `if (d > dist[u]) continue;` làm chương trình có thể chậm lên `O(V²)` (TLE) trên đồ thị dày!",
      "Dùng Dijkstra khi đồ thị có cạnh trọng số âm sẽ cho kết quả **SAI** — phải dùng Bellman-Ford.",
    ],
    practice: {
      prompt: "Mở rộng code Dijkstra trên để truy vết và in ra chính xác đường đi ngắn nhất từ đỉnh `1` đến đỉnh `N`.",
      hint: "Lưu thêm mảng `parent[v] = u` mỗi khi cập nhật `dist[v]`, sau đó đi ngược từ `N` về `1` rồi `reverse`.",
    },
  },
  {
    id: "algo-dsu-mst",
    title: "DSU (Union-Find) & Cây khung nhỏ nhất Kruskal (MST)",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 10,
    primaryTerms: ["dsu", "union find", "disjoint set", "cay khung nho nhat", "kruskal", "prim", "mst", "thanh phan lien thong"],
    secondaryTerms: ["do thi", "path compression", "union by size", "gop tap hop"],
    summary:
      "**DSU (Disjoint Set Union)** quản lý các tập hợp rời nhau với 2 thao tác gần như **`O(1)`** (`find` tìm đại diện và `unite` gộp 2 nhóm) — là trái tim của thuật toán **Kruskal tìm Cây khung nhỏ nhất (MST)**.",
    keyPoints: [
      "**2 tối ưu làm DSU siêu nhanh (`O(α(N)) ≈ O(1)`):** Nén đường đi (*Path Compression*: `parent[u] = find(parent[u])`) và Gộp theo kích thước (*Union by Size/Rank*).",
      "**Thuật toán Kruskal (`O(E log E)`):** Sắp xếp tất cả cạnh theo trọng số tăng dần; duyệt từng cạnh `(u, v, w)`, nếu `find(u) != find(v)` thì chọn cạnh vào cây khung và gộp `unite(u, v)`.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

struct DSU {
    vector<int> p, sz;
    DSU(int n) : p(n + 1), sz(n + 1, 1) { iota(p.begin(), p.end(), 0); }
    int find(int u) { return p[u] == u ? u : p[u] = find(p[u]); }
    bool unite(int u, int v) {
        u = find(u); v = find(v);
        if (u == v) return false;
        if (sz[u] < sz[v]) swap(u, v);
        p[v] = u; sz[u] += sz[v];
        return true;
    }
};

int main() {
    DSU dsu(5);
    dsu.unite(1, 2); dsu.unite(2, 3);
    cout << (dsu.find(1) == dsu.find(3) ? "Cung nhom" : "Khac nhom") << "\\n";
    return 0;
}`,
    mistakes: [
      "Quên khởi tạo `p[i] = i` ban đầu khiến `find()` lặp vô hạn.",
      "So sánh `p[u] == p[v]` thay vì `find(u) == find(v)` — `p[u]` có thể chưa cập nhật về gốc cao nhất!",
    ],
    practice: {
      prompt: "Cho `N` thành phố và `M` con đường có chi phí xây dựng. Dùng Kruskal + DSU tìm tổng chi phí nhỏ nhất để kết nối tất cả thành phố.",
      hint: "Đếm số cạnh đã chọn; nếu cuối cùng số cạnh chọn < `N - 1` nghĩa là đồ thị không liên thông!",
    },
  },
  {
    id: "algo-topo-cycle",
    title: "Sắp xếp Tô-pô (Topological Sort) & Phát hiện chu trình đồ thị",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 10,
    primaryTerms: ["topological sort", "topo sort", "sap xep topo", "phat hien chu trinh", "dag", "kahn", "chu trinh do thi"],
    secondaryTerms: ["do thi co huong", "bac vao", "indegree", "bfs", "dfs"],
    summary:
      "**Topological Sort** sắp xếp các đỉnh của đồ thị có hướng không chu trình (**DAG**) sao cho mọi cạnh `u → v` đều có `u` đứng trước `v` (ví dụ: xếp thứ tự học môn tiên quyết).",
    keyPoints: [
      "**Thuật toán Kahn (BFS theo bậc vào `indeg` — dễ code nhất):** Đưa mọi đỉnh có `indeg[u] == 0` vào `queue`; mỗi lần lấy `u` ra, giảm `indeg[v]` của các đỉnh kề và đẩy vào `queue` khi `indeg[v] == 0`.",
      "**Phát hiện chu trình siêu gọn:** Sau khi thuật toán Kahn kết thúc, nếu số đỉnh lấy ra `< N` thì đồ thị chắc chắn **có chu trình**!",
      "**Độ phức tạp:** `O(V + E)`.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n = 4;
    vector<vector<int>> adj(n);
    vector<int> indeg(n, 0);
    auto addEdge = [&](int u, int v) { adj[u].push_back(v); indeg[v]++; };
    addEdge(0, 1); addEdge(0, 2); addEdge(1, 3); addEdge(2, 3);

    queue<int> q;
    for (int i = 0; i < n; i++) if (indeg[i] == 0) q.push(i);
    vector<int> order;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : adj[u]) if (--indeg[v] == 0) q.push(v);
    }
    if ((int)order.size() < n) cout << "Co chu trinh!\\n";
    else { for (int x : order) cout << x << " "; cout << "\\n"; }
    return 0;
}`,
    mistakes: [
      "Nhầm Topo Sort áp dụng được cho đồ thị vô hướng — Topo Sort **chỉ** có nghĩa trên đồ thị **có hướng không chu trình (DAG)**.",
    ],
    practice: {
      prompt: "Có `N` khóa học và `M` điều kiện tiên quyết `(a, b)` (phải học `a` trước `b`). Kiểm tra xem có thể hoàn thành tất cả khóa học hay không.",
      hint: "Chạy Kahn's Algorithm và trả lời `YES` nếu `order.size() == N`, ngược lại `NO`.",
    },
  },
  {
    id: "algo-segtree-bit",
    title: "Segment Tree (Cây phân đoạn) & Fenwick Tree (BIT)",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 10,
    primaryTerms: ["segment tree", "cay phan doan", "fenwick tree", "binary indexed tree", "bit", "truy van doan", "range query"],
    secondaryTerms: ["lazy propagation", "cap nhat diem", "o(log n)", "rmq"],
    summary:
      "Khi mảng vừa bị **cập nhật giá trị liên tục** vừa phải **truy vấn tổng / min / max trên đoạn `[L, R]`**, Prefix Sum bị chậm (`O(N)` mỗi lần sửa). **Segment Tree** và **Fenwick Tree (BIT)** xử lý cả hai thao tác chỉ trong **`O(log N)`**!",
    keyPoints: [
      "**Fenwick Tree (BIT):** Code cực ngắn (~10 dòng), dùng phép `i += i & -i` và `i -= i & -i` cho truy vấn tổng đoạn + cập nhật điểm; bộ nhớ đúng `N`.",
      "**Segment Tree:** Linh hoạt hơn — tính được cả **Min, Max, GCD, Tổng** trên đoạn và hỗ trợ cập nhật cả đoạn `[L, R]` bằng kỹ thuật **Lazy Propagation**; mảng cây cần kích thước `4 * N`.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

struct Fenwick {
    int n; vector<long long> bit;
    Fenwick(int n) : n(n), bit(n + 1, 0) {}
    void add(int i, long long delta) {
        for (; i <= n; i += i & -i) bit[i] += delta;
    }
    long long sum(int i) {
        long long s = 0;
        for (; i > 0; i -= i & -i) s += bit[i];
        return s;
    }
    long long rangeSum(int l, int r) { return sum(r) - sum(l - 1); }
};

int main() {
    Fenwick fw(5);
    vector<int> a = {0, 2, 5, 1, 4, 3}; // 1-indexed
    for (int i = 1; i <= 5; i++) fw.add(i, a[i]);
    cout << "Tong [2..4] = " << fw.rangeSum(2, 4) << "\\n"; // 10
    fw.add(3, 9); // a[3] tăng thêm 9
    cout << "Sau cap nhat [2..4] = " << fw.rangeSum(2, 4) << "\\n"; // 19
    return 0;
}`,
    mistakes: [
      "Truyền chỉ số `0` vào Fenwick Tree (`for (; i > 0; i -= i & -i)` hoặc `i += i & -i` với `i = 0` sẽ **lặp vô hạn**!). BIT luôn đánh chỉ số từ **1**.",
      "Cấp phát mảng Segment Tree chỉ `2 * N` thay vì `4 * N` dễ gây tràn mảng khi `N` không phải lũy thừa của 2.",
    ],
    practice: {
      prompt: "Viết Segment Tree trả lời truy vấn tìm giá trị nhỏ nhất trên đoạn `[L, R]` và cập nhật `a[pos] = val`.",
      hint: "Nút `id` quản lý `[l, r]`, con trái `2*id` quản lý `[l, mid]`, con phải `2*id+1` quản lý `[mid+1, r]`, `tree[id] = min(tree[2*id], tree[2*id+1])`.",
    },
  },
  {
    id: "algo-dp-knapsack",
    title: "Quy hoạch động Cái túi (0/1 Knapsack) & Đổi tiền (Coin Change)",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 10,
    primaryTerms: ["knapsack", "cai tui", "bai toan cai tui", "ba lo", "coin change", "doi tien", "dp cai tui"],
    secondaryTerms: ["quy hoach dong", "dp", "trong luong", "gia tri lon nhat"],
    summary:
      "**0/1 Knapsack** cho `N` đồ vật (trọng lượng `w[i]`, giá trị `v[i]`) và sức chứa tối đa `W`: mỗi vật chọn **0 hoặc 1 lần** sao cho tổng giá trị lớn nhất. Dùng mảng 1 chiều `dp[j]` giúp tốn chỉ `O(W)` bộ nhớ!",
    keyPoints: [
      "**Trạng thái:** `dp[j]` = tổng giá trị lớn nhất đạt được với sức chứa tối đa `j`.",
      "**Công thức chuyển trạng thái (0/1 Knapsack):** Duyệt `j` **GIẢM DẦN** từ `W` về `w[i]`: `dp[j] = max(dp[j], dp[j - w[i]] + v[i]);`.",
      "**Unbounded Knapsack / Coin Change (được chọn lặp vô hạn):** Chỉ cần đổi chiều duyệt `j` **TĂNG DẦN** từ `w[i]` đến `W`!",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int W = 7;
    vector<int> w = {1, 3, 4, 5};
    vector<int> v = {1, 4, 5, 7};
    vector<long long> dp(W + 1, 0);

    for (int i = 0; i < (int)w.size(); i++) {
        for (int j = W; j >= w[i]; j--) { // duyệt NGƯỢC cho 0/1 Knapsack!
            dp[j] = max(dp[j], dp[j - w[i]] + v[i]);
        }
    }
    cout << "Gia tri lon nhat: " << dp[W] << "\\n"; // 9 (vật 3+4)
    return 0;
}`,
    mistakes: [
      "Duyệt `j` tăng dần trong mảng 1D cho bài **0/1 Knapsack** khiến cùng 1 đồ vật bị chọn nhiều lần!",
    ],
    practice: {
      prompt: "Cho các mệnh giá xu `{1, 3, 4}` và số tiền `S = 6`. Dùng DP tìm số lượng đồng xu ít nhất để tạo đúng tổng `S`.",
      hint: "Khởi tạo `dp[0] = 0`, `dp[1..S] = INF`; với mỗi đồng xu `c`, duyệt tăng dần `j = c..S`: `dp[j] = min(dp[j], dp[j - c] + 1)`.",
    },
  },
  {
    id: "algo-dp-lis-lcs",
    title: "Dãy con tăng dài nhất (LIS) & Xâu con chung dài nhất (LCS)",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 10,
    primaryTerms: ["lis", "lcs", "day con tang dai nhat", "xau con chung dai nhat", "longest increasing subsequence", "longest common subsequence"],
    secondaryTerms: ["quy hoach dong", "dp", "lower_bound"],
    summary:
      "**LIS** tìm độ dài dãy con tăng nghiêm ngặt dài nhất (`O(N log N)` với `lower_bound`), còn **LCS** tìm độ dài xâu con chung dài nhất giữa hai chuỗi `A, B` (`O(N·M)` bằng bảng DP 2 chiều).",
    keyPoints: [
      "**LIS tối ưu `O(N log N)`:** Duy trì mảng `tails` trong đó `tails[k]` là phần tử kết thúc nhỏ nhất của một dãy con tăng độ dài `k + 1`. Với mỗi `x`, tìm `it = lower_bound(tails.begin(), tails.end(), x)` để thay thế hoặc `push_back`.",
      "**LCS `O(N·M)`:** Nếu `A[i-1] == B[j-1]` thì `dp[i][j] = dp[i-1][j-1] + 1`, ngược lại `dp[i][j] = max(dp[i-1][j], dp[i][j-1])`.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<int> a = {10, 9, 2, 5, 3, 7, 101, 18};
    vector<int> tails;
    for (int x : a) {
        auto it = lower_bound(tails.begin(), tails.end(), x);
        if (it == tails.end()) tails.push_back(x);
        else *it = x;
    }
    cout << "Do dai LIS: " << tails.size() << "\\n"; // 4 (2, 3, 7, 18)
    return 0;
}`,
    mistakes: [
      "Nhầm *dãy con* (**subsequence** — không cần liên tiếp) với *đoạn con* (**subarray/substring** — bắt buộc liên tiếp).",
      "Nếu bài yêu cầu dãy **không giảm** (`<=`) thay vì tăng nghiêm ngặt (`<`), phải đổi `lower_bound` sang `upper_bound`!",
    ],
    practice: {
      prompt: "Cho 2 xâu `A = \"ABCBDAB\"` và `B = \"BDCABA\"`. Viết hàm DP tìm độ dài LCS (đáp án là 4: `BCBA` hoặc `BDAB`).",
      hint: "Tạo `vector<vector<int>> dp(n+1, vector<int>(m+1, 0))` và điền từ `i = 1..n`, `j = 1..m`.",
    },
  },
  {
    id: "algo-modular-binpow",
    title: "Lũy thừa nhị phân (Binary Exponentiation) & Toán Modulo 10⁹+7",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 10,
    primaryTerms: ["luy thua nhi phan", "binpow", "binary exponentiation", "modulo", "nghich dao modulo", "fermat nho", "a^b mod m", "10^9+7", "to hop mod"],
    secondaryTerms: ["luy thua nhanh", "chia du", "so hoc dong du"],
    summary:
      "**Lũy thừa nhị phân** tính `a^b mod m` chỉ trong **`O(log b)`** bước (kể cả khi `b = 10¹⁸`!) dựa trên chia đôi số mũ: `a^b = (a^(b/2))²` nếu `b` chẵn.",
    keyPoints: [
      "**Quy tắc Modulo (`MOD = 1000000007` là số nguyên tố):**",
      "- Cộng: `(a + b) % MOD`; Nhân: `(a % MOD) * (b % MOD) % MOD` (luôn dùng `long long`!).",
      "- Trừ (tránh số âm!): `((a - b) % MOD + MOD) % MOD`.",
      "- **Chia modulo (Định lý Fermat nhỏ):** Với `MOD` nguyên tố, `(a / b) % MOD = a * binpow(b, MOD - 2, MOD) % MOD`!",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1e9 + 7;

long long binpow(long long a, long long b, long long m = MOD) {
    long long res = 1;
    a %= m;
    while (b > 0) {
        if (b & 1) res = (res * a) % m;
        a = (a * a) % m;
        b >>= 1;
    }
    return res;
}

int main() {
    cout << "2^100 mod (1e9+7) = " << binpow(2, 100) << "\\n";
    return 0;
}`,
    mistakes: [
      "Dùng `pow(a, b)` của `<cmath>` cho số nguyên lớn sẽ sai hoàn toàn vì `double` mất độ chính xác sau 15 chữ số!",
      "Quên ép `(a - b) % MOD + MOD` khiến phép trừ trong C++ ra số âm.",
    ],
    practice: {
      prompt: "Tiền xử lý mảng giai thừa `fact[i] % MOD` và dùng nghịch đảo modulo để trả lời nhiều truy vấn tính `C(n, k) % (10⁹ + 7)` trong `O(1)` mỗi truy vấn.",
      hint: "`C(n, k) = fact[n] * invFact[k] % MOD * invFact[n - k] % MOD`, với `invFact[n] = binpow(fact[n], MOD - 2)`.",
    },
  },
  {
    id: "algo-sorting-classic",
    title: "Các thuật toán Sắp xếp kinh điển (Bubble, Selection, Insertion, Merge, Quick Sort)",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 8,
    primaryTerms: ["bubble sort", "selection sort", "insertion sort", "merge sort", "quick sort", "counting sort", "sap xep noi bot", "sap xep chon", "sap xep chen", "sap xep tron", "sap xep nhanh"],
    secondaryTerms: ["thuat toan sap xep", "dem nghich the", "do phuc tap sap xep"],
    summary:
      "Hiểu các thuật toán sắp xếp nền tảng giúp bạn nắm vững tư duy **Chia để trị (Divide & Conquer)**, tối ưu độ phức tạp và vượt qua các câu hỏi thi đại học / phỏng vấn.",
    keyPoints: [
      "**Nhóm cơ bản `O(N²)` (dùng khi `N <= 1000`):** *Bubble Sort* (nổi bọt), *Selection Sort* (chọn nhỏ nhất đặt đầu), *Insertion Sort* (chèn — rất nhanh `O(N)` nếu mảng gần như đã sắp xếp!).",
      "**Nhóm hiệu năng cao `O(N log N)`:** *Merge Sort* (chia đôi rồi trộn — **ổn định**, luôn `O(N log N)` kể cả xấu nhất, còn dùng để đếm số cặp nghịch thế) và *Quick Sort* (chọn pivot phân hoạch — rất nhanh trung bình nhưng xấu nhất `O(N²)` nếu pivot kém).",
      "**Nhóm tuyến tính `O(N + K)`:** *Counting Sort* / *Radix Sort* khi giá trị phần tử nhỏ (vd: `0..10^6`).",
      "**Trong thực tế thi đấu C++:** Luôn dùng `std::sort` (Introsort `O(N log N)`) hoặc `std::stable_sort` (giữ nguyên thứ tự phần tử bằng nhau).",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

void mergeSort(vector<int> &a, int l, int r) {
    if (l >= r) return;
    int m = l + (r - l) / 2;
    mergeSort(a, l, m);
    mergeSort(a, m + 1, r);
    vector<int> tmp;
    int i = l, j = m + 1;
    while (i <= m && j <= r) tmp.push_back(a[i] <= a[j] ? a[i++] : a[j++]);
    while (i <= m) tmp.push_back(a[i++]);
    while (j <= r) tmp.push_back(a[j++]);
    for (int k = 0; k < (int)tmp.size(); k++) a[l + k] = tmp[k];
}

int main() {
    vector<int> a = {5, 2, 9, 1, 5, 6};
    mergeSort(a, 0, (int)a.size() - 1);
    for (int x : a) cout << x << " ";
    return 0;
}`,
    mistakes: [
      "Chọn phần tử đầu tiên làm pivot trong Quick Sort khi mảng đã sắp xếp sẵn → rơi vào trường hợp xấu nhất `O(N²)` (TLE).",
    ],
    practice: {
      prompt: "Sửa hàm `mergeSort` trên để đồng thời đếm số cặp nghịch thế (`i < j` nhưng `a[i] > a[j]`).",
      hint: "Mỗi khi chọn `a[j]` thay vì `a[i]` (tức `a[j] < a[i]`), cộng thêm `(m - i + 1)` vào biến đếm `long long inv`!",
    },
  },
  {
    id: "algo-trie",
    title: "Cây tiền tố (Trie) — Tra cứu từ điển & Autocomplete",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 10,
    primaryTerms: ["trie", "cay tien to", "prefix tree", "autocomplete", "tu dien trie"],
    secondaryTerms: ["chuoi", "ctdl", "dem tien to"],
    summary:
      "**Trie (Prefix Tree)** là cấu trúc cây lưu tập hợp các chuỗi theo từng ký tự: thêm và tìm một chuỗi độ dài `L` chỉ mất **`O(L)`** (không phụ thuộc số lượng chuỗi trong từ điển!).",
    keyPoints: [
      "Mỗi nút chứa mảng con 26 nhánh (`'a'..'z'`), biến `cntPrefix` (số chuỗi đi qua tiền tố này) và `cntEnd` (số chuỗi kết thúc tại nút này).",
      "**Ứng dụng:** Gợi ý tìm kiếm (Autocomplete), kiểm tra chính tả, đếm số chuỗi bắt đầu bằng tiền tố `P`, và Binary Trie tìm cặp số có XOR lớn nhất (`O(N · 30)`).",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

struct TrieNode {
    int nxt[26]{};
    int endCnt = 0, prefixCnt = 0;
};

struct Trie {
    vector<TrieNode> tr = {TrieNode()};
    void insert(const string &s) {
        int u = 0;
        for (char ch : s) {
            int c = ch - 'a';
            if (!tr[u].nxt[c]) { tr[u].nxt[c] = tr.size(); tr.emplace_back(); }
            u = tr[u].nxt[c];
            tr[u].prefixCnt++;
        }
        tr[u].endCnt++;
    }
    int countPrefix(const string &p) {
        int u = 0;
        for (char ch : p) {
            int c = ch - 'a';
            if (!tr[u].nxt[c]) return 0;
            u = tr[u].nxt[c];
        }
        return tr[u].prefixCnt;
    }
};

int main() {
    Trie t;
    t.insert("code"); t.insert("codelab"); t.insert("cpp");
    cout << "So tu bat dau bang 'cod': " << t.countPrefix("cod") << "\\n"; // 2
    return 0;
}`,
    mistakes: [
      "Dùng con trỏ `new TrieNode()` hàng triệu lần gây tốn RAM và chậm hơn dùng `vector<TrieNode>` (cấp phát mảng tĩnh/vector).",
    ],
    practice: {
      prompt: "Thêm hàm `bool search(const string &s)` vào struct `Trie` trên để kiểm tra từ `s` có tồn tại trọn vẹn trong từ điển không.",
      hint: "Đi theo các ký tự của `s` và cuối cùng trả về `tr[u].endCnt > 0`.",
    },
  },
  {
    id: "algo-string-kmp-hash",
    title: "Tìm kiếm chuỗi KMP (Prefix Function), Rolling Hash & Anagram",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 9,
    primaryTerms: ["kmp", "knuth morris pratt", "prefix function", "rolling hash", "hash xau", "anagram", "tim chuoi con"],
    secondaryTerms: ["chuoi", "pattern matching", "string matching"],
    summary:
      "Thay vì so khớp từng vị trí tốn `O(N·M)`, **KMP** và **Rolling Hash** tìm tất cả vị trí xuất hiện của xâu mẫu `P` trong văn bản `T` chỉ trong **`O(N + M)`**!",
    keyPoints: [
      "**KMP (mảng `pi`):** `pi[i]` là độ dài tiền tố thực sự dài nhất của `s[0..i]` đồng thời là hậu tố của nó. Khi không khớp, nhảy về `j = pi[j - 1]` thay vì quay lại đầu!",
      "**Rolling Hash:** Biểu diễn chuỗi như số hệ cơ số `B = 31` (mod `10^9+7`), so sánh 2 đoạn con bất kỳ trong `O(1)` sau tiền xử lý `O(N)`.",
      "**Kiểm tra Anagram (2 chuỗi đảo vị trí ký tự):** Đếm tần suất 26 chữ cái bằng mảng `cnt[26]` trong `O(N)` (hoặc `sort` 2 chuỗi `O(N log N)` rồi so sánh `==`).",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

vector<int> prefixFunction(const string &s) {
    int n = s.size();
    vector<int> pi(n, 0);
    for (int i = 1; i < n; i++) {
        int j = pi[i - 1];
        while (j > 0 && s[i] != s[j]) j = pi[j - 1];
        if (s[i] == s[j]) j++;
        pi[i] = j;
    }
    return pi;
}

int main() {
    string text = "ababcabcabababd", pat = "ababd";
    string combined = pat + "#" + text;
    auto pi = prefixFunction(combined);
    for (int i = pat.size() + 1; i < (int)combined.size(); i++) {
        if (pi[i] == (int)pat.size())
            cout << "Tim thay tai vi tri: " << (i - 2 * pat.size()) << "\\n";
    }
    return 0;
}`,
    mistakes: [
      "Khi dùng Rolling Hash với 1 modulo duy nhất ở các bài thi lớn có thể bị test anti-hash (đụng độ) — nên dùng Double Hash (2 modulo khác nhau).",
    ],
    practice: {
      prompt: "Viết hàm `bool isAnagram(string a, string b)` kiểm tra 2 chuỗi chữ thường có phải anagram của nhau không trong `O(N)`.",
      hint: "Nếu `a.size() != b.size()` trả về `false`; tăng `cnt[c - 'a']++` cho `a`, giảm `--` cho `b`, rồi kiểm tra mọi `cnt[i] == 0`.",
    },
  },
  {
    id: "algo-nqueens-maze",
    title: "Quay lui kinh điển: N Quân hậu (N-Queens) & Mê cung (Grid DFS)",
    category: "Thuật toán",
    language: "cpp",
    specificityBoost: 10,
    primaryTerms: ["n queens", "n quan hau", "8 quan hau", "me cung", "rat in a maze", "duong di me cung", "to mau loang", "flood fill"],
    secondaryTerms: ["quay lui", "backtracking", "dfs tren luoi", "dx dy"],
    summary:
      "**N-Queens** đặt `N` quân hậu lên bàn cờ `N × N` sao cho không có 2 quân nào ăn nhau (cùng hàng, cột hoặc 2 đường chéo). **Mê cung / Loang (Flood Fill)** dùng DFS/BFS 4 hướng `dx, dy` trên lưới 2D.",
    keyPoints: [
      "**Đánh dấu 3 mảng `O(1)` cho N-Queens:** `col[c]`, đường chéo phụ `diag1[r + c]` và đường chéo chính `diag2[r - c + n]`.",
      "**Nguyên tắc Quay lui (Backtracking):** *Chọn trạng thái → Đệ quy hàng tiếp theo → Hoàn tác (unmark) để thử nhánh khác*.",
      "**Tìm đường ngắn nhất trong mê cung:** Dùng **BFS** (không phải DFS!) để bước đầu tiên chạm đích luôn có ít bước nhất.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int n = 8, solutions = 0;
bool col[20], d1[40], d2[40];

void solve(int r) {
    if (r == n) { solutions++; return; }
    for (int c = 0; c < n; c++) {
        if (col[c] || d1[r + c] || d2[r - c + n]) continue;
        col[c] = d1[r + c] = d2[r - c + n] = true;
        solve(r + 1);
        col[c] = d1[r + c] = d2[r - c + n] = false; // Hoàn tác!
    }
}

int main() {
    solve(0);
    cout << "So cach dat " << n << " quan hau: " << solutions << "\\n"; // 92
    return 0;
}`,
    mistakes: [
      "Quên hoàn tác đánh dấu (`false`) sau khi quay lui về từ lời gọi đệ quy.",
      "Dùng chỉ số âm `d2[r - c]` mà quên cộng bù `+ n` gây truy cập ngoài biên mảng!",
    ],
    practice: {
      prompt: "Cho lưới `R × C` gồm `1` (đất liền) và `0` (nước). Dùng DFS/BFS đếm số hòn đảo (thành phần liên thông 4 hướng).",
      hint: "Mỗi khi gặp ô `'1'` chưa thăm, tăng `islands++` rồi loang DFS/BFS đánh dấu toàn bộ ô `'1'` kề nó thành đã thăm.",
    },
  },

  // ===================== BÀI TOÁN LẬP TRÌNH C++ KINH ĐIỂN =====================
  {
    id: "prob-leap-year",
    title: "Bài toán: Kiểm tra Năm nhuận & Số ngày trong tháng",
    category: "C++ Cơ bản",
    language: "cpp",
    specificityBoost: 12,
    primaryTerms: ["nam nhuan", "kiem tra nam nhuan", "so ngay trong thang", "leap year", "thang 2 co bao nhieu ngay"],
    secondaryTerms: ["if else", "switch case", "chia het cho 4", "400"],
    summary:
      "Một năm dương lịch `y` là **năm nhuận** khi: **(chia hết cho 400)** HOẶC **(chia hết cho 4 VÀ KHÔNG chia hết cho 100)**.",
    keyPoints: [
      "**Điều kiện chuẩn xác:** `bool isLeap = (y % 400 == 0) || (y % 4 == 0 && y % 100 != 0);`.",
      "**Ví dụ hay bẫy:** Năm `2000` **là** năm nhuận (chia hết 400), nhưng năm `1900` hay `2100` **KHÔNG** nhuận (chia hết 100 nhưng không chia hết 400!).",
      "**Số ngày trong tháng:** Tháng `1, 3, 5, 7, 8, 10, 12` có **31 ngày**; `4, 6, 9, 11` có **30 ngày**; tháng `2` có **29 ngày** nếu nhuận, ngược lại **28 ngày**.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

bool isLeapYear(int y) {
    return (y % 400 == 0) || (y % 4 == 0 && y % 100 != 0);
}

int daysInMonth(int m, int y) {
    if (m == 2) return isLeapYear(y) ? 29 : 28;
    if (m == 4 || m == 6 || m == 9 || m == 11) return 30;
    return 31;
}

int main() {
    int m, y;
    if (cin >> m >> y) {
        if (m < 1 || m > 12 || y <= 0) cout << "INVALID\\n";
        else cout << daysInMonth(m, y) << "\\n";
    }
    return 0;
}`,
    mistakes: [
      "Chỉ kiểm tra `y % 4 == 0` mà quên loại trừ các năm tròn thế kỷ không chia hết 400 như `1900`!",
    ],
    practice: {
      prompt: "Nhập ngày `d`, tháng `m`, năm `y`. Kiểm tra ngày đó có hợp lệ không và in ra ngày kế tiếp (`tomorrow`).",
      hint: "Tăng `d++`; nếu `d > daysInMonth(m, y)` thì đặt `d = 1, m++`; nếu `m > 12` thì đặt `m = 1, y++`.",
    },
  },
  {
    id: "prob-factorial-series",
    title: "Bài toán: Tính Giai thừa n! & Các bài tính Tổng dãy số trong C++",
    category: "C++ Cơ bản",
    language: "cpp",
    specificityBoost: 12,
    primaryTerms: ["giai thua", "tinh giai thua", "tong day so", "tong 1 den n", "tong phan so", "tong giai thua", "tong binh phuong", "n!"],
    secondaryTerms: ["vong lap", "long long", "for", "cong thuc gauss"],
    summary:
      "Tính giai thừa `n! = 1 × 2 × ... × n` và các tổng dãy số là nhóm bài luyện vòng lặp và chọn kiểu dữ liệu cực kỳ quan trọng.",
    keyPoints: [
      "**Tràn số của giai thừa:** `13!` đã tràn `int` (> 2.14 tỷ); `long long` lưu chính xác tới **`20! = 2,432,902,008,176,640,000`** (với `n > 20` cần BigInt hoặc Modulo).",
      "**Tổng `1 + 2 + ... + n` nhanh `O(1)` (Gauss):** `n * (n + 1) / 2` — lưu ý dùng `long long` để tránh tràn khi `n = 10^9`!",
      "**Tổng phân số `1 + 1/2 + ... + 1/n`:** Phải viết **`1.0 / i`** (không phải `1 / i` vì chia nguyên ra `0`!), in làm tròn bằng `fixed << setprecision(2)`.",
      "**Tổng `1! + 2! + ... + n!` trong `O(N)`:** Cộng dồn `curFact *= i; sum += curFact;` chỉ cần **1 vòng lặp** duy nhất.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;

    long long fact = 1, sumFact = 0;
    double harmonic = 0.0;
    for (int i = 1; i <= n; i++) {
        fact *= i;
        sumFact += fact;
        harmonic += 1.0 / i;
    }
    cout << n << "! = " << fact << "\\n";
    cout << "1! + ... + n! = " << sumFact << "\\n";
    cout << "1 + 1/2 + ... + 1/n = " << fixed << setprecision(4) << harmonic << "\\n";
    return 0;
}`,
    mistakes: [
      "Khởi tạo biến tích `fact = 0` thay vì `fact = 1` khiến nhân bao nhiêu cũng ra `0`!",
      "Viết `harmonic += 1 / i;` (chia 2 số nguyên) khiến mọi số hạng từ `i = 2` trở đi đều bằng `0`.",
    ],
    practice: {
      prompt: "Tính tổng đan dấu `S = -1 + 2 - 3 + 4 - ... + (-1)^n × n` cho `n <= 10¹⁵` trong `O(1)`.",
      hint: "Gom từng cặp `(-1+2) + (-3+4) + ...`: nếu `n` chẵn kết quả là `n / 2`, nếu `n` lẻ kết quả là `-(n + 1) / 2`!",
    },
  },
  {
    id: "prob-digit-sum-count",
    title: "Bài toán: Tách chữ số, Tổng chữ số, Đếm chữ số & Chữ số lớn nhất",
    category: "C++ Cơ bản",
    language: "cpp",
    specificityBoost: 12,
    primaryTerms: ["tong chu so", "tong cac chu so", "dem chu so", "tach chu so", "chu so lon nhat", "chu so chan le"],
    secondaryTerms: ["chia lay du", "while", "% 10", "/ 10"],
    summary:
      "Kỹ thuật lấy từng chữ số từ phải sang trái bằng **`n % 10`** (lấy chữ số hàng đơn vị) và **`n /= 10`** (bỏ chữ số cuối) giải gọn hầu hết mọi bài toán về chữ số trong `O(log₁₀ N)`.",
    keyPoints: [
      "**Xử lý số âm & số `0`:** Lấy `n = llabs(n)` nếu đề cho số âm; riêng `n == 0` có **1 chữ số** (nên dùng `do { ... } while (n > 0);` để `n = 0` không bị đếm thành 0 chữ số!).",
      "**Khi số cực lớn (tới 1000 chữ số):** Đọc số vào dạng `string s` rồi duyệt từng ký tự `int d = c - '0';`!",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;
    n = llabs(n);

    int countDigits = 0, sumDigits = 0, maxDigit = 0;
    do {
        int d = n % 10;
        countDigits++;
        sumDigits += d;
        maxDigit = max(maxDigit, d);
        n /= 10;
    } while (n > 0);

    cout << "So chu so: " << countDigits << "\\n";
    cout << "Tong chu so: " << sumDigits << "\\n";
    cout << "Chu so lon nhat: " << maxDigit << "\\n";
    return 0;
}`,
    mistakes: [
      "Dùng `while (n > 0)` khiến khi nhập `n = 0`, số chữ số bị ra `0` thay vì `1`.",
      "Làm mất giá trị gốc của `n` khi cần dùng lại sau vòng lặp (hãy sao chép ra `long long tmp = n;`).",
    ],
    practice: {
      prompt: "Kiểm tra một số nguyên dương `n` có các chữ số tăng dần từ trái sang phải hay không (ví dụ `1359` → YES, `154` → NO).",
      hint: "So sánh chữ số cuối hiện tại với chữ số trước đó (`prev = 10`); nếu `d >= prev` thì sai ngay.",
    },
  },
  {
    id: "prob-array-ops",
    title: "Bài toán Mảng: Lớn thứ 2, Chèn/Xóa phần tử, Xoay mảng & Gộp 2 mảng",
    category: "C++ Cơ bản",
    language: "cpp",
    specificityBoost: 11,
    primaryTerms: ["lon thu 2", "lon thu hai", "second largest", "xoa phan tu trong mang", "chen phan tu vao mang", "xoay mang", "rotate array", "gop 2 mang", "tim max mang"],
    secondaryTerms: ["mang", "vector", "phan tu lon nhat", "nho thu 2"],
    summary:
      "Các thao tác cơ bản trên mảng/vector như tìm số lớn thứ 2 (1 vòng duyệt `O(N)`), chèn/xóa phần tử và xoay mảng `k` bước bằng 3 lần `reverse` rất hay gặp trong bài kiểm tra và phỏng vấn.",
    keyPoints: [
      "**Tìm lớn nhất & lớn thứ 2 (phân biệt) trong `O(N)`:** Khởi tạo `max1 = max2 = LLONG_MIN` (KHÔNG khởi tạo `0` kẻo sai với mảng toàn số âm!). Nếu `x > max1` thì `max2 = max1; max1 = x;`, ngược lại nếu `x > max2 && x != max1` thì `max2 = x;`.",
      "**Xoay mảng sang phải `k` bước trong `O(N)` & `O(1)` RAM:** Đặt `k %= n`; `reverse` toàn mảng → `reverse` `k` phần tử đầu → `reverse` `n - k` phần tử cuối!",
      "**Chèn / Xóa trong `vector`:** `a.insert(a.begin() + pos, val);` và `a.erase(a.begin() + pos);`.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<long long> a = {-5, -1, -9, -1, -3};
    long long max1 = LLONG_MIN, max2 = LLONG_MIN;
    for (long long x : a) {
        if (x > max1) { max2 = max1; max1 = x; }
        else if (x > max2 && x != max1) { max2 = x; }
    }
    cout << "Max1 = " << max1 << "\\n";
    if (max2 == LLONG_MIN) cout << "Khong co so lon thu 2 khac biet\\n";
    else cout << "Max2 = " << max2 << "\\n"; // -3
    return 0;
}`,
    mistakes: [
      "Khởi tạo `max1 = 0` làm sai hoàn toàn khi mảng chỉ gồm các số âm (ví dụ `{-5, -1, -9}` sẽ in ra `0`!).",
      "Quên điều kiện `x != max1` khiến mảng `{5, 5, 3}` trả về lớn thứ 2 là `5` thay vì `3`.",
    ],
    practice: {
      prompt: "Cho 2 mảng đã sắp xếp tăng dần độ dài `N` và `M`. Gộp chúng thành 1 mảng tăng dần trong `O(N + M)` bằng kỹ thuật 2 con trỏ.",
      hint: "Dùng chỉ số `i = 0, j = 0`, mỗi bước đẩy `min(a[i], b[j])` vào mảng kết quả rồi đẩy nốt phần dư của mảng còn lại.",
    },
  },
  {
    id: "prob-armstrong-fib",
    title: "Bài toán: Số Fibonacci (Vòng lặp/DP) & Số Armstrong",
    category: "C++ Cơ bản",
    language: "cpp",
    specificityBoost: 11,
    primaryTerms: ["fibonacci", "day fibonacci", "so fibonacci", "armstrong", "so armstrong"],
    secondaryTerms: ["f(n)", "de quy cham", "long long", "vong lap"],
    summary:
      "Dãy **Fibonacci** (`F(0) = 0, F(1) = 1, F(n) = F(n-1) + F(n-2)`) là ví dụ kinh điển để thấy sự khác biệt giữa đệ quy ngây thơ (`O(2^N)` — treo máy ở `n=45`) và vòng lặp/DP (`O(N)` — tức thì tới `n=92` trong `long long`).",
    keyPoints: [
      "**Fibonacci bằng vòng lặp `O(N)` & `O(1)` bộ nhớ:** Chỉ cần 2 biến `a = 0, b = 1`, mỗi bước `c = a + b; a = b; b = c;`.",
      "**Giới hạn `long long`:** `F(92) = 7,540,113,804,746,346,429` vừa khít `long long`; từ `F(93)` trở đi cần `unsigned long long` hoặc Modulo.",
      "**Số Armstrong (tự mãn):** Số có `k` chữ số mà tổng lũy thừa bậc `k` các chữ số bằng chính nó (ví dụ `153 = 1³ + 5³ + 3³`).",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n = 10;
    long long a = 0, b = 1;
    cout << "Day Fibonacci: ";
    for (int i = 0; i <= n; i++) {
        cout << a << " ";
        long long nxt = a + b;
        a = b; b = nxt;
    }
    cout << "\\n";
    return 0;
}`,
    mistakes: [
      "Viết đệ quy `return fib(n-1) + fib(n-2);` không có mảng nhớ (memoization) gây **TLE** ngay khi `n >= 42`!",
    ],
    practice: {
      prompt: "Kiểm tra số nguyên `N` (`0 <= N <= 10^18`) có thuộc dãy Fibonacci hay không.",
      hint: "Sinh lần lượt các số Fibonacci bằng vòng lặp cho tới khi `b >= N` (chỉ mất tối đa 92 vòng lặp!) rồi kiểm tra `a == N || b == N`.",
    },
  },
  {
    id: "prob-student-struct",
    title: "Bài toán kinh điển: Quản lý danh sách Sinh viên bằng struct + vector + sort",
    category: "C++ Cơ bản",
    language: "cpp",
    specificityBoost: 12,
    primaryTerms: ["quan ly sinh vien", "danh sach sinh vien", "struct sinh vien", "sap xep sinh vien", "bai tap struct"],
    secondaryTerms: ["gpa", "getline", "cin.ignore", "vector struct"],
    summary:
      "Quản lý sinh viên là bài thi thực hành C++ phổ biến nhất: kết hợp `struct`, `vector`, xử lý chuỗi có dấu cách (`cin.ignore()` + `getline`), sắp xếp đa tiêu chí và định dạng điểm thập phân.",
    keyPoints: [
      "**Tránh lỗi trôi lệnh nhập tên:** Trước `getline(cin, sv.name)` sau khi đọc số (`cin >> n` hoặc `cin >> sv.gpa`), LUÔN dùng `cin >> ws;` hoặc `cin.ignore();`.",
      "**Sắp xếp bằng Lambda:** `sort(ds.begin(), ds.end(), [](const SinhVien &a, const SinhVien &b) { ... });`.",
      "**In điểm đẹp:** `cout << fixed << setprecision(2) << sv.gpa;`.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

struct SinhVien {
    string ma, ten;
    double gpa;
};

int main() {
    vector<SinhVien> ds = {
        {"SV01", "Nguyen Van A", 3.45},
        {"SV02", "Tran Thi B", 3.85},
        {"SV03", "Le Van C", 3.85}
    };
    sort(ds.begin(), ds.end(), [](const SinhVien &a, const SinhVien &b) {
        if (a.gpa != b.gpa) return a.gpa > b.gpa;
        return a.ma < b.ma;
    });
    for (const auto &sv : ds) {
        cout << sv.ma << " | " << sv.ten << " | "
             << fixed << setprecision(2) << sv.gpa << "\\n";
    }
    return 0;
}`,
    mistakes: [
      "Dùng `cin >> sv.ten` khiến họ tên có khoảng trắng như `Nguyen Van A` bị cắt mất chỉ còn `Nguyen`!",
      "Quên `cin.ignore()` trước `getline` khiến tên sinh viên bị rỗng.",
    ],
    practice: {
      prompt: "Mở rộng chương trình trên để lọc và in ra các sinh viên có `gpa >= 3.2` (loại Giỏi/Xuất sắc) và tính điểm GPA trung bình của cả lớp.",
      hint: "Duyệt `for (const auto &sv : ds)` để cộng `total += sv.gpa` và in những bạn thỏa điều kiện.",
    },
  },
  {
    id: "prob-string-words-palindrome",
    title: "Bài toán Chuỗi: Đảo ngược chuỗi, Chuỗi đối xứng (Palindrome) & Đếm từ",
    category: "C++ Cơ bản",
    language: "cpp",
    specificityBoost: 11,
    primaryTerms: ["chuoi doi xung", "xau doi xung", "palindrome", "dao nguoc chuoi", "dao nguoc xau", "dem so tu", "dem tu trong chuoi"],
    secondaryTerms: ["reverse", "hai con tro", "string", "stringstream"],
    summary:
      "Kiểm tra **xâu đối xứng (Palindrome)** như `\"madam\"`, `\"level\"` dùng 2 con trỏ từ hai đầu (`l = 0, r = n - 1`) chỉ tốn `O(N)` thời gian và `O(1)` bộ nhớ phụ.",
    keyPoints: [
      "**Đảo ngược chuỗi cực gọn:** `reverse(s.begin(), s.end());` (có sẵn trong `<algorithm>`).",
      "**Kiểm tra đối xứng 2 con trỏ:** So sánh `s[l]` với `s[r]` khi `l < r`; nếu lệch 1 cặp thì trả về `false` ngay.",
      "**Đếm số từ an toàn kể cả nhiều dấu cách:** Dùng `stringstream ss(s); while (ss >> w) cnt++;`.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

bool isPalindrome(const string &s) {
    int l = 0, r = (int)s.size() - 1;
    while (l < r) {
        if (s[l] != s[r]) return false;
        l++; r--;
    }
    return true;
}

int main() {
    string s = "racecar";
    cout << s << " -> " << (isPalindrome(s) ? "Doi xung" : "Khong doi xung") << "\\n";
    return 0;
}`,
    mistakes: [
      "Quên xử lý phân biệt chữ HOA/thường nếu đề yêu cầu không phân biệt (`tolower((unsigned char)s[l])`).",
    ],
    practice: {
      prompt: "Nhập một câu, đảo ngược thứ tự các từ trong câu (ví dụ `\"Hoc C++ vui\"` → `\"vui C++ Hoc\"`).",
      hint: "Tách từng từ vào `vector<string> words` bằng `stringstream`, rồi `reverse(words.begin(), words.end())` và in ra!",
    },
  },
  {
    id: "prob-base-conversion-general",
    title: "Chuyển đổi Hệ cơ số tổng quát (Hệ 10 ↔ Nhị phân 2, Bát phân 8, Thập lục phân 16 Hex)",
    category: "C++ Cơ bản",
    language: "cpp",
    specificityBoost: 12,
    primaryTerms: ["he 16", "thap luc phan", "hex", "hexadecimal", "bat phan", "octal", "chuyen doi co so", "doi co so", "he co so"],
    secondaryTerms: ["he 10", "he 2", "nhi phan", "he 8", "digits"],
    summary:
      "Mọi phép đổi từ **hệ thập phân (10)** sang hệ cơ số `B` bất kỳ (`2 <= B <= 16`) đều dùng chung một thuật toán: **chia liên tiếp cho `B` lấy số dư**, tra bảng `\"0123456789ABCDEF\"`, rồi đảo ngược kết quả!",
    keyPoints: [
      "**Hệ 10 → Hệ `B` (2, 8, 16):** `res.push_back(DIGITS[n % B]); n /= B;` đến khi `n == 0`, sau đó `reverse(res.begin(), res.end())`.",
      "**Hệ `B` → Hệ 10:** Khởi tạo `val = 0`; với mỗi ký tự `c`, chuyển thành giá trị số `d` (`0..15`) rồi cập nhật `val = val * B + d;`.",
      "**Cách in nhanh hệ 8 / hệ 16 trong C++:** `cout << hex << uppercase << n;` hoặc `cout << oct << n;`.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

string fromDec(long long n, int base) {
    if (n == 0) return "0";
    const string DIGITS = "0123456789ABCDEF";
    string res;
    while (n > 0) {
        res.push_back(DIGITS[n % base]);
        n /= base;
    }
    reverse(res.begin(), res.end());
    return res;
}

int main() {
    long long n = 255;
    cout << "He 2 : " << fromDec(n, 2) << "\\n";  // 11111111
    cout << "He 8 : " << fromDec(n, 8) << "\\n";  // 377
    cout << "He 16: " << fromDec(n, 16) << "\\n"; // FF
    return 0;
}`,
    mistakes: [
      "Quên xử lý trường hợp `n == 0` khiến hàm trả về chuỗi rỗng `\"\"` thay vì `\"0\"`.",
      "Quên đảo ngược chuỗi kết quả vì số dư tìm được đầu tiên là chữ số cuối cùng (hàng đơn vị).",
    ],
    practice: {
      prompt: "Viết hàm `long long toDec(const string &s, int base)` đổi chuỗi từ hệ cơ số `base` (2, 8 hoặc 16) về hệ thập phân.",
      hint: "Dùng công thức Horner: `ans = ans * base + digitVal(c)` cho từng ký tự từ trái sang phải.",
    },
  },
  {
    id: "prob-calculator-switch",
    title: "Cấu trúc switch-case, Máy tính bỏ túi & Bài tập rẽ nhánh thực tế",
    category: "C++ Cơ bản",
    language: "cpp",
    specificityBoost: 10,
    primaryTerms: ["switch case", "switch", "may tinh bo tui", "xep loai hoc luc", "tien dien", "doi giay sang gio phut giay", "bang cuu chuong"],
    secondaryTerms: ["break", "default", "if else if", "menu"],
    summary:
      "`switch-case` giúp rẽ nhánh gọn gàng, dễ đọc khi so sánh một biến số nguyên hoặc ký tự (`int`, `char`) với nhiều giá trị cố định (như menu chức năng, toán tử `+ - * /`, thứ trong tuần).",
    keyPoints: [
      "**Đừng quên `break;` ở cuối mỗi `case`:** Nếu thiếu `break;`, chương trình sẽ trượt thẳng xuống thực thi các `case` bên dưới (*fall-through*)!",
      "**Luôn kiểm tra chia cho 0** khi làm máy tính với toán tử `/` hoặc `%`.",
      "**Đổi `T` giây sang `hh:mm:ss`:** `h = T / 3600; m = (T % 3600) / 60; s = T % 60;`.",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    double a, b; char op;
    if (!(cin >> a >> op >> b)) return 0;
    switch (op) {
        case '+': cout << a + b << "\\n"; break;
        case '-': cout << a - b << "\\n"; break;
        case '*': cout << a * b << "\\n"; break;
        case '/':
            if (b == 0) cout << "Loi: khong the chia cho 0!\\n";
            else cout << fixed << setprecision(2) << a / b << "\\n";
            break;
        default: cout << "Toan tu khong hop le!\\n";
    }
    return 0;
}`,
    mistakes: [
      "Truyền `string` hoặc `double` vào `switch(...)` — trong C++, `switch` chỉ nhận kiểu nguyên (`int`, `char`, `enum`). Với `string` hãy dùng `if / else if`.",
    ],
    practice: {
      prompt: "Viết chương trình nhập `N` giây (vd `3665`) và in ra định dạng `01:01:05` (đủ 2 chữ số bằng `setw(2) << setfill('0')`).",
      hint: "Dùng `h = n / 3600`, `m = (n % 3600) / 60`, `s = n % 60` cùng `<iomanip>`.",
    },
  },

  // ===================== KIẾN THỨC CNTT, WEB, NGÔN NGỮ & HỆ THỐNG RỘNG =====================
  {
    id: "lang-python-basics",
    title: "Python cơ bản & So sánh nhanh giữa Python và C++",
    category: "Ngôn ngữ khác",
    primaryTerms: ["python", "hoc python", "list comprehension", "python vs c++", "khac nhau giua python va c++", "def python", "dict python"],
    secondaryTerms: ["py", "pandas", "numpy", "f-string", "indentation"],
    summary:
      "**Python** là ngôn ngữ thông dịch có cú pháp siêu gọn, dùng thụt lề thay cho `{ }`, cực mạnh cho AI/Machine Learning, xử lý dữ liệu và viết kịch bản nhanh — trong khi **C++** chạy nhanh hơn ~20–100 lần nên là vua trong lập trình thi đấu, game engine và hệ thống nhúng.",
    keyPoints: [
      "**Kiểu dữ liệu linh hoạt:** Không cần khai báo `int`/`long long` — số nguyên trong Python có độ lớn **vô hạn** (không bao giờ tràn số!).",
      "**Cấu trúc dữ liệu tương ứng C++ ↔ Python:** `vector` ↔ `list`, `unordered_map` ↔ `dict`, `unordered_set` ↔ `set`, `pair` ↔ `tuple`.",
      "**List Comprehension cực gọn:** `evens = [x * x for x in nums if x % 2 == 0]` thay cho 4 dòng vòng `for`.",
      "**Nhập nhiều số trên 1 dòng:** `a, b = map(int, input().split())` hoặc `arr = list(map(int, input().split()))`.",
    ],
    exampleLang: "python",
    exampleCode: `nums = [1, 2, 3, 4, 5, 6]
# List comprehension: bình phương các số chẵn
even_squares = [x ** 2 for x in nums if x % 2 == 0]
print(f"Ket qua: {even_squares}")  # [4, 16, 36]

# Đếm tần suất bằng dict
freq = {}
for word in ["python", "cpp", "python"]:
    freq[word] = freq.get(word, 0) + 1
print(freq)`,
    mistakes: [
      "Trộn lẫn dấu Tab và Space trong thụt lề gây lỗi `IndentationError`.",
      "Sao chép list bằng `b = a` chỉ tạo tham chiếu cùng bộ nhớ — sửa `b` sẽ làm thay đổi `a`! Phải dùng `b = a.copy()` hoặc `b = a[:]`.",
    ],
    practice: {
      prompt: "Viết hàm Python `is_prime(n)` kiểm tra số nguyên tố chỉ bằng vòng lặp tới `int(n**0.5) + 1`.",
      hint: "Dùng `all(n % i != 0 for i in range(2, int(n**0.5) + 1))` cho `n >= 2`.",
    },
  },
  {
    id: "lang-typescript",
    title: "TypeScript cơ bản: Static Typing, Interface vs Type & Generics",
    category: "Web & Framework",
    language: "javascript",
    primaryTerms: ["typescript", "interface", "generics", "type vs interface", "ts", "union type", "type narrowing"],
    secondaryTerms: ["any", "unknown", "javascript", "kieu du lieu ts"],
    summary:
      "**TypeScript** là phiên bản nâng cấp của JavaScript bổ sung **hệ thống kiểm tra kiểu tĩnh (Static Type Checking)** ngay lúc viết code — giúp bắt sớm lỗi gõ sai tên thuộc tính hoặc `undefined` trước khi chạy thật.",
    keyPoints: [
      "**`interface` vs `type`:** `interface` mô tả cấu trúc object và hỗ trợ `extends` / declaration merging; `type` linh hoạt hơn vì khai báo được Union (`\"dark\" | \"light\"`), Tuple và Primitive alias.",
      "**Generics `<T>`:** Viết hàm/component tái sử dụng với nhiều kiểu mà vẫn giữ chặt kiểu đầu ra: `function first<T>(arr: T[]): T | undefined`.",
      "**Tránh dùng `any`:** Dùng `unknown` kết hợp kiểm tra kiểu (`typeof x === \"string\"`) để giữ an toàn tuyệt đối.",
    ],
    exampleLang: "typescript",
    exampleCode: `type ThemeMode = "dark" | "light";

interface Learner {
  id: string;
  name: string;
  xp: number;
  theme?: ThemeMode;
}

function getTopItem<T>(items: T[]): T | null {
  return items.length > 0 ? items[0] : null;
}

const top = getTopItem<Learner>([{ id: "1", name: "An", xp: 250 }]);
console.log(top?.name);`,
    mistakes: [
      "Lạm dụng `any` làm mất toàn bộ lợi ích kiểm lỗi của TypeScript.",
      "Nhầm rằng kiểu TypeScript tồn tại lúc runtime — mọi `interface`/`type` bị xóa sạch khi biên dịch sang JavaScript!",
    ],
    practice: {
      prompt: "Viết hàm generic `groupBy<T>(items: T[], getKey: (item: T) => string)` gom mảng phần tử thành `Record<string, T[]>`.",
      hint: "Khởi tạo `const res: Record<string, T[]> = {};` và dùng `res[k] ??= []; res[k].push(item);`.",
    },
  },
  {
    id: "web-react-nextjs",
    title: "React & Next.js: Component, Props, State, Hooks & Server Components",
    category: "Web & Framework",
    language: "javascript",
    primaryTerms: ["react", "nextjs", "next.js", "usestate", "useeffect", "props", "state", "component", "hooks", "server component", "app router"],
    secondaryTerms: ["jsx", "tsx", "render", "usememo", "usecallback", "frontend"],
    summary:
      "**React** xây dựng giao diện theo mô hình **Component khai báo** (`UI = f(state)`), còn **Next.js (App Router)** mở rộng React thành framework full-stack với Routing theo thư mục, Server Components, API Routes và tối ưu SEO/tốc độ.",
    keyPoints: [
      "**Props vs State:** `Props` là dữ liệu cha truyền xuống con (chỉ đọc); `State` (`useState`) là dữ liệu nội bộ thay đổi theo tương tác người dùng và kích hoạt render lại.",
      "**`useEffect`:** Chỉ dùng để đồng bộ với thế giới bên ngoài React (gọi API, `setInterval`, lắng nghe sự kiện `window`, `localStorage`) — luôn trả về hàm cleanup!",
      "**Server Component vs Client Component (`\"use client\"`):** Trong Next.js App Router, mặc định là Server Component (truy cập DB trực tiếp, không gửi JS thừa xuống trình duyệt); chỉ thêm `\"use client\"` khi cần `useState`, `useEffect` hoặc sự kiện `onClick`.",
    ],
    exampleLang: "tsx",
    exampleCode: `"use client";
import { useState } from "react";

export function Counter({ step = 1 }: { step?: number }) {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount((c) => c + step)}>
      Đã bấm: {count} lần
    </button>
  );
}`,
    mistakes: [
      "Sửa trực tiếp mảng/object state (`items.push(x); setItems(items);`) — React so sánh tham chiếu nên sẽ **không re-render**! Phải tạo bản sao mới: `setItems((prev) => [...prev, x])`.",
      "Quên mảng phụ thuộc `[]` trong `useEffect` gây vòng lặp vô hạn gọi API liên tục!",
    ],
    practice: {
      prompt: "Tạo component React ô tìm kiếm có state `query` lọc danh sách khóa học theo thời gian thực.",
      hint: "Không cần `useEffect` để lưu danh sách đã lọc — hãy tính trực tiếp `const filtered = courses.filter(...)` ngay trong thân component!",
    },
  },
  {
    id: "web-js-advanced",
    title: "JavaScript nâng cao: Closure, Hoisting, Event Loop & localStorage",
    category: "JavaScript",
    language: "javascript",
    primaryTerms: ["closure", "hoisting", "event loop", "localstorage", "sessionstorage", "cookie", "var let const", "destructuring", "spread", "json"],
    secondaryTerms: ["microtask", "macrotask", "call stack", "this", "prototype", "javascript"],
    summary:
      "Hiểu **Scope/Closure**, **Event Loop** và cách lưu trữ dữ liệu trình duyệt (`localStorage`, Cookie) giúp bạn tránh những bug bất đồng bộ khó chịu nhất trong JavaScript.",
    keyPoints: [
      "**`var` vs `let` vs `const`:** Luôn ưu tiên `const`, chỉ dùng `let` khi cần gán lại, tránh `var` (vì `var` có function-scope và hoisting gây bug khó lường).",
      "**Closure:** Một hàm bên trong \"nhớ\" được các biến thuộc phạm vi hàm cha ngay cả khi hàm cha đã chạy xong.",
      "**Event Loop:** Call Stack chạy code đồng bộ trước → đến **Microtask Queue** (`Promise.then`, `await`) → cuối cùng mới tới **Macrotask Queue** (`setTimeout`, DOM events).",
      "**`localStorage` vs `Cookie`:** `localStorage` lưu được ~5MB vĩnh viễn trên trình duyệt (chỉ JS phía client đọc, nhớ dùng `JSON.stringify` / `JSON.parse`); `Cookie` nhỏ (~4KB) và tự động gửi kèm mọi HTTP request lên server.",
    ],
    exampleLang: "javascript",
    exampleCode: `// Event Loop demo: thứ tự in ra là 1 -> 4 -> 3 -> 2
console.log("1. Đồng bộ");
setTimeout(() => console.log("2. Macrotask (setTimeout)"), 0);
Promise.resolve().then(() => console.log("3. Microtask (Promise)"));
console.log("4. Đồng bộ kết thúc");

// Closure demo: bộ đếm kín
function createCounter() {
  let count = 0;
  return () => ++count;
}
const next = createCounter();
console.log(next(), next()); // 1 2`,
    mistakes: [
      "Lưu trực tiếp object vào `localStorage.setItem('user', obj)` sẽ biến thành chuỗi `\"[object Object]\"`! Phải dùng `JSON.stringify(obj)` khi lưu và `JSON.parse(...)` khi đọc.",
    ],
    practice: {
      prompt: "Viết hàm `debounce(fn, delay)` dùng Closure + `setTimeout` để chỉ gọi tìm kiếm sau khi người dùng ngừng gõ 300ms.",
      hint: "Lưu biến `let timer` trong hàm cha; mỗi lần hàm con được gọi thì `clearTimeout(timer)` rồi đặt `timer = setTimeout(...)` mới.",
    },
  },
  {
    id: "web-css-responsive-anim",
    title: "CSS Position, Responsive Design, Animation & Tailwind CSS",
    category: "CSS",
    language: "css",
    primaryTerms: ["position", "relative", "absolute", "fixed", "sticky", "z-index", "responsive", "media query", "animation", "keyframes", "transition", "tailwind"],
    secondaryTerms: ["css", "mobile first", "transform", "hover"],
    summary:
      "Làm chủ `position`, **Responsive Media Queries** và `transition`/`@keyframes` giúp trang web hiển thị đẹp trên cả điện thoại lẫn màn hình lớn và có chuyển động mượt 60fps.",
    keyPoints: [
      "**`position`:** `relative` giữ nguyên chỗ và làm mốc tọa độ cho con; `absolute` định vị theo phần tử cha gần nhất có `position != static`; `fixed` ghim theo màn hình; `sticky` dính khi cuộn tới ngưỡng.",
      "**Responsive (Mobile-first):** Thiết kế đẹp cho màn nhỏ trước, rồi mở rộng bằng `@media (min-width: 768px) { ... }` (hoặc trong Tailwind: `grid-cols-1 md:grid-cols-2 lg:grid-cols-4`).",
      "**Animation mượt 60fps:** Ưu tiên animate `transform` và `opacity` (chạy trên GPU), tránh animate `width`/`top`/`left` gây tính lại layout liên tục.",
    ],
    exampleLang: "css",
    exampleCode: `.card {
  position: relative;
  padding: 20px;
  border-radius: 16px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2);
}
.badge {
  position: absolute;
  top: 12px; right: 12px;
}`,
    mistakes: [
      "Đặt `z-index: 9999` nhưng phần tử vẫn là `position: static` (mặc định) thì `z-index` **không có tác dụng**!",
      "Quên đặt `position: relative` ở phần tử cha khiến con `position: absolute` bay tít lên góc trang web.",
    ],
    practice: {
      prompt: "Tạo một thẻ sản phẩm có nhãn `'Mới'` ghim góc trên bên phải bằng `position: absolute` và phóng nhẹ `scale(1.03)` khi hover.",
      hint: "Gắn `position: relative` cho `.card` và `transition: transform 0.2s`.",
    },
  },
  {
    id: "cs-sql-database",
    title: "SQL & Cơ sở dữ liệu (Database): SELECT, JOIN, GROUP BY & Index",
    category: "Khoa học máy tính",
    primaryTerms: ["sql", "database", "co so du lieu", "csdl", "select", "join", "inner join", "left join", "group by", "index", "primary key", "foreign key", "sqlite", "postgres", "nosql"],
    secondaryTerms: ["mysql", "bang", "truy van", "having", "normalization", "acid"],
    summary:
      "**Cơ sở dữ liệu quan hệ (SQL — PostgreSQL, MySQL, SQLite)** lưu dữ liệu thành các bảng liên kết bằng khóa chính (**Primary Key**) và khóa ngoại (**Foreign Key**), đảm bảo tính nhất quán dữ liệu cao (**ACID**).",
    keyPoints: [
      "**Thứ tự thực thi câu lệnh SQL:** `FROM / JOIN` → `WHERE` (lọc từng dòng) → `GROUP BY` → `HAVING` (lọc sau khi gom nhóm) → `SELECT` → `ORDER BY` → `LIMIT`.",
      "**`INNER JOIN` vs `LEFT JOIN`:** `INNER JOIN` chỉ giữ dòng khớp ở cả 2 bảng; `LEFT JOIN` giữ **toàn bộ** dòng của bảng trái (cột bảng phải là `NULL` nếu không khớp).",
      "**Index (Chỉ mục):** Giống mục lục sách (thường là B-Tree `O(log N)`), giúp tăng tốc `SELECT ... WHERE` hàng trăm lần nhưng tốn thêm chút chi phí khi `INSERT/UPDATE`.",
      "**SQL vs NoSQL (MongoDB, Redis):** Chọn **SQL** cho dữ liệu có quan hệ chặt, giao dịch chính xác (ngân hàng, học tập, thương mại); chọn **NoSQL** cho dữ liệu phi cấu trúc linh hoạt hoặc cache siêu tốc (Redis).",
    ],
    exampleLang: "sql",
    exampleCode: `-- Top 5 học viên có tổng điểm Quiz cao nhất
SELECT p.full_name, COUNT(qa.id) AS attempts, MAX(qa.percentage) AS best_score
FROM profiles p
LEFT JOIN quiz_attempts qa ON qa.user_id = p.id
WHERE p.role = 'student'
GROUP BY p.id, p.full_name
HAVING COUNT(qa.id) >= 1
ORDER BY best_score DESC
LIMIT 5;`,
    mistakes: [
      "Lọc điều kiện trên hàm tổng hợp (`COUNT`, `SUM`) bằng `WHERE` thay vì `HAVING` → lỗi cú pháp SQL!",
      "Nối chuỗi đầu vào người dùng thẳng vào câu SQL gây lỗ hổng **SQL Injection** — luôn dùng **Parameterized Query (`?` hoặc `$1`)**!",
    ],
    practice: {
      prompt: "Viết câu lệnh SQL đếm số bài học đã hoàn thành (`status = 'completed'`) của từng khóa học, kể cả khóa học có 0 bài hoàn thành.",
      hint: "Bắt đầu từ bảng `courses` rồi `LEFT JOIN lesson_progress` kèm điều kiện `status = 'completed'` ngay trong mệnh đề `ON`!",
    },
  },
  {
    id: "cs-git-github",
    title: "Git & GitHub thực chiến: Branch, Commit, Push, Pull & Xử lý Conflict",
    category: "Khoa học máy tính",
    primaryTerms: ["git", "github", "commit", "git push", "git pull", "git merge", "git rebase", "conflict", "branch", "pull request", "gitignore"],
    secondaryTerms: ["clone", "checkout", "stash", "repo", "repository", "deploy vercel"],
    summary:
      "**Git** là hệ thống quản lý phiên bản phân tán giúp bạn lưu lịch sử mọi thay đổi mã nguồn, quay ngược khi lỡ làm hỏng code và làm việc nhóm không đè code lên nhau qua **GitHub**.",
    keyPoints: [
      "**Quy trình 4 lệnh dùng hàng ngày:** `git status` (xem file sửa) → `git add .` (đưa vào Staging) → `git commit -m \"mô tả rõ ràng\"` (lưu ảnh chụp) → `git push origin main` (đẩy lên GitHub).",
      "**Làm việc theo nhánh (Branch):** `git checkout -b feat/ten-tinh-nang` để phát triển tính năng riêng mà không làm hỏng nhánh `main`.",
      "**Merge vs Rebase:** `merge` giữ nguyên lịch sử rẽ nhánh bằng 1 merge commit (an toàn cho nhánh chung); `rebase` nối lịch sử thẳng hàng sạch đẹp (chỉ dùng cho nhánh cá nhân chưa push).",
      "**`.gitignore`:** LUÔN bỏ qua `node_modules/`, `.next/`, `.env.local`, `*.db` để không đẩy mật khẩu hay file nặng hàng trăm MB lên GitHub!",
    ],
    exampleLang: "bash",
    exampleCode: `# Khởi tạo repo & đẩy lần đầu lên GitHub
git init
git add .
git commit -m "feat: khởi tạo dự án CODELAB"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main

# Cập nhật code mới sau khi sửa
git add .
git commit -m "fix: sửa lỗi tải Quiz và nâng cấp Gia sư AI"
git push`,
    mistakes: [
      "Commit nhầm `.env.local` chứa `GEMINI_API_KEY` lên repo GitHub công khai — phải thu hồi (revoke) key ngay nếu lỡ đẩy!",
      "Chạy `git push --force` lên nhánh `main` làm mất sạch lịch sử commit của đồng đội.",
    ],
    practice: {
      prompt: "Khi `git pull` báo **Merge Conflict** trong 1 file, các bước xử lý đúng là gì?",
      hint: "Mở file tìm dấu `<<<<<<<`, `=======`, `>>>>>>>`, chọn giữ phần code đúng, xóa các dòng đánh dấu đó, rồi `git add <file>` và `git commit`.",
    },
  },
  {
    id: "cs-network-http-api",
    title: "Mạng máy tính & Web API: HTTP/HTTPS, REST API, Status Code, CORS & TCP/UDP",
    category: "Khoa học máy tính",
    primaryTerms: ["http", "https", "rest api", "restful", "status code", "cors", "tcp", "udp", "dns", "jwt", "oauth", "websocket", "mang may tinh", "api la gi"],
    secondaryTerms: ["get post put delete", "404", "500", "401", "403", "client server"],
    summary:
      "**HTTP/HTTPS** là giao thức giao tiếp giữa Trình duyệt (Client) và Máy chủ (Server). **REST API** chuẩn hóa cách trao đổi dữ liệu JSON qua các phương thức chuẩn và mã trạng thái HTTP.",
    keyPoints: [
      "**5 HTTP Method cốt lõi:** `GET` (đọc), `POST` (tạo mới), `PUT` (thay thế toàn bộ), `PATCH` (cập nhật một phần), `DELETE` (xóa).",
      "**Mã HTTP Status Code phải nhớ:** `200 OK` / `201 Created` (thành công), `400 Bad Request` (dữ liệu gửi sai), `401 Unauthorized` (chưa xác thực), `403 Forbidden` (không đủ quyền), `404 Not Found`, `429 Too Many Requests` (vượt giới hạn), `500 Internal Server Error` (lỗi code server).",
      "**TCP vs UDP:** **TCP** có bắt tay 3 bước, đảm bảo đủ gói tin theo đúng thứ tự (Web, Email, File); **UDP** không kết nối, siêu nhanh chấp nhận rơi vài gói (Livestream, Game online, VoIP).",
      "**CORS:** Cơ chế bảo mật trình duyệt chặn trang `domain-a.com` gọi API của `domain-b.com` trừ khi server B trả về header `Access-Control-Allow-Origin` cho phép.",
    ],
    exampleLang: "javascript",
    exampleCode: `// Ví dụ gọi REST API chuẩn kèm kiểm tra HTTP Status
const res = await fetch("/api/quizzes", {
  method: "GET",
  headers: { "Accept": "application/json" }
});
if (!res.ok) {
  throw new Error(\`Lỗi máy chủ HTTP \${res.status}\`);
}
const { quizzes } = await res.json();
console.log("Số bài Quiz:", quizzes.length);`,
    mistakes: [
      "Trả về HTTP `200 OK` cho cả trường hợp lỗi rồi nhét `{ error: ... }` bên trong — gây khó debug và sai chuẩn REST.",
      "Đặt API key bí mật trực tiếp trong code frontend (`NEXT_PUBLIC_*`) khiến bất kỳ ai mở DevTools cũng lấy trộm được key!",
    ],
    practice: {
      prompt: "Phân biệt nhanh: Khi người dùng chưa đăng nhập mà gọi endpoint riêng tư thì trả về `401` hay `403`? Còn khi đã đăng nhập tài khoản học viên nhưng gọi `/api/admin` thì sao?",
      hint: "Chưa xác thực danh tính → **`401 Unauthorized`**; đã biết danh tính nhưng không đủ quyền → **`403 Forbidden`**.",
    },
  },
  {
    id: "cs-os-memory",
    title: "Hệ điều hành & Kiến trúc máy tính: Process vs Thread, Stack vs Heap, Deadlock & Bù 2",
    category: "Khoa học máy tính",
    primaryTerms: ["he dieu hanh", "process", "thread", "deadlock", "stack va heap", "stack vs heap", "kien truc may tinh", "so bu 2", "two's complement", "ram", "cache", "cpu"],
    secondaryTerms: ["hdh", "ktmt", "bo nho", "da luong", "multithreading", "race condition", "mutex"],
    summary:
      "Kiến thức Hệ điều hành và Bộ nhớ giúp bạn hiểu **tại sao chương trình nhanh hay chậm**, tránh lỗi tràn Stack, rò rỉ Heap (Memory Leak) và xung đột đa luồng (Race Condition / Deadlock).",
    keyPoints: [
      "**Process vs Thread:** **Process** là một tiến trình độc lập có không gian nhớ riêng; **Thread** là luồng nhẹ chạy bên trong Process và **dùng chung bộ nhớ Heap** (chuyển đổi nhanh hơn nhưng cần `mutex`/khóa để tránh Race Condition).",
      "**Stack vs Heap:** **Stack** nhỏ (~1–8MB), cấp phát/giải phóng cực nhanh theo kiểu LIFO cho biến cục bộ & lời gọi hàm (đệ quy sâu quá gây *Stack Overflow*); **Heap** rất lớn (theo RAM), dùng cho cấp phát động (`vector`, `new`), chậm hơn và phải giải phóng đúng cách.",
      "**Deadlock (Bế tắc):** Xảy ra khi Luồng A giữ Khóa 1 chờ Khóa 2, trong khi Luồng B giữ Khóa 2 chờ Khóa 1 — cả hai chờ nhau mãi mãi!",
      "**Biểu diễn số nguyên âm (Bù 2 / Two's Complement):** Đảo toàn bộ bit rồi cộng `1` — nhờ đó mạch cộng CPU dùng chung cho cả số dương và số âm (và giải thích tại sao `int` chạy từ `-2^31` đến `2^31 - 1`).",
    ],
    exampleLang: "cpp",
    exampleCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int stackVar = 42;                 // Nằm trên Stack (tự hủy khi thoát hàm)
    vector<int> heapData(1000000, 1);  // Dữ liệu 4MB nằm trên Heap (an toàn!)
    cout << "Stack: " << stackVar << ", Heap size: " << heapData.size() << "\\n";
    return 0;
}`,
    mistakes: [
      "Khai báo mảng tĩnh cục bộ 10 triệu phần tử `int a[10000000];` trong `main()` → tràn Stack ngay lập tức! Hãy dùng `vector<int> a(10000000);` (nằm trên Heap).",
    ],
    practice: {
      prompt: "Vì sao duyệt mảng 2 chiều theo **hàng trước, cột sau** (`a[i][j]`) lại nhanh hơn duyệt theo **cột trước, hàng sau** (`a[j][i]`) dù số phép toán giống hệt nhau?",
      hint: "Nhờ **CPU Cache Locality**: các phần tử cùng hàng nằm liền kề nhau trên RAM nên CPU nạp sẵn vào L1/L2 Cache!",
    },
  },
  {
    id: "cs-ai-ml-intro",
    title: "Trí tuệ nhân tạo (AI), Machine Learning, Deep Learning & LLM",
    category: "Khoa học máy tính",
    primaryTerms: ["tri tue nhan tao", "machine learning", "deep learning", "llm", "hoc may", "mang no ron", "neural network", "prompt engineering", "ai hoat dong nhu the nao"],
    secondaryTerms: ["transformer", "gradient descent", "overfitting", "rag", "chatgpt", "gemini"],
    summary:
      "**AI** là lĩnh vực rộng nhất; bên trong là **Machine Learning** (máy tự học quy luật từ dữ liệu thay vì code `if/else` cứng), bên trong nữa là **Deep Learning** (mạng nơ-ron nhiều lớp) và **LLM** (Mô hình ngôn ngữ lớn kiến trúc Transformer như Gemini, Qwen).",
    keyPoints: [
      "**3 kiểu học máy chính:** *Supervised Learning* (học có giám sát — có nhãn đáp án, vd phân loại ảnh/dự đoán giá nhà), *Unsupervised Learning* (tự gom cụm dữ liệu không nhãn), và *Reinforcement Learning* (học tăng cường qua thưởng/phạt như AlphaGo).",
      "**Overfitting (Học vẹt):** Model đạt 99% trên tập huấn luyện (Train) nhưng kém trên dữ liệu mới (Test) vì nhớ máy móc nhiễu — khắc phục bằng thêm dữ liệu, Regularization, Dropout và Cross-Validation.",
      "**LLM & Token:** LLM dự đoán token (mẩu từ) tiếp theo dựa trên ngữ cảnh nhờ cơ chế **Self-Attention (Transformer)** — do đó viết Prompt rõ ngữ cảnh, vai trò, input và định dạng đầu ra sẽ cho câu trả lời chất lượng vượt trội!",
    ],
    mistakes: [
      "Đánh giá mô hình Machine Learning trên chính tập dữ liệu đã dùng để huấn luyện (Data Leakage) — luôn tách riêng tập Train / Validation / Test.",
    ],
    practice: {
      prompt: "Muốn hỏi Gia sư AI trên CODELAB ra câu trả lời thông minh nhất, bạn nên cung cấp những thông tin gì?",
      hint: "Gửi kèm: **đề bài + giới hạn dữ liệu + đoạn code bạn viết + kết quả thực tế vs mong đợi** (hoặc dán free Gemini/Groq API key ngay trên thanh công cụ để bật LLM đầy đủ!).",
    },
  },
  {
    id: "cs-clean-code-debug",
    title: "Kỹ năng Debug, Xử lý TLE / WA / RE & Tư duy Giải bài Lập trình",
    category: "Lộ trình",
    primaryTerms: ["cach debug", "sua loi wa", "khac phuc tle", "khac phuc wrong answer", "runtime error la gi", "bi tle", "bi wa", "bi re", "clean code", "tu duy lap trinh"],
    secondaryTerms: ["debug", "stress test", "truy vet", "test bien", "segfault"],
    summary:
      "Lập trình viên giỏi không phải người không bao giờ viết bug, mà là người **khoanh vùng và diệt bug cực nhanh** theo quy trình khoa học dựa vào từng loại verdict (`CE`, `RE`, `TLE`, `WA`).",
    keyPoints: [
      "**Khi gặp `WA` (Wrong Answer):** Kiểm tra ngay 5 thủ phạm hàng đầu: (1) Tràn số `int` → đổi `long long`; (2) Trường hợp biên `n = 0`, `n = 1`, số âm, mảng toàn phần tử giống nhau; (3) Quên khởi tạo biến tích lũy `= 0`; (4) Sai khoảng trắng/hoa-thường output; (5) In thử biến trung gian với `cerr`.",
      "**Khi gặp `TLE` (Time Limit Exceeded):** Ước lượng số phép toán (C++ chạy khoảng **`10⁸` phép toán/giây**): nếu `N = 10^5` thì `O(N²)` chắc chắn TLE — cần giảm xuống `O(N log N)` hoặc `O(N)`; kiểm tra vòng `while` có thể lặp vô hạn không; dùng `\\n` thay `endl`.",
      "**Khi gặp `RE` (Runtime Error):** Kiểm tra truy cập mảng ngoài biên (`i < 0` hoặc `i >= n`), chia cho `0`, gọi `.top()/.pop()` trên `stack`/`queue` rỗng, hoặc đệ quy quá sâu gây tràn Stack.",
    ],
    mistakes: [
      "Sửa code mò mẫm theo cảm tính mà không tự tạo 1 test nhỏ để in ra giá trị biến ở từng bước.",
    ],
    practice: {
      prompt: "Nếu đề bài cho `N <= 2 × 10^5` và thời gian giới hạn 1 giây, thuật toán tối đa bạn nên thiết kế có độ phức tạp Big-O nào?",
      hint: "`2×10⁵ × log₂(2×10⁵) ≈ 3.6×10⁶ << 10⁸` → hãy hướng tới **`O(N log N)`** hoặc **`O(N)`**!",
    },
  },
];
