/* KID5 TWO INDEPENDENT SCORE BOTS — MC + Speaking */
(function(){
'use strict'; if(window.__homeworkScoreBotLoaded)return; window.__homeworkScoreBotLoaded=true;
const style=document.createElement('style');style.textContent=`
#hwScoreBot{position:fixed;right:14px;bottom:14px;z-index:2147483000;width:min(320px,calc(100vw - 28px));background:#17366d;color:#fff;border-radius:16px;padding:13px 15px;box-shadow:0 7px 24px #0004;font:13px/1.4 Arial,sans-serif}
#hwScoreBot .line{display:flex;justify-content:space-between;gap:8px;align-items:center;margin:3px 0}
#hwScoreBot .name{font-weight:900}#hwScoreBot .points{font-size:21px;font-weight:1000;color:#ffe36b;white-space:nowrap}
#hwScoreBot .sub{font-size:11px;color:#dbeafe;margin-top:3px}#hwScoreBot .total{border-top:1px solid #6b83a8;margin-top:8px;padding-top:7px}
#hwScoreBot .meter{height:7px;background:#45608e;border-radius:20px;overflow:hidden;margin-top:8px}#hwScoreBot .fill{height:100%;width:0;background:#36c7a1}
`;document.head.appendChild(style);
const box=document.createElement('aside');box.id='hwScoreBot';box.innerHTML=`
<div class="line"><span class="name">📝 Multiple Choice Bot</span><span id="hwMc" class="points">0 / 0</span></div>
<div class="sub" id="hwMcSub">Đúng: 0 · Sai: 0</div>
<div class="line" style="margin-top:8px"><span class="name">🎤 Speaking Bot</span><span id="hwSp" class="points">0 / 0</span></div>
<div class="sub" id="hwSpSub">Đúng: 0 · Sai: 0</div>
<div class="total"><div class="line"><b>🤖 TOTAL HOMEWORK SCORE</b><span id="hwTotal" class="points">0 / 0</span></div>
<div class="meter"><div id="hwFill" class="fill"></div></div><div class="sub" id="hwStatus">Trắc nghiệm và Speaking được chấm độc lập.</div></div>`;
document.body.appendChild(box);const $=id=>document.getElementById(id);
function countFeedback(){
 const nodes=[...document.querySelectorAll('.feedback,.answer-feedback,[data-feedback],[data-result]')].filter(el=>!el.closest('#hwScoreBot,#kidHomeworkTracker'));
 let correct=0,wrong=0;
 nodes.forEach(el=>{
  const txt=(el.innerText||el.textContent||'').trim().toLowerCase();
  const cls=String(el.className||'').toLowerCase();
  const state=(el.getAttribute('data-result')||el.getAttribute('data-feedback')||'').toLowerCase();
  const good=/(^|\s)(good|correct|right|success|passed)(\s|$)/.test(cls)||/^(correct|right|success|good)$/.test(state)||/^(correct!?|excellent!?|well done!?)/.test(txt);
  const bad=/(^|\s)(bad|wrong|incorrect|error|fail)(\s|$)/.test(cls)||/^(wrong|incorrect|error|bad|fail)$/.test(state)||/^(try again|incorrect|wrong|the correct answer)/.test(txt);
  if(good)correct++;else if(bad)wrong++;
 });
 if(!correct&&!wrong){
  const cells=[...document.querySelectorAll('.letter.correct,.letter.found,.grid-cell.correct,.grid-cell.found,[data-word-found="true"]')].filter(el=>!el.closest('#hwScoreBot'));
  if(cells.length)correct=cells.length;
 }
 return {correct,wrong,evaluated:correct+wrong};
}
let queued=false,last='';
function update(){
 queued=false;const mc=countFeedback();const sp=window.__KID_SPEAKING_SCORE__||{correct:0,wrong:0,evaluated:0};
 const sc=Number(sp.correct)||0,sw=Number(sp.wrong)||0,se=Number(sp.evaluated)||sc+sw;
 const score=mc.correct+sc,total=mc.evaluated+se,wrong=mc.wrong+sw;
 $('hwMc').textContent=`${mc.correct} / ${mc.evaluated}`;$('hwMcSub').textContent=`Đúng: ${mc.correct} · Sai: ${mc.wrong}`;
 $('hwSp').textContent=`${sc} / ${se}`;$('hwSpSub').textContent=`Đúng: ${sc} · Sai: ${sw}`;
 $('hwTotal').textContent=`${score} / ${total}`;$('hwFill').style.width=total?`${Math.max(0,Math.min(100,score/total*100))}%`:'0%';
 $('hwStatus').textContent=`Trắc nghiệm: ${mc.correct}/${mc.evaluated} · Speaking: ${sc}/${se}`;
 const result={score,total,correct:score,wrong,mcCorrect:mc.correct,mcWrong:mc.wrong,mcTotal:mc.evaluated,speakingCorrect:sc,speakingWrong:sw,speakingTotal:se,updatedAt:new Date().toISOString()};
 const sig=JSON.stringify(result);if(sig!==last){last=sig;window.HOMEWORK_SCORE_BOT_RESULT=result;document.dispatchEvent(new CustomEvent('homeworkscorechange',{detail:result}));}
}
function schedule(){if(queued)return;queued=true;requestAnimationFrame(update);}
new MutationObserver(rs=>{if(rs.some(r=>{const t=r.target.nodeType===1?r.target:r.target.parentElement;return t&&!t.closest('#hwScoreBot,#kidHomeworkTracker')}))schedule();}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','data-result','data-feedback','data-word-found']});
document.addEventListener('click',()=>setTimeout(schedule,80),true);document.addEventListener('kidspeakingchange',schedule);schedule();
})();