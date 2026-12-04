/* KID5 TWO SCORE BOTS
   Multiple Choice Bot reads the lesson's native star counter (correct answers)
   and counts answer-choice groups for its denominator. Speaking Bot is separate.
*/
(function(){
'use strict';if(window.__homeworkScoreBotLoaded)return;window.__homeworkScoreBotLoaded=true;
const css=document.createElement('style');css.textContent=`#hwScoreBot{position:fixed;right:14px;bottom:14px;z-index:2147483000;width:min(320px,calc(100vw - 28px));background:#17366d;color:#fff;border-radius:16px;padding:13px 15px;box-shadow:0 7px 24px #0004;font:13px/1.4 Arial,sans-serif}#hwScoreBot .line{display:flex;justify-content:space-between;gap:8px;align-items:center;margin:3px 0}#hwScoreBot .name{font-weight:900}#hwScoreBot .points{font-size:21px;font-weight:1000;color:#ffe36b;white-space:nowrap}#hwScoreBot .sub{font-size:11px;color:#dbeafe;margin-top:3px}#hwScoreBot .total{border-top:1px solid #6b83a8;margin-top:8px;padding-top:7px}#hwScoreBot .meter{height:7px;background:#45608e;border-radius:20px;overflow:hidden;margin-top:8px}#hwScoreBot .fill{height:100%;background:#36c7a1;width:0}`;document.head.appendChild(css);
const panel=document.createElement('aside');panel.id='hwScoreBot';panel.innerHTML=`<div class="line"><b class="name">📝 Multiple Choice Bot</b><span id="hwMc" class="points">0 / 0</span></div><div class="sub" id="hwMcSub">Điểm lấy từ Star của đề</div><div class="line" style="margin-top:8px"><b class="name">🎤 Speaking Bot</b><span id="hwSp" class="points">0 / 0</span></div><div class="sub" id="hwSpSub">Đúng: 0 · Sai: 0</div><div class="total"><div class="line"><b>🤖 TOTAL HOMEWORK SCORE</b><span id="hwTotal" class="points">0 / 0</span></div><div class="meter"><div id="hwFill" class="fill"></div></div><div class="sub" id="hwStatus">Hai phần được chấm độc lập.</div></div>`;document.body.appendChild(panel);
const $=id=>document.getElementById(id);
function readRatio(el){
 if(!el)return null;
 const t=(el.innerText||el.textContent||'').replace(/,/g,' ').trim();
 let m=t.match(/(\d+)\s*\/\s*(\d+)/);
 return m?{current:Number(m[1]),total:Number(m[2])}:null;
}
function nativeStars(){
 // Prefer the lesson's explicit star counter. Read its number even if emoji/spacing differs.
 const direct=document.querySelector('#stars,[id="star"],[class~="stars"]');
 if(direct){
   const t=(direct.innerText||direct.textContent||'').replace(/,/g,' ').trim();
   const m=t.match(/(\d+)\s*stars?\b/i)||t.match(/(?:⭐|★)\s*(\d+)/);
   if(m)return Number(m[1]);
 }
 const els=[...document.querySelectorAll('#score,#scoreText,#finalScore,#wordsScore,#lookScore,#listenScore,#pictureScore,#vocabScore,#grammarScore,[id*="score" i]')].filter(e=>!e.closest('#hwScoreBot'));
 for(const el of els){const t=(el.innerText||el.textContent||'').trim();let m=t.match(/(\d+)\s*stars?\b/i)||t.match(/(\d+)\s*\/\s*\d+/);if(m)return Number(m[1]);}
 const result=[...document.querySelectorAll('#result,[id*="result" i]')].map(e=>e.textContent||'').join(' ');
 const m=result.match(/(?:earned|score)\s*(\d+)\s*stars?/i);return m?Number(m[1]):null;
}
function nativeActivityTotal(){
 // Read the lesson's own progress counter first (e.g. #count = '1 / 10 words found').
 const ratio=readRatio(document.querySelector('#count'));
 if(ratio)return ratio.total;
 const candidates=['#progressText','#activityCount','#questionCount'];
 for(const sel of candidates){const r=readRatio(document.querySelector(sel));if(r)return r.total;}
 const text=(document.body.innerText||'');
 const m=text.match(/(\d+)\s*\/\s*(\d+)\s*(?:words? found|activities? completed)/i);
 return m?Number(m[2]):0;
}
function choiceGroupCount(){
 // Count distinct answer-choice groups, not individual buttons or word-search cells.
 const selectors=['.choices','.options','.answers','.question-options','.answer-options','[role="radiogroup"]'];
 let groups=new Set();selectors.forEach(s=>document.querySelectorAll(s).forEach(el=>{if(!el.closest('#hwScoreBot')&&el.querySelectorAll('button,[role="radio"],input[type="radio"]').length>=2)groups.add(el);}));
 if(groups.size)return groups.size;
 // fallback: task/question cards containing multiple selectable answers
 const cards=[...document.querySelectorAll('.question,.quiz-question,.mc-question,.task,.question-card')].filter(el=>!el.closest('#hwScoreBot'));
 return cards.filter(el=>el.querySelectorAll('button.choice,button.option,.choice,.option,input[type="radio"]').length>=2).length;
}
function speaking(){return window.__KID_SPEAKING_SCORE__||{correct:0,wrong:0,evaluated:0};}
let last='';
function update(){
 const star=nativeStars(),choiceTotal=choiceGroupCount(),activityTotal=nativeActivityTotal(),mcTotal=choiceTotal||activityTotal,mcCorrect=star===null?0:Math.min(star,mcTotal||star),mcDenom=mcTotal|| (star||0);
 const sp=speaking(),sc=Number(sp.correct)||0,sw=Number(sp.wrong)||0,se=Number(sp.evaluated)||sc+sw;
 const score=mcCorrect+sc,total=mcDenom+se,wrong=Math.max(0,mcDenom-mcCorrect)+sw;
 $('hwMc').textContent=`${mcCorrect} / ${mcDenom}`;$('hwMcSub').textContent=star===null?'Chưa đọc được Star từ đề':`Star của đề: ${star} · Số câu: ${mcDenom}`;
 $('hwSp').textContent=`${sc} / ${se}`;$('hwSpSub').textContent=`Đúng: ${sc} · Sai: ${sw}`;
 $('hwTotal').textContent=`${score} / ${total}`;$('hwFill').style.width=total?`${Math.min(100,score/total*100)}%`:'0%';
 $('hwStatus').textContent=`Trắc nghiệm: ${mcCorrect}/${mcDenom} · Speaking: ${sc}/${se}`;
 const data={score,total,correct:score,wrong,mcCorrect,mcWrong:Math.max(0,mcDenom-mcCorrect),mcTotal:mcDenom,speakingCorrect:sc,speakingWrong:sw,speakingTotal:se,updatedAt:new Date().toISOString()};
 const sig=JSON.stringify(data);if(sig!==last){last=sig;window.HOMEWORK_SCORE_BOT_RESULT=data;document.dispatchEvent(new CustomEvent('homeworkscorechange',{detail:data}));}
}
let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;update();});}
new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','aria-checked','disabled']});
document.addEventListener('click',()=>setTimeout(schedule,100),true);document.addEventListener('kidspeakingchange',schedule);schedule();
})();