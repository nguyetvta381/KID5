/* Shared homework tracker: reads visible score + common incorrect-answer markers. */
(function () {
  "use strict";
  const CONFIG = { COURSE: "KID5", SHEETS_URL: "https://script.google.com/macros/s/AKfycbyvNQ6u5xWGhcAQCkqYJSxKknSmfU5Gl8VE-NNK2MwqL_YEmzZg7VsulEDjWLWrnivl/exec" };
  const NAME_KEY = "kid_student_name", EMAIL_KEY = "kid_student_email";
  const fileName = decodeURIComponent(location.pathname.split("/").pop() || document.title);
  const lesson = fileName.replace(/\.html?$/i, "");
  let captured = { score: "Chưa có dữ liệu", wrongAnswers: [] };

  function extractResult() {
    const text = document.body ? document.body.innerText : "";
    const scoreMatches = [...text.matchAll(/(?:Your\s+score|Your\s+Score|Score|Điểm)\s*:?\s*(\d+)\s*\/\s*(\d+)/gi)];
    if (scoreMatches.length) {
      const m = scoreMatches[scoreMatches.length - 1];
      captured.score = `${m[1]}/${m[2]}`;
    }
    const wrong = new Set();
    const markers = document.querySelectorAll('.wrong, [data-correct="false"], [aria-label*="incorrect" i]');
    markers.forEach(el => {
      let node = el;
      for (let i=0; i<6 && node && node !== document.body; i++, node=node.parentElement) {
        if (node.matches && node.matches('.question, .q, .question-card, [data-n], [data-question], .quiz-question, .item')) break;
      }
      const box = node && node !== document.body ? node : el.parentElement;
      let label = '';
      if (box) {
        const dataNo = box.getAttribute('data-n') || box.getAttribute('data-question') || box.getAttribute('data-q');
        const visible = (box.innerText || '').trim().replace(/\s+/g, ' ');
        const numbered = visible.match(/(?:^|\s)(?:Question\s*)?(\d{1,2})[.)\s]/i);
        label = dataNo ? `Câu ${dataNo}` : numbered ? `Câu ${numbered[1]}` : '';
      }
      if (!label) {
        const parentText = (el.parentElement?.innerText || '').trim().replace(/\s+/g,' ');
        const numbered = parentText.match(/(?:^|\s)(?:Question\s*)?(\d{1,2})[.)\s]/i);
        if (numbered) label = `Câu ${numbered[1]}`;
      }
      if (label) wrong.add(label);
    });
    if (window.HOMEWORK_RESULT) {
      const r = window.HOMEWORK_RESULT;
      if (r.score != null) captured.score = String(r.score);
      if (Array.isArray(r.wrongAnswers)) captured.wrongAnswers = r.wrongAnswers.map(String);
    }
    if (wrong.size) captured.wrongAnswers = [...wrong].sort((a,b)=>Number(a.match(/\d+/)?.[0]||0)-Number(b.match(/\d+/)?.[0]||0));
  }

  // Observe result text/classes as each lesson runs its own Check Answers function.
  const observer = new MutationObserver(() => extractResult());
  function startObserver() {
    if (document.body) observer.observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['class','aria-label','data-correct']});
    extractResult();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObserver, {once:true}); else startObserver();

  const style = document.createElement('style');
  style.textContent = `#kidsTracker{position:fixed;right:14px;bottom:14px;z-index:2147483000;font:14px/1.45 Arial,sans-serif;color:#172033}#kidsTracker *{box-sizing:border-box}#kidsTracker .kt-toggle{border:0;border-radius:999px;background:#087f5b;color:#fff;padding:13px 18px;font-weight:700;box-shadow:0 5px 20px #0003;cursor:pointer}#kidsTracker .kt-panel{display:none;width:min(340px,calc(100vw - 28px));background:#fff;border:1px solid #dbe3ea;border-radius:16px;padding:16px;box-shadow:0 8px 32px #0003;margin-bottom:10px}#kidsTracker .kt-panel.open{display:block}#kidsTracker input{width:100%;padding:11px;border:1px solid #cbd5e1;border-radius:9px;margin:7px 0 12px}#kidsTracker button.kt-action{width:100%;padding:11px;border:0;border-radius:9px;background:#087f5b;color:#fff;font-weight:700;margin-top:8px;cursor:pointer}#kidsTracker .kt-secondary{background:#334155}#kidsTracker .kt-muted{font-size:12px;color:#64748b}#kidsTracker .kt-notice{font-size:12px;color:#334155;margin-top:10px}`;
  document.head.appendChild(style);
  const root = document.createElement('div'); root.id='kidsTracker';
  root.innerHTML=`<div class="kt-panel" id="ktPanel"><strong>📚 NỘP BÀI TẬP</strong><p class="kt-muted">${CONFIG.COURSE} · ${lesson}</p><label>Tên học viên</label><input id="ktName" autocomplete="name" placeholder="Nhập họ và tên"><label>Email</label><input id="ktEmail" type="email" autocomplete="email" placeholder="Nhập email"><button class="kt-action" id="ktSave">Lưu thông tin</button><button class="kt-action" id="ktSubmit">SUBMIT HOMEWORK</button><button class="kt-action kt-secondary" id="ktChange">Đổi học viên</button><p class="kt-notice" id="ktNotice">Nhập tên và email trước khi nộp bài.</p></div><button class="kt-toggle" id="ktToggle">📤 Submit homework</button>`;
  document.body.appendChild(root);
  const panel=root.querySelector('#ktPanel'), nameInput=root.querySelector('#ktName'), emailInput=root.querySelector('#ktEmail'), notice=root.querySelector('#ktNotice');
  function load(){nameInput.value=localStorage.getItem(NAME_KEY)||'';emailInput.value=localStorage.getItem(EMAIL_KEY)||'';}
  function save(){const n=nameInput.value.trim(),e=emailInput.value.trim().toLowerCase();if(!n){notice.textContent='Bạn hãy nhập tên học viên.';nameInput.focus();return false;}if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)){notice.textContent='Bạn hãy nhập email hợp lệ.';emailInput.focus();return false;}localStorage.setItem(NAME_KEY,n);localStorage.setItem(EMAIL_KEY,e);notice.textContent='Đã lưu thông tin.';return true;}
  async function submit(){if(!save())return;extractResult();const payload={email:localStorage.getItem(EMAIL_KEY),studentName:localStorage.getItem(NAME_KEY),course:CONFIG.COURSE,lesson,score:captured.score,wrongAnswers:captured.wrongAnswers.length?captured.wrongAnswers:['Không ghi nhận câu sai']};notice.textContent='Đang gửi bài...';try{await fetch(CONFIG.SHEETS_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});notice.textContent=`Đã gửi. Điểm ghi nhận: ${captured.score}. Câu sai: ${payload.wrongAnswers.join(', ')}`;}catch(e){notice.textContent='Không gửi được. Kiểm tra kết nối và URL Apps Script.';}}
  root.querySelector('#ktToggle').onclick=()=>panel.classList.toggle('open');root.querySelector('#ktSave').onclick=save;root.querySelector('#ktSubmit').onclick=submit;root.querySelector('#ktChange').onclick=()=>{localStorage.removeItem(NAME_KEY);localStorage.removeItem(EMAIL_KEY);load();panel.classList.add('open');nameInput.focus();};
  load();if(!localStorage.getItem(NAME_KEY)||!localStorage.getItem(EMAIL_KEY))panel.classList.add('open');
})();
