/* KIDS HOMEWORK TRACKER — one shared Google Sheet
   Set SHEETS_WEB_APP_URL after deploying the Apps Script Web App.
   Each lesson page may provide:
   window.HOMEWORK_RESULT = { score: "8/10", wrongAnswers: ["Câu 3", "Câu 7"] };
*/
(function () {
  "use strict";

  const CONFIG = {
    course: "KID5", // In the KID6 repository, change this to "KID6".
    sheetsUrl: "https://script.google.com/macros/s/AKfycbyvNQ6u5xWGhcAQCkqYJSxKknSmfU5Gl8VE-NNK2MwqL_YEmzZg7VsulEDjWLWrnivl/exec"
  };
  const STUDENT_KEY = "kid_student_name";
  const EMAIL_KEY = "kid_student_email";
  const pageTitle = document.title || location.pathname.split("/").pop();
  const fileName = decodeURIComponent(location.pathname.split("/").pop() || pageTitle);
  const lesson = fileName.replace(/\.html?$/i, "");

  const style = document.createElement("style");
  style.textContent = `
    #kidsTracker{position:fixed;right:14px;bottom:14px;z-index:2147483000;font:14px/1.45 Arial,sans-serif;color:#172033}
    #kidsTracker *{box-sizing:border-box}
    #kidsTracker .kt-toggle{border:0;border-radius:999px;background:#087f5b;color:#fff;padding:13px 18px;font-weight:700;box-shadow:0 5px 20px #0003;cursor:pointer}
    #kidsTracker .kt-panel{display:none;width:min(340px,calc(100vw - 28px));background:#fff;border:1px solid #dbe3ea;border-radius:16px;padding:16px;box-shadow:0 8px 32px #0003;margin-bottom:10px}
    #kidsTracker .kt-panel.open{display:block}
    #kidsTracker input{width:100%;padding:11px;border:1px solid #cbd5e1;border-radius:9px;margin:7px 0 12px}
    #kidsTracker button.kt-action{width:100%;padding:11px;border:0;border-radius:9px;background:#087f5b;color:#fff;font-weight:700;margin-top:8px;cursor:pointer}
    #kidsTracker .kt-secondary{background:#334155}
    #kidsTracker .kt-muted{font-size:12px;color:#64748b}
    #kidsTracker .kt-notice{font-size:12px;color:#334155;margin-top:10px}
  `;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "kidsTracker";
  root.innerHTML = `
    <div class="kt-panel" id="ktPanel">
      <strong>📚 NỘP BÀI TẬP</strong>
      <p class="kt-muted">${CONFIG.course} · ${lesson}</p>
      <label for="ktName">Tên học viên</label>
      <input id="ktName" autocomplete="name" placeholder="Nhập họ và tên">
      <label for="ktEmail">Email</label>
      <input id="ktEmail" type="email" autocomplete="email" placeholder="Nhập email">
      <button class="kt-action" id="ktSave">Lưu thông tin</button>
      <button class="kt-action" id="ktSubmit">SUBMIT HOMEWORK</button>
      <button class="kt-action kt-secondary" id="ktChange">Đổi học viên</button>
      <p class="kt-notice" id="ktNotice">Nhập tên và email trước khi nộp bài.</p>
    </div>
    <button class="kt-toggle" id="ktToggle">📤 Submit homework</button>
  `;
  document.body.appendChild(root);

  const panel = root.querySelector("#ktPanel");
  const nameInput = root.querySelector("#ktName");
  const emailInput = root.querySelector("#ktEmail");
  const notice = root.querySelector("#ktNotice");

  function loadIdentity() {
    nameInput.value = localStorage.getItem(STUDENT_KEY) || "";
    emailInput.value = localStorage.getItem(EMAIL_KEY) || "";
  }

  function saveIdentity() {
    const name = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    if (!name) {
      notice.textContent = "Bạn hãy nhập tên học viên.";
      nameInput.focus();
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      notice.textContent = "Bạn hãy nhập email hợp lệ.";
      emailInput.focus();
      return false;
    }
    localStorage.setItem(STUDENT_KEY, name);
    localStorage.setItem(EMAIL_KEY, email);
    notice.textContent = "Đã lưu tên và email trên thiết bị này.";
    return true;
  }

  function getResult() {
    const result = window.HOMEWORK_RESULT || {};
    return {
      score: result.score ?? "Chưa có dữ liệu",
      wrongAnswers: Array.isArray(result.wrongAnswers)
        ? result.wrongAnswers
        : (result.wrongAnswers ? [String(result.wrongAnswers)] : [])
    };
  }

  async function submitHomework() {
    if (!saveIdentity()) return;

    if (!CONFIG.sheetsUrl || CONFIG.sheetsUrl.indexOf("PASTE_GOOGLE") === 0) {
      notice.textContent = "Chưa cấu hình URL Google Apps Script.";
      return;
    }

    const result = getResult();
    const payload = {
      email: localStorage.getItem(EMAIL_KEY),
      studentName: localStorage.getItem(STUDENT_KEY),
      course: CONFIG.course,
      lesson: lesson,
      score: result.score,
      wrongAnswers: result.wrongAnswers
    };

    notice.textContent = "Đang gửi bài...";
    try {
      // no-cors is required for Apps Script cross-origin form-style POST.
      await fetch(CONFIG.sheetsUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      notice.textContent = "Đã gửi yêu cầu nộp bài. Hãy kiểm tra Google Sheets để xác nhận.";
    } catch (error) {
      notice.textContent = "Không gửi được. Hãy kiểm tra kết nối và URL Apps Script.";
    }
  }

  root.querySelector("#ktToggle").onclick = () => panel.classList.toggle("open");
  root.querySelector("#ktSave").onclick = saveIdentity;
  root.querySelector("#ktSubmit").onclick = submitHomework;
  root.querySelector("#ktChange").onclick = () => {
    localStorage.removeItem(STUDENT_KEY);
    localStorage.removeItem(EMAIL_KEY);
    loadIdentity();
    panel.classList.add("open");
    nameInput.focus();
  };

  loadIdentity();
  if (!localStorage.getItem(STUDENT_KEY) || !localStorage.getItem(EMAIL_KEY)) {
    panel.classList.add("open");
  }
})();
