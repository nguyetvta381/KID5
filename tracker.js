/* KIDS HOMEWORK TRACKER
   Configure SHEETS_WEB_APP_URL after deploying Google Apps Script.
*/
(function () {
  "use strict";
  const CONFIG = {
    course: "Kids 5",
    sheetsUrl: "PASTE_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE"
  };
  const STORE_KEY = "kids_hw_tracker_v1";
  const STUDENT_KEY = "kid_student_name";
  const pageTitle = document.title || location.pathname.split("/").pop();
  const path = decodeURIComponent(location.pathname);
  const match = pageTitle.match(/Unit\s*(\d+).*Lesson\s*(\d+)/i) ||
                path.match(/Unit[_\s-]*(\d+).*Lesson[_\s-]*(\d+)/i) ||
                pageTitle.match(/Kids\s*5.*L(?:esson)?\s*(\d+)/i) ||
                path.match(/Kids5_L(\d+)/i);
  const unit = match && match.length >= 3 ? "Unit " + match[1] : "";
  const lesson = match && match.length >= 3 ? "Lesson " + match[2] :
                 (match && match[1] ? "Lesson " + match[1] : pageTitle);
  const read = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); } catch (_) { return {}; } };
  const write = (v) => localStorage.setItem(STORE_KEY, JSON.stringify(v));
  let state = read();
  const key = CONFIG.course + "|" + location.pathname;
  if (!state[key]) state[key] = { events: [], interactions: 0, submitted: false, startedAt: new Date().toISOString() };
  const pageState = state[key];
  function log(event, extra = {}) {
    const record = {
      studentName: localStorage.getItem(STUDENT_KEY) || "",
      course: CONFIG.course, unit, lesson, event,
      pageTitle, pageUrl: location.href,
      timestamp: new Date().toISOString(),
      interactions: pageState.interactions,
      ...extra
    };
    pageState.events.push(record);
    state[key] = pageState; write(state);
    if (CONFIG.sheetsUrl && CONFIG.sheetsUrl.indexOf("PASTE_GOOGLE") !== 0) {
      fetch(CONFIG.sheetsUrl, {
        method: "POST", mode: "no-cors", keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(record)
      }).catch(() => {});
    }
  }
  function setStudent(name) {
    localStorage.setItem(STUDENT_KEY, name.trim());
    studentLabel.textContent = name.trim();
    log("Student identified");
    panel.classList.remove("open");
  }
  const style = document.createElement("style");
  style.textContent = `
    #kidsTracker{position:fixed;right:14px;bottom:14px;z-index:2147483000;font:14px/1.4 Arial,sans-serif;color:#172033}
    #kidsTracker *{box-sizing:border-box}
    #kidsTracker .kt-toggle{border:0;border-radius:999px;background:#087f5b;color:#fff;padding:13px 18px;font-weight:700;box-shadow:0 5px 20px #0003;cursor:pointer}
    #kidsTracker .kt-panel{display:none;width:min(320px,calc(100vw - 28px));background:#fff;border:1px solid #dbe3ea;border-radius:16px;padding:16px;box-shadow:0 8px 32px #0003;margin-bottom:10px}
    #kidsTracker .kt-panel.open{display:block}
    #kidsTracker input{width:100%;padding:11px;border:1px solid #cbd5e1;border-radius:9px;margin:8px 0}
    #kidsTracker button.kt-action{width:100%;padding:11px;border:0;border-radius:9px;background:#087f5b;color:#fff;font-weight:700;margin-top:8px;cursor:pointer}
    #kidsTracker button.kt-secondary{background:#334155}
    #kidsTracker .kt-muted{font-size:12px;color:#64748b}
    #kidsTracker .kt-progress{height:7px;background:#e2e8f0;border-radius:9px;overflow:hidden;margin:8px 0}
    #kidsTracker .kt-progress span{display:block;height:100%;background:#0d9488;width:0}
    @media print{#kidsTracker{display:none!important}}
  `;
  document.head.appendChild(style);
  const root = document.createElement("div");
  root.id = "kidsTracker";
  root.innerHTML = `
    <div class="kt-panel" id="ktPanel">
      <strong>📚 NỘP BÀI TẬP</strong>
      <p class="kt-muted">${CONFIG.course} · ${unit || "Bài tập"} · ${lesson}</p>
      <label for="ktName">Tên học viên</label>
      <input id="ktName" autocomplete="name" placeholder="Nhập họ và tên">
      <div class="kt-muted" id="ktStudentLabel"></div>
      <div class="kt-progress"><span id="ktBar"></span></div>
      <div class="kt-muted" id="ktStats">Chưa ghi nhận thao tác</div>
      <button class="kt-action" id="ktSaveName">Lưu tên học viên</button>
      <button class="kt-action" id="ktSubmit">SUBMIT HOMEWORK</button>
      <button class="kt-action kt-secondary" id="ktChange">Đổi học viên</button>
      <p class="kt-muted" id="ktNotice">Tiến độ được lưu trên thiết bị. Khi cấu hình Google Sheets, dữ liệu sẽ được gửi lên bảng theo dõi.</p>
    </div>
    <button class="kt-toggle" id="ktToggle">📤 Submit homework</button>
  `;
  document.body.appendChild(root);
  const panel = root.querySelector("#ktPanel");
  const nameInput = root.querySelector("#ktName");
  const studentLabel = root.querySelector("#ktStudentLabel");
  const stats = root.querySelector("#ktStats");
  const bar = root.querySelector("#ktBar");
  const update = () => {
    const count = pageState.interactions;
    stats.textContent = `Đã ghi nhận ${count} thao tác trên trang này`;
    bar.style.width = Math.min(100, count * 10) + "%";
    const n = localStorage.getItem(STUDENT_KEY) || "";
    studentLabel.textContent = n ? "Học viên: " + n : "Chưa nhập tên học viên";
    if (n) nameInput.value = n;
  };
  root.querySelector("#ktToggle").onclick = () => panel.classList.toggle("open");
  root.querySelector("#ktSaveName").onclick = () => {
    if (!nameInput.value.trim()) { nameInput.focus(); return; }
    setStudent(nameInput.value);
    update();
  };
  root.querySelector("#ktChange").onclick = () => {
    localStorage.removeItem(STUDENT_KEY);
    nameInput.value = ""; studentLabel.textContent = "Hãy nhập tên học viên";
    panel.classList.add("open"); nameInput.focus();
  };
  root.querySelector("#ktSubmit").onclick = () => {
    const n = localStorage.getItem(STUDENT_KEY) || nameInput.value.trim();
    if (!n) { panel.classList.add("open"); nameInput.focus(); alert("Vui lòng nhập tên học viên trước khi nộp bài."); return; }
    if (!localStorage.getItem(STUDENT_KEY)) setStudent(n);
    log("Homework submitted", { status: "Submitted", interactionCount: pageState.interactions });
    pageState.submitted = true; state[key] = pageState; write(state);
    root.querySelector("#ktNotice").textContent = CONFIG.sheetsUrl.startsWith("PASTE_GOOGLE")
      ? "Đã lưu trên thiết bị. Cần cấu hình URL Google Apps Script để gửi lên Sheets."
      : "Đã gửi yêu cầu nộp bài. Hãy kiểm tra Google Sheets để xác nhận dữ liệu.";
    update();
  };
  document.addEventListener("click", function (e) {
    if (e.target.closest("#kidsTracker")) return;
    const el = e.target.closest("button,[role=button],a");
    if (!el) return;
    pageState.interactions++; state[key] = pageState; write(state); update();
  }, true);
  document.addEventListener("change", function (e) {
    if (e.target.closest("#kidsTracker")) return;
    if (e.target.matches("input,select,textarea")) {
      pageState.interactions++; state[key] = pageState; write(state); update();
    }
  }, true);
  log("Started");
  update();
  if (!localStorage.getItem(STUDENT_KEY)) panel.classList.add("open");
})();
