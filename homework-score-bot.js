/* FREETALK ENGLISH — Homework Score Bot v2
   Counts explicit per-question feedback, never generic .correct answer keys.
   This prevents a correct-option styling class from being mistaken for a student's answer.
*/
(function () {
  'use strict';
  if (window.__homeworkScoreBotLoaded) return;
  window.__homeworkScoreBotLoaded = true;

  const style = document.createElement('style');
  style.textContent = `
    #hwScoreBot{position:fixed;right:14px;bottom:14px;z-index:2147483000;width:min(300px,calc(100vw - 28px));background:#17366d;color:#fff;border-radius:16px;padding:13px 15px;box-shadow:0 7px 24px #0004;font:14px/1.4 Arial,sans-serif}
    #hwScoreBot .top{display:flex;align-items:center;justify-content:space-between;gap:8px}#hwScoreBot .name{font-weight:900}#hwScoreBot .points{font-size:22px;font-weight:1000;color:#ffe36b;white-space:nowrap}
    #hwScoreBot .sub{font-size:12px;color:#dbeafe;margin-top:5px}#hwScoreBot .meter{height:7px;background:#45608e;border-radius:20px;overflow:hidden;margin-top:9px}#hwScoreBot .fill{height:100%;width:0;background:#36c7a1;transition:width .2s}#hwScoreBot .status{font-size:12px;margin-top:7px;color:#e2e8f0}
  `;
  document.head.appendChild(style);
  const box = document.createElement('aside');
  box.id = 'hwScoreBot';
  box.innerHTML = '<div class="top"><div class="name">🤖 Homework Score Bot</div><div class="points" id="hwPoints">0 / 0</div></div><div class="sub" id="hwBreakdown">Complete and check the activities.</div><div class="meter"><div class="fill" id="hwFill"></div></div><div class="status" id="hwStatus">Green = correct · Red = incorrect</div>';
  document.body.appendChild(box);
  const $ = id => document.getElementById(id);

  function readPublishedScore() {
    const selectors = ['#score', '.score', '#result', '.result', '[id*="score" i]'];
    const nodes = [...new Set(selectors.flatMap(s => [...document.querySelectorAll(s)]))].filter(el => !el.closest('#hwScoreBot'));
    for (let i = nodes.length - 1; i >= 0; i--) {
      const text = (nodes[i].innerText || nodes[i].textContent || '').trim();
      let m = text.match(/(?:you\s+got|score|result|điểm)[^\d]*(\d+)\s+(?:out\s+of|\/|trên)\s+(\d+)/i);
      if (m) return { score: +m[1], total: +m[2] };
      m = text.match(/(\d+)\s*\/\s*(\d+)/);
      if (m) return { score: +m[1], total: +m[2] };
    }
    return null;
  }

  function countExplicitFeedback() {
    // Feedback nodes are per-question and represent the learner's evaluated response.
    const feedbackNodes = [...document.querySelectorAll('.feedback, .answer-feedback, [data-feedback], [data-result]')]
      .filter(el => !el.closest('#hwScoreBot'));
    let correct = 0, wrong = 0, evaluated = 0;
    feedbackNodes.forEach(el => {
      const text = (el.innerText || el.textContent || '').trim().toLowerCase();
      const cls = (el.className && String(el.className).toLowerCase()) || '';
      const state = (el.getAttribute('data-result') || el.getAttribute('data-feedback') || '').toLowerCase();
      const isGood = /(^|\s)(good|correct|right|success|passed)(\s|$)/.test(cls) || /^(correct|right|success|good)$/.test(state) || /^(correct!?|excellent!?|well done!?)/.test(text);
      const isBad = /(^|\s)(bad|wrong|incorrect|error|fail)(\s|$)/.test(cls) || /^(wrong|incorrect|error|bad|fail)$/.test(state) || /^(try again|incorrect|wrong|the correct answer)/.test(text);
      if (isGood) { correct++; evaluated++; }
      else if (isBad) { wrong++; evaluated++; }
    });
    // Some word-search activities mark selected letters directly and have no feedback node.
    if (!evaluated) {
      const cells = [...document.querySelectorAll('.letter.correct, .letter.found, .grid-cell.correct, .grid-cell.found, [data-word-found="true"]')]
        .filter(el => !el.closest('#hwScoreBot'));
      if (cells.length) return { correct: cells.length, wrong: 0, evaluated: cells.length };
    }
    return { correct, wrong, evaluated };
  }

  let queued = false, last = '';
  function update() {
    queued = false;
    const published = readPublishedScore();
    const marks = countExplicitFeedback();
    let score, total;
    if (published) { score = published.score; total = published.total; }
    else { score = marks.correct; total = marks.evaluated; }
    const speaking = window.__KID_SPEAKING_SCORE__ || {correct:0, wrong:0, evaluated:0};
    score += Number(speaking.correct || 0); total += Number(speaking.evaluated || 0);
    const correctAll = marks.correct + Number(speaking.correct || 0);
    const wrong = marks.wrong + Number(speaking.wrong || 0);
    $('hwPoints').textContent = `${score} / ${total}`;
    $('hwBreakdown').textContent = (marks.evaluated + Number(speaking.evaluated || 0)) ? `Correct: ${correctAll} · Incorrect: ${wrong}` : 'Waiting for checked answers.';
    $('hwFill').style.width = total ? `${Math.max(0, Math.min(100, score / total * 100))}%` : '0%';
    $('hwStatus').textContent = wrong ? `Correct: ${marks.correct} · Incorrect: ${wrong}` : 'Green = correct · Red = incorrect';
    const result = { score, total, correct: correctAll, wrong, updatedAt: new Date().toISOString() };
    const sig = JSON.stringify({ score, total, correct: correctAll, wrong });
    if (sig !== last) {
      last = sig;
      window.HOMEWORK_SCORE_BOT_RESULT = result;
      document.dispatchEvent(new CustomEvent('homeworkscorechange', { detail: result }));
    }
  }
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(update); }
  const observer = new MutationObserver(records => {
    if (records.some(r => {
      const t = r.target.nodeType === 1 ? r.target : r.target.parentElement;
      return t && !t.closest('#hwScoreBot, #kidHomeworkTracker');
    })) schedule();
  });
  observer.observe(document.body, { subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['class','data-result','data-feedback','data-word-found'] });
  document.addEventListener('click', () => setTimeout(schedule, 60), true);
  document.addEventListener('kidspeakingchange', schedule);
  schedule();
})();
