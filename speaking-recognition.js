/* KID5 SPEAKING BOT — Chrome/Edge SpeechRecognition
   Paragraph/free response: topic relevance + speaking duration >15 seconds.
   Read-after-model/word prompts: transcript word overlap >60%.
   Max 5 attempts per speaking task. Recording alone never awards points.
*/
(function () {
  'use strict';
  if (window.__kidSpeechBridgeLoaded) return;
  window.__kidSpeechBridgeLoaded = true;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const state = {correct:0, wrong:0, evaluated:0};
  window.__KID_SPEAKING_SCORE__ = state;
  const attempts = new WeakMap(), locked = new WeakSet();
  let active = null;
  const STOP = new Set(('the a an and or to of in on at is are my your this that it i you we they he she have has do does say tell talk about describe speak read repeat listen look draw pet home family name color colour like love want with from there here can please what where who when how many much there are there is yes no its their our am be was were for as by').split(' '));
  const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\s'-]/g,' ').replace(/\s+/g,' ').trim();
  const words = s => norm(s).split(' ').filter(w => w && !STOP.has(w) && w.length > 1 && !/^\d+$/.test(w));
  function nearest(btn) {
    let el = btn;
    for (let i=0; i<5 && el && el !== document.body; i++, el=el.parentElement) {
      const t = norm(el.innerText || '');
      if (t.length > 35 && t.length < 4500 && (/record|speaking|talk|speak|voice|microphone/.test(t))) return el;
    }
    return btn.parentElement || document.body;
  }
  function feedback(btn) {
    let el = btn.parentElement && btn.parentElement.querySelector('.kid-speech-feedback');
    if (!el) { el=document.createElement('div'); el.className='kid-speech-feedback'; el.style.cssText='font:700 13px/1.45 Arial,sans-serif;margin:8px 0;color:#475569;'; btn.parentElement.appendChild(el); }
    return el;
  }
  function visible(el) { return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length)); }
  function sampleText(box) {
    const selectors = ['.sample','.model','.speaking-model','.sentence-cards','.sentence-card','[class*="sample" i]','[class*="model" i]'];
    const arr = selectors.flatMap(sel => [...box.querySelectorAll(sel)]).filter(el => visible(el));
    return [...new Set(arr)].map(el=>el.innerText||'').filter(t=>words(t).length>=4).sort((a,b)=>words(b).length-words(a).length)[0] || '';
  }
  function promptText(box, sample) {
    let t = box.innerText || '';
    if (sample) t = t.replace(sample,' ');
    return t.slice(0,1800);
  }
  function classify(box, sample, prompt) {
    const p=norm(prompt);
    const explicitRead = /\b(read|repeat|say the sentence|say these words|read aloud|look at the words|use the words|follow the model|listen and repeat)\b/.test(p);
    if (sample && (explicitRead || /\b(model|sample|sentence starters|sentence cards)\b/.test(p))) return {kind:'read',sample};
    // A visible model is the reference for read-aloud tasks; otherwise treat an open prompt as free paragraph.
    if (sample && /\b(read|repeat|model|sample)\b/.test(p)) return {kind:'read',sample};
    return {kind:'free',sample};
  }
  function topicTokens(prompt) {
    return [...new Set(words(prompt).filter(w=>w.length>=3))].slice(0,18);
  }
  function scoreRead(transcript, sample) {
    const target=words(sample), said=words(transcript);
    if (!target.length || !said.length) return {ok:false, reason:'Chưa nhận diện được lời nói để so sánh với câu mẫu.'};
    const set=new Set(said);
    const hits=target.filter(w=>set.has(w));
    const ratio=hits.length/target.length;
    return {ok:ratio>0.60, ratio, reason:`Khớp ${Math.round(ratio*100)}% từ trong câu mẫu (cần trên 60%).`};
  }
  function scoreFree(transcript, seconds, prompt) {
    const said=words(transcript), topics=topicTokens(prompt);
    if (seconds<=15) return {ok:false,reason:`Bạn mới nói ${seconds.toFixed(1)} giây. Cần nói trên 15 giây.`};
    if (!said.length) return {ok:false,reason:'Chưa nhận diện được nội dung. Hãy nói lại rõ hơn.'};
    const hits=topics.filter(w=>said.includes(w));
    // Require meaningful topic overlap, with a minimum of two topic words where possible.
    const need=Math.min(2, topics.length);
    const ok=need>0 && hits.length>=need;
    return {ok,reason:ok?'Nội dung có từ khóa phù hợp với chủ đề và đủ thời lượng.':`Chưa đủ từ khóa đúng chủ đề (${hits.length}/${need}). Hãy nói rõ hơn về đề bài.`};
  }
  function publish(ok, reason, transcript, mode, seconds) {
    state.evaluated++; if(ok) state.correct++; else state.wrong++;
    window.__KID_SPEAKING_SCORE__={...state};
    document.dispatchEvent(new CustomEvent('kidspeakingchange',{detail:{...state,ok,reason,transcript,mode,seconds}}));
    document.dispatchEvent(new CustomEvent('homeworkscorechange',{detail:{speaking:{...state}}}));
  }
  function start(btn) {
    const fb=feedback(btn);
    if (!SR) { fb.style.color='#b45309'; fb.textContent='Speech Recognition không được hỗ trợ. Hãy dùng Chrome/Edge mới nhất qua HTTPS.'; return; }
    if (locked.has(btn)) { fb.textContent='Câu này đã được chấm và khóa.'; return; }
    if (active) { try { active.rec.stop(); } catch(e) {} }
    const box=nearest(btn), sample=sampleText(box), prompt=promptText(box,sample);
    const mode=classify(box,sample,prompt), rec=new SR();
    rec.lang='en-US'; rec.continuous=true; rec.interimResults=true; rec.maxAlternatives=1;
    const n=(attempts.get(btn)||0)+1;
    active={btn,rec,fb,mode,prompt,transcript:'',started:Date.now(),ended:false};
    fb.style.color='#1d4ed8'; fb.textContent=`🎤 Đang nhận diện lời nói · Lần ${n}/5`;
    rec.onresult=e=>{
      let finalText='';
      for(let i=0;i<e.results.length;i++){ if(e.results[i].isFinal) finalText+=e.results[i][0].transcript+' '; }
      if(finalText.trim()) active.transcript=finalText.trim();
    };
    rec.onerror=e=>{
      if(!active||active.rec!==rec)return;
      if(e.error==='not-allowed'){fb.style.color='#b45309';fb.textContent='Hãy cho phép Chrome sử dụng micro.';}
      else if(e.error!=='no-speech'){fb.style.color='#b45309';fb.textContent='Lỗi nhận diện ('+e.error+'). Hãy thử lại.';}
    };
    rec.onend=()=>{
      if(!active||active.rec!==rec||active.ended)return;
      active.ended=true;
      const elapsed=(Date.now()-active.started)/1000;
      const transcript=active.transcript;
      const tries=(attempts.get(btn)||0)+1; attempts.set(btn,tries);
      const result=mode.kind==='read' ? scoreRead(transcript,mode.sample) : scoreFree(transcript,elapsed,prompt);
      if(result.ok){
        locked.add(btn); fb.style.color='#15803d'; fb.textContent=`✓ ${result.reason} +1 điểm. Bạn nói: ${transcript}`;
        publish(true,result.reason,transcript,mode.kind,elapsed);
      } else if(tries>=5){
        locked.add(btn); fb.style.color='#dc2626'; fb.textContent=`✗ ${result.reason} Đã hết 5 lần thử. Câu này: 0 điểm.`;
        publish(false,result.reason,transcript,mode.kind,elapsed);
      } else {
        fb.style.color='#dc2626'; fb.textContent=`✗ ${result.reason} Còn ${5-tries} lần thử.`;
      }
      active=null;
    };
    try { rec.start(); } catch(e) { active=null; fb.style.color='#b45309'; fb.textContent='Không thể bật nhận diện. Hãy tải lại trang và thử lại.'; }
  }
  function stop() { if(active&&active.rec){ try{active.rec.stop();}catch(e){} } }
  const normBtn=b=>norm(b.innerText||b.getAttribute('aria-label')||b.title);
  document.addEventListener('click',e=>{
    const b=e.target.closest('button'); if(!b||b.closest('#hwScoreBot,#kidHomeworkTracker'))return;
    const t=normBtn(b);
    if(/^(stop|stop recording|finish recording)$/.test(t)||t.startsWith('stop recording')){stop();return;}
    if(/record|start recording/.test(t) && !/recording ready/.test(t)){start(b);}
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
})();