/* Homework Tracker — shared Google Sheet */
(function () {
  "use strict";
  const CONFIG = {
    COURSE: "KID5", // Change to KID6 in the KID6 repository.
    SHEETS_URL: "https://script.google.com/macros/s/AKfycbyvNQ6u5xWGhcAQCkqYJSxKknSmfU5Gl8VE-NNK2MwqL_YEmzZg7VsulEDjWLWrnivl/exec"
  };
  const NAME_KEY = "kid_student_name", EMAIL_KEY = "kid_student_email";
  const fileName = decodeURIComponent(location.pathname.split("/").pop() || document.title);
  const lesson = fileName.replace(/\.html?$/i, "");
  let captured = { score: "Chưa có dữ liệu", wrongAnswers: [] };

  function extractResult() {
    // First read the dedicated score/result element used by many lessons.
    const resultEl = document.querySelector("#result, .result, [data-role='result']");
    const resultText = (resultEl?.innerText || resultEl?.textContent || "").trim();
    const bodyText = document.body?.innerText || "";
    const scorePattern = /(?:Your\s+score|Score|Điểm)\s*:?\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/i;
    const scoreMatch = (resultText.match(scorePattern) || bodyText.match(scorePattern));
    if (scoreMatch) captured.score = `${scoreMatch[1]}/${scoreMatch[2]}`;

    // Lesson pattern confirmed in Kids5_L15: each question is .q,
    // question number is .num, and feedback says "Great job!" or "Try again!".
    const wrong = [];
    document.querySelectorAll(".q").forEach((card, index) => {
      const feedback = card.querySelector(".feedback")?.textContent?.trim().toLowerCase() || "";
      if (feedback && feedback !== "great job!") {
        const number = card.querySelector(".num")?.textContent?.trim();
        const group = (card.dataset.key || "").split("-")[0];
        wrong.push(group ? `${group} - Câu ${number || index + 1}` : `Câu ${number || index + 1}`);
      }
    });
    if (wrong.length) captured.wrongAnswers = [...new Set(wrong)];
    else if (document.querySelectorAll(".q .feedback").length) captured.wrongAnswers = [];

    // Optional explicit result contract for lessons that provide it.
    if (window.HOMEWORK_RESULT) {
      const r = window.HOMEWORK_RESULT;
      if (r.score != null) captured.score = String(r.score);
      if (Array.isArray(r.wrongAnswers)) captured.wrongAnswers = r.wrongAnswers.map(String);
    }
  }

  const observer = new MutationObserver(extractResult);
  function observe() {
    if (document.body) observer.observe(document.body, {
      subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ["class", "aria-label", "data-correct"]
    });
    extractResult();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", observe, { once: true });
  else observe();

  const style = document.createElement("style");
  style.textContent = `#kidsTracker{position:fixed;right:14px;bottom:14px;z-index:2147483000;font:14px/1.45 Arial,sans-serif;color:#172033}#kidsTracker *{box-sizing:border-box}#kidsTracker .kt-toggle{border:0;border-radius:999px;background:#087f5b;color:#fff;padding:13px 18px;font-weight:700;box-shadow:0 5px 20px #0003;cursor:pointer}#kidsTracker .kt-panel{display:none;width:min(340px,calc(100vw - 28px));background:#fff;border:1px solid #dbe3ea;border-radius:16px;padding:16px;box-shadow:0 8px 32px #0003;margin-bottom:10px}#kidsTracker .kt-panel.open{display:block}#kidsTracker input{width:100%;padding:11px;border:1px solid #cbd5e1;border-radius:9px;margin:7px 0 12px}#kidsTracker button.kt-action{width:100%;padding:11px;border:0;border-radius:9px;background:#087f5b;color:#fff;font-weight:700;margin-top:8px;cursor:pointer}#kidsTracker .kt-secondary{background:#334155}#kidsTracker .kt-muted{font-size:12px;color:#64748b}#kidsTracker .kt-notice{font-size:12px;color:#334155;margin-top:10px}`;
  document.head.appendChild(style);
  const root = document.createElement("div");
  root.id = "kidsTracker";
  root.innerHTML = `<div class="kt-panel" id="ktPanel"><strong>📚 NỘP BÀI TẬP</strong><p class="kt-muted">${CONFIG.COURSE} · ${lesson}</p><label>Tên học viên</label><input id="ktName" autocomplete="name" placeholder="Nhập họ và tên"><label>Email</label><input id="ktEmail" type="email" autocomplete="email" placeholder="Nhập email"><button class="kt-action" id="ktSave">Lưu thông tin</button><button class="kt-action" id="ktSubmit">SUBMIT HOMEWORK</button><button class="kt-action kt-secondary" id="ktChange">Đổi học viên</button><p class="kt-notice" id="ktNotice">Nhập tên và email trước khi nộp bài.</p></div><button class="kt-toggle" id="ktToggle">📤 Submit homework</button>`;
  document.body.appendChild(root);
  const panel=root.querySelector("#ktPanel"), nameInput=root.querySelector("#ktName"), emailInput=root.querySelector("#ktEmail"), notice=root.querySelector("#ktNotice");
  function load(){nameInput.value=localStorage.getItem(NAME_KEY)||"";emailInput.value=localStorage.getItem(EMAIL_KEY)||"";}
  function save(){
    const n=nameInput.value.trim(), e=emailInput.value.trim().toLowerCase();
    if(!n){notice.textContent="Bạn hãy nhập tên học viên.";nameInput.focus();return false;}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)){notice.textContent="Bạn hãy nhập email hợp lệ.";emailInput.focus();return false;}
    localStorage.setItem(NAME_KEY,n);localStorage.setItem(EMAIL_KEY,e);return true;
  }
  async function submit(){
    if(!save())return;
    extractResult();
    const payload={
      email:localStorage.getItem(EMAIL_KEY), studentName:localStorage.getItem(NAME_KEY),
      course:CONFIG.COURSE, lesson, score:captured.score,
      wrongAnswers:captured.wrongAnswers.length ? captured.wrongAnswers : ["Không ghi nhận câu sai"]
    };
    notice.textContent=`Đang gửi... Điểm đọc được: ${payload.score}`;
    try {
      await fetch(CONFIG.SHEETS_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(payload)});
      notice.textContent=`Đã gửi. Điểm: ${payload.score}. Câu sai: ${payload.wrongAnswers.join(", ")}`;
    } catch(e) { notice.textContent="Không gửi được. Kiểm tra kết nối và URL Apps Script."; }
  }
  root.querySelector("#ktToggle").onclick=()=>panel.classList.toggle("open");
  root.querySelector("#ktSave").onclick=()=>{if(save())notice.textContent="Đã lưu thông tin.";};
  root.querySelector("#ktSubmit").onclick=submit;
  root.querySelector("#ktChange").onclick=()=>{localStorage.removeItem(NAME_KEY);localStorage.removeItem(EMAIL_KEY);load();panel.classList.add("open");nameInput.focus();};
  load();
  if(!localStorage.getItem(NAME_KEY)||!localStorage.getItem(EMAIL_KEY))panel.classList.add("open");
})();
