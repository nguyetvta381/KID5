/* KID5 HOMEWORK TRACKER — submits student identity + Homework Score Bot result to Google Sheets. */
(function () {
  "use strict";
  if (window.__kidHomeworkTrackerLoaded) return;
  window.__kidHomeworkTrackerLoaded = true;

  const CONFIG = {
    course: "KID5",
    // Google Apps Script Web App supplied for the homework tracking sheet.
    sheetsUrl: "https://script.google.com/macros/s/AKfycbyvNQ6u5xWGhcAQCkqYJSxKknSmfU5Gl8VE-NNK2MwqL_YEmzZg7VsulEDjWLWrnivl/exec"
  };
  const NAME_KEY = "kid_student_name";
  const EMAIL_KEY = "kid_student_email";
  const fileName = decodeURIComponent(location.pathname.split("/").pop() || "index.html");
  const homeworkName = fileName.replace(/\.html?$/i, "").replace(/[_-]+/g, " ").trim();
  const isIndex = /^index$/i.test(homeworkName);
  const pageLabel = isIndex ? "Trang danh sách bài tập" : homeworkName;

  const style = document.createElement("style");
  style.textContent = `
    #kidHomeworkTracker{position:fixed;left:14px;bottom:14px;z-index:2147483001;font:13px/1.45 Arial,sans-serif;color:#172033}
    #kidHomeworkTracker *{box-sizing:border-box}
    #kidHomeworkTracker .kht-toggle{border:0;border-radius:999px;background:#087f5b;color:white;padding:12px 16px;font-weight:800;box-shadow:0 5px 18px #0003;cursor:pointer}
    #kidHomeworkTracker .kht-panel{display:none;width:min(330px,calc(100vw - 28px));background:#fff;border:1px solid #dbe3ea;border-radius:15px;padding:14px;box-shadow:0 8px 28px #0003;margin-bottom:9px}
    #kidHomeworkTracker .kht-panel.open{display:block}
    #kidHomeworkTracker input{width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;margin:5px 0 9px;font-size:14px}
    #kidHomeworkTracker label{font-weight:700;font-size:12px}
    #kidHomeworkTracker .kht-meta{font-size:12px;color:#64748b;margin:4px 0 10px}
    #kidHomeworkTracker .kht-score{background:#eff6ff;border-radius:9px;padding:10px;margin:9px 0;font-weight:700}
    #kidHomeworkTracker .kht-score strong{font-size:20px;color:#17366d}
    #kidHomeworkTracker button.kht-submit{width:100%;border:0;border-radius:9px;background:#087f5b;color:#fff;padding:11px;font-weight:800;cursor:pointer;margin-top:5px}
    #kidHomeworkTracker .kht-status{font-size:12px;color:#475569;margin-top:8px;overflow-wrap:anywhere}
    @media print{#kidHomeworkTracker{display:none!important}}
  `;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "kidHomeworkTracker";
  root.innerHTML = `
    <div class="kht-panel" id="khtPanel">
      <b>📤 NỘP BÀI & GHI NHẬN KẾT QUẢ</b>
      <div class="kht-meta">${CONFIG.course} · ${pageLabel}</div>
      <label for="khtEmail">Email đăng nhập hệ thống</label>
      <input id="khtEmail" type="email" autocomplete="email" placeholder="Nhập email">
      <label for="khtName">Tên học viên</label>
      <input id="khtName" autocomplete="name" placeholder="Nhập họ và tên">
      <div class="kht-score">Điểm Homework Score Bot: <strong id="khtScore">— / —</strong><div class="kht-meta" id="khtDetail">Hoàn thành và kiểm tra bài để cập nhật điểm.</div></div>
      <button class="kht-submit" id="khtSubmit">SUBMIT HOMEWORK</button>
      <div class="kht-status" id="khtStatus">Thông tin sẽ được gửi lên Google Sheets khi nhấn Submit.</div>
    </div>
    <button class="kht-toggle" id="khtToggle">📤 Submit homework</button>
  `;
  document.body.appendChild(root);

  const $ = id => root.querySelector("#" + id);
  const panel = $("khtPanel");
  const emailInput = $("khtEmail");
  const nameInput = $("khtName");
  const status = $("khtStatus");
  emailInput.value = localStorage.getItem(EMAIL_KEY) || "";
  nameInput.value = localStorage.getItem(NAME_KEY) || "";

  function currentScore() {
    const r = window.HOMEWORK_SCORE_BOT_RESULT || {};
    return {
      score: Number.isFinite(Number(r.score)) ? Number(r.score) : 0,
      total: Number.isFinite(Number(r.total)) ? Number(r.total) : 0,
      correct: Number.isFinite(Number(r.correct)) ? Number(r.correct) : 0,
      wrong: Number.isFinite(Number(r.wrong)) ? Number(r.wrong) : 0
    };
  }
  function renderScore(result) {
    const r = result || currentScore();
    $("khtScore").textContent = `${r.score} / ${r.total}`;
    $("khtDetail").textContent = `Đúng: ${r.correct} · Sai: ${r.wrong}`;
  }
  document.addEventListener("homeworkscorechange", e => renderScore(e.detail));
  // Handles the case where the score bot initializes after this tracker.
  const poll = setInterval(() => renderScore(), 1500);
  setTimeout(() => clearInterval(poll), 15000);

  $("khtToggle").addEventListener("click", () => panel.classList.toggle("open"));
  $("khtSubmit").addEventListener("click", () => {
    const email = emailInput.value.trim();
    const studentName = nameInput.value.trim();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      status.textContent = "Vui lòng nhập email hợp lệ."; emailInput.focus(); return;
    }
    if (!studentName) { status.textContent = "Vui lòng nhập tên học viên."; nameInput.focus(); return; }
    if (isIndex) { status.textContent = "Hãy mở một bài tập cụ thể rồi Submit tại trang bài đó."; return; }

    localStorage.setItem(EMAIL_KEY, email);
    localStorage.setItem(NAME_KEY, studentName);
    const r = currentScore();
    const record = {
      email: email,
      studentName: studentName,
      course: CONFIG.course,
      folderName: CONFIG.course,
      homeworkName: pageLabel,
      lesson: pageLabel,
      score: r.score,
      total: r.total,
      correct: r.correct,
      wrong: r.wrong,
      wrongAnswers: `Số câu sai: ${r.wrong}`,
      mcCorrect: r.mcCorrect || 0,
      mcWrong: r.mcWrong || 0,
      mcTotal: r.mcTotal || 0,
      speakingCorrect: r.speakingCorrect || 0,
      speakingWrong: r.speakingWrong || 0,
      speakingTotal: r.speakingTotal || 0,
      status: "Submitted",
      submittedAt: new Date().toISOString(),
      pageUrl: location.href
    };
    const btn = $("khtSubmit");
    btn.disabled = true; btn.textContent = "ĐANG GỬI...";
    fetch(CONFIG.sheetsUrl, {
      method: "POST", mode: "no-cors", keepalive: true,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(record)
    }).then(() => {
      status.textContent = `Đã gửi yêu cầu nộp ${pageLabel}. Điểm: ${r.score}/${r.total}.`;
    }).catch(() => {
      status.textContent = "Không gửi được dữ liệu. Vui lòng kiểm tra kết nối mạng và thử lại.";
    }).finally(() => {
      btn.disabled = false; btn.textContent = "SUBMIT HOMEWORK";
    });
  });
  renderScore();
  if (!localStorage.getItem(NAME_KEY) || !localStorage.getItem(EMAIL_KEY)) panel.classList.add("open");
})();
