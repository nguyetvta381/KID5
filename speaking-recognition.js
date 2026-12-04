/* KID5 Chrome Speech Recognition bridge. Uses browser SpeechRecognition; no API key. */
(function(){
 'use strict'; if(window.__kidSpeechBridgeLoaded)return; window.__kidSpeechBridgeLoaded=true;
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 const state={correct:0,wrong:0,evaluated:0};
 window.__KID_SPEAKING_SCORE__=state;
 const attempts=new WeakMap(), locked=new WeakSet(); let active=null;
 const norm=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\s'-]/g,' ').replace(/\s+/g,' ').trim();
 const stopWords=new Set(('the a an and or to of in on at is are my your this that it i you we they he she have has do does say tell talk about describe speak read repeat listen look draw pet home family name color colour like love want with from there here can please what where who when how').split(' '));
 function containerFor(btn){return btn.closest('.question,.qcard,.task,.record,.speaking,.card,section,article,li,[class*="question" i],[class*="task" i]')||btn.parentElement||document.body}
 function contextFor(btn){let el=containerFor(btn),t=(el.innerText||el.textContent||'').trim(); if(t.length<35&&el.parentElement)t=(el.parentElement.innerText||el.parentElement.textContent||t).trim(); return t.slice(0,1800)}
 function expectedWords(ctx){let n=norm(ctx),out=[];
   const patterns=[/(?:say|read|repeat|pronounce|speak)\s+(?:the word\s+)?([a-z]+(?:[-'][a-z]+)?)/g,/(?:word is|answer is|say)\s*[:：]?\s*([a-z]+(?:[-'][a-z]+)?)/g];
   patterns.forEach(p=>{let m;while((m=p.exec(n)))if(m[1].length>1&&!stopWords.has(m[1]))out.push(m[1])});
   // Keep likely vocabulary tokens emphasized in the task card.
   return [...new Set(out)];
 }
 function relevantTokens(ctx){return [...new Set(norm(ctx).split(' ').filter(w=>w.length>=3&&!stopWords.has(w)&&!/^\d+$/.test(w)))].slice(0,35)}
 function scoreTranscript(transcript,ctx){const said=norm(transcript), words=said.split(' ').filter(Boolean), expected=expectedWords(ctx);
   if(!said)return {ok:false,reason:'Mình chưa nghe rõ. Bạn thử nói lại nhé.'};
   if(expected.length && words.length<=4){const ok=expected.some(w=>said===w||said.includes(w)||w.includes(said));return {ok,reason:ok?'Great! I heard the target word.':'Chưa khớp từ cần nói: '+expected.slice(0,3).join(', ')+'.'};}
   // Short utterances without an explicit target: require a meaningful overlap with task vocabulary.
   const tokens=relevantTokens(ctx); const hits=tokens.filter(w=>said.split(' ').some(x=>x===w||x.startsWith(w)||w.startsWith(x)));
   if(words.length<=3){const ok=hits.length>=1;return {ok,reason:ok?'Good! Your answer matches the task.':'Câu trả lời chưa khớp từ khóa của bài.'};}
   // Long speaking: assess relevance, not verbatim matching. Require 2 task-related words or 1 distinctive phrase.
   const ok=hits.length>=2 || (hits.length>=1 && words.length>=7);
   return {ok,reason:ok?'Good job! Your speaking is relevant to the task.':'Nội dung chưa đủ ý liên quan đề bài. Hãy nói thêm ý chính nhé.'};
 }
 function ensureFeedback(btn){let el=btn.parentElement.querySelector('.kid-speech-feedback'); if(!el){el=document.createElement('div');el.className='kid-speech-feedback';el.style.cssText='font:700 13px/1.4 Arial,sans-serif;margin:7px 0;color:#475569;';btn.parentElement.appendChild(el)}return el}
 function publish(ok,feedback){state.evaluated++; if(ok)state.correct++;else state.wrong++; window.__KID_SPEAKING_SCORE__={...state}; document.dispatchEvent(new CustomEvent('kidspeakingchange',{detail:{...state,ok,feedback}})); document.dispatchEvent(new CustomEvent('homeworkscorechange',{detail:{speaking:{...state}}}));}
 function begin(btn){if(!SR){ensureFeedback(btn).textContent='Speech Recognition không được hỗ trợ. Hãy dùng Chrome/Edge mới nhất qua HTTPS.';return}
   if(active && active.rec){try{active.rec.stop()}catch(e){}}
   let rec=new SR(); rec.lang='en-US'; rec.continuous=false; rec.interimResults=false; rec.maxAlternatives=3;
   const box=containerFor(btn),ctx=contextFor(btn),fb=ensureFeedback(btn),prev=attempts.get(btn)||0;
   if(locked.has(btn)){fb.textContent='Bạn đã hoàn thành lượt nói cho câu này.';return}
   active={btn,rec,ctx,fb,transcript:'',finished:false};
   fb.style.color='#1d4ed8'; fb.textContent=`🎤 Đang nghe... Lần thử ${prev+1}/5. Hãy nói tiếng Anh.`;
   rec.onresult=e=>{let arr=[...e.results].flatMap(r=>[...r]).sort((a,b)=>(b.confidence||0)-(a.confidence||0));active.transcript=arr[0]?.transcript||'';};
   rec.onerror=e=>{fb.style.color='#b45309';fb.textContent=e.error==='not-allowed'?'Bạn cần cho phép Chrome sử dụng micro.':'Không nhận diện được giọng nói ('+e.error+'). Hãy thử lại.'; if(active&&active.rec===rec)active=null;};
   rec.onend=()=>{if(!active||active.rec!==rec||active.finished)return;active.finished=true;let transcript=active.transcript;const n=(attempts.get(btn)||0)+1;attempts.set(btn,n);const result=scoreTranscript(transcript,ctx);
     if(result.ok){locked.add(btn);fb.style.color='#15803d';fb.textContent='✓ '+result.reason+' ('+transcript+') +1 điểm';publish(true,result.reason);}
     else if(n>=5){locked.add(btn);fb.style.color='#dc2626';fb.textContent='✗ '+result.reason+' Đã hết 5 lần thử. Câu này: 0 điểm.'+(transcript?' Bạn đã nói: '+transcript:'');publish(false,result.reason);}
     else{fb.style.color='#dc2626';fb.textContent='✗ '+result.reason+' ('+(transcript||'Không nhận diện được')+'). Còn '+(5-n)+' lần thử.';}
     active=null;
   };
   try{rec.start()}catch(e){fb.style.color='#b45309';fb.textContent='Không thể bật nhận diện giọng nói. Hãy thử tải lại trang.';active=null;}
 }
 function stopActive(){if(active&&active.rec){try{active.rec.stop()}catch(e){}}}
 function isRecord(btn){const t=norm(btn.innerText||btn.getAttribute('aria-label')||btn.title);return /^(record|start recording|record my speaking|start|record again|start recording now)$/.test(t)||/record|start recording/.test(t)}
 function isStop(btn){const t=norm(btn.innerText||btn.getAttribute('aria-label')||btn.title);return /^(stop|stop recording|finish recording)$/.test(t)||/^stop recording/.test(t)}
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('#hwScoreBot,#kidHomeworkTracker'))return;if(isStop(b)){stopActive();return}if(isRecord(b)){begin(b)}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopActive()});
})();
