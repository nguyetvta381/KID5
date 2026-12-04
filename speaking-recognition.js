/* KID5 SPEAKING BOT — explicit task rules
   Listen & Say (word/phrase/sentence): transcript overlap >60% against displayed target.
   Guided free paragraph: relevant topic AND duration >15 seconds.
   Max 5 attempts. Recording-only tasks are not automatically awarded.
*/
(function(){
'use strict';
if(window.__kidSpeechBridgeLoaded)return;window.__kidSpeechBridgeLoaded=true;
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const state={correct:0,wrong:0,evaluated:0};window.__KID_SPEAKING_SCORE__=state;
const attempts=new WeakMap(),locked=new WeakSet();let active=null;
const STOP=new Set(('the a an and or to of in on at is are my your this that it i you we they he she have has do does say tell talk about describe speak read repeat listen look draw pet home family name color colour like love want with from there here can please what where who when how many much its their our am be was were for as by then your').split(' '));
const norm=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\s'-]/g,' ').replace(/\s+/g,' ').trim();
const words=s=>norm(s).split(' ').filter(w=>w&&!STOP.has(w)&&w.length>1&&!/^\d+$/.test(w));
function nearest(btn){let el=btn;for(let i=0;i<6&&el&&el!==document.body;i++,el=el.parentElement){let t=el.innerText||'';if(t.length>15&&t.length<5000&&/record|speaking|talk|speak|voice|microphone/i.test(t))return el;}return btn.parentElement||document.body;}
function feedback(btn){let el=btn.parentElement.querySelector('.kid-speech-feedback');if(!el){el=document.createElement('div');el.className='kid-speech-feedback';el.style.cssText='font:700 13px/1.45 Arial,sans-serif;margin:8px 0;color:#475569;';btn.parentElement.appendChild(el);}return el;}
function visible(el){return !!(el&&(el.offsetWidth||el.offsetHeight||el.getClientRects().length));}
function getTarget(box){
 const sels=['.sample','.model','.speaking-model','.sentence-cards','.sentence-card','[class*="sample" i]','[class*="model" i]'];
 let els=sels.flatMap(s=>[...box.querySelectorAll(s)]).filter(visible);
 let candidate=[...new Set(els)].map(e=>e.innerText||'').filter(t=>words(t).length>=1).sort((a,b)=>words(b).length-words(a).length)[0];
 if(candidate)return candidate;
 const lines=(box.innerText||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).filter(x=>!/(record|stop|listen|play|ready|microphone|speaking sample|guiding questions|try again)/i.test(x));
 // For Listen & Say cards, the displayed word/phrase/sentence is normally the first content line.
 return lines.find(x=>words(x).length>=1&&words(x).length<=35)||'';
}
function classify(box,target){
 const t=norm(box.innerText||'');
 // A paragraph task is specifically a guided picture/topic response, not a Listen & Say card.
 const free=/guiding questions|answer the questions|talk about your|describe your|look at your picture|speak about your/i.test(t);
 return free?{kind:'free',target}:{kind:'read',target};
}
function topicTerms(box){
 const raw=(box.innerText||'').split(/\n+/).filter(x=>/guiding questions|what |where |who |why |how |describe|talk about|look at/i.test(x)).join(' ');
 let toks=[...new Set(words(raw))];
 if(!toks.length)toks=[...new Set(words(box.innerText||''))];
 return toks.filter(w=>w.length>=3).slice(0,25);
}
function scoreRead(transcript,target){
 const a=words(target),b=words(transcript);if(!a.length||!b.length)return{ok:false,reason:'Chưa nhận diện được lời nói để so sánh với nội dung mẫu.'};
 const set=new Set(b),hits=a.filter(w=>set.has(w)),ratio=hits.length/a.length;
 return{ok:ratio>0.60,reason:`Khớp ${Math.round(ratio*100)}% nội dung mẫu (cần trên 60%).`};
}
function scoreFree(transcript,seconds,box){
 if(seconds<=15)return{ok:false,reason:`Bạn nói ${seconds.toFixed(1)} giây. Cần nói trên 15 giây.`};
 const said=words(transcript);if(!said.length)return{ok:false,reason:'Chưa nhận diện được nội dung lời nói.'};
 const topic=topicTerms(box),hits=topic.filter(w=>said.includes(w));
 const need=Math.min(2,topic.length);
 const ok=need>0&&hits.length>=need;
 return{ok,reason:ok?'Nội dung phù hợp chủ đề và thời lượng trên 15 giây.':`Nội dung chưa đủ từ khóa đúng chủ đề (${hits.length}/${need}).`};
}
function publish(ok,reason,transcript,kind,seconds){
 state.evaluated++;if(ok)state.correct++;else state.wrong++;
 window.__KID_SPEAKING_SCORE__={...state};
 document.dispatchEvent(new CustomEvent('kidspeakingchange',{detail:{...state,ok,reason,transcript,kind,seconds}}));
 document.dispatchEvent(new CustomEvent('homeworkscorechange',{detail:{speaking:{...state}}}));
}
function start(btn){
 const fb=feedback(btn);if(!SR){fb.style.color='#b45309';fb.textContent='Chrome/Edge cần hỗ trợ Speech Recognition và trang HTTPS.';return;}
 if(locked.has(btn)){fb.textContent='Câu này đã được chấm.';return;}
 if(active){try{active.rec.stop();}catch(e){}}
 const box=nearest(btn),target=getTarget(box),mode=classify(box,target),rec=new SR(),n=(attempts.get(btn)||0)+1;
 active={btn,rec,fb,mode,box,transcript:'',started:Date.now(),ended:false};
 fb.style.color='#1d4ed8';fb.textContent=`🎤 Đang nhận diện · Lần ${n}/5`;
 rec.lang='en-US';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;
 rec.onresult=e=>{let txt='';for(let i=0;i<e.results.length;i++)if(e.results[i].isFinal)txt+=e.results[i][0].transcript+' ';if(txt.trim())active.transcript=txt.trim();};
 rec.onerror=e=>{if(!active||active.rec!==rec)return;if(e.error==='not-allowed'){fb.textContent='Hãy cho phép trình duyệt sử dụng micro.';fb.style.color='#b45309';}else if(e.error!=='no-speech'){fb.textContent=`Lỗi nhận diện (${e.error}). Hãy thử lại.`;fb.style.color='#b45309';}};
 rec.onend=()=>{
  if(!active||active.rec!==rec||active.ended)return;active.ended=true;
  const seconds=(Date.now()-active.started)/1000,transcript=active.transcript,tries=(attempts.get(btn)||0)+1;attempts.set(btn,tries);
  const result=mode.kind==='free'?scoreFree(transcript,seconds,box):scoreRead(transcript,target);
  if(result.ok){locked.add(btn);fb.style.color='#15803d';fb.textContent=`✓ ${result.reason} +1 điểm. Nhận diện: ${transcript}`;publish(true,result.reason,transcript,mode.kind,seconds);}
  else if(tries>=5){locked.add(btn);fb.style.color='#dc2626';fb.textContent=`✗ ${result.reason} Hết 5 lần thử: 0 điểm.`;publish(false,result.reason,transcript,mode.kind,seconds);}
  else{fb.style.color='#dc2626';fb.textContent=`✗ ${result.reason} Còn ${5-tries} lần thử.`;}
  active=null;
 };
 try{rec.start();}catch(e){active=null;fb.style.color='#b45309';fb.textContent='Không thể bật nhận diện. Hãy tải lại trang.';}
}
function stop(){if(active&&active.rec)try{active.rec.stop();}catch(e){}}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.closest('#hwScoreBot,#kidHomeworkTracker'))return;
 const t=norm(b.innerText||b.getAttribute('aria-label')||b.title);
 if(/^stop$|stop recording|finish recording/.test(t)){stop();return;}
 if(/record|start recording/.test(t)&&!/recording ready/.test(t))start(b);
},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
})();