/** @file Practice, dashboard, verb list and account screens. */
/* ---------- saved data ---------- */
let USER=null,ACCOUNT=null,CFG,VOICE="";
/** @brief Read a setting from this browser, separate for each user. */
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem("fvd_"+USER.uid+"_"+k))??d}catch(e){return d}};
/** @brief Write a setting to this browser, separate for each user. */
const keep=(k,v)=>{try{localStorage.setItem("fvd_"+USER.uid+"_"+k,JSON.stringify(v))}catch(e){}};

/* ---------- saved tests: a copy in this browser and in the account ---------- */
const STORE=new Map();
load("tests",[]).forEach(t=>STORE.set(t.id,t));
const tests=()=>[...STORE.values()].filter(t=>t.a>0&&t.at>0).sort((x,y)=>x.at-y.at);
const saveLocal=()=>keep("tests",[...STORE.values()]);
let COL=null,sync="local",writing=false;
const pending=new Set();
function putTest(t){STORE.set(t.id,t);saveLocal();pushCloud(t.id)}
async function pushCloud(id){
  if(id)pending.add(id);
  if(!COL||writing)return;
  writing=true;
  while(pending.size){
    const i=pending.values().next().value;pending.delete(i);
    const{id:_,...body}=STORE.get(i);
    try{await COL.doc(i).set(JSON.parse(JSON.stringify(body)));if(sync==="error")sync="cloud"}
    catch(e){pending.add(i);sync="error";break}
  }
  writing=false;
}
/**
 * @brief Merge the account's tests into this browser and upload anything missing.
 * The first server snapshot decides what still needs uploading.
 */
function connect(){
  COL=ACCOUNT.tests;
  let merged=false;
  COL.watch(snap=>{
    const remote=new Map(snap.docs.map(d=>[d.id,d.data()]));
    remote.forEach((d,id)=>{const m=STORE.get(id);if(!m||d.a>m.a||(d.a===m.a&&d.dur>m.dur))STORE.set(id,{...d,id})});
    if(!snap.metadata.fromCache){
      sync="cloud";
      if(!merged){
        merged=true;
        STORE.forEach((t,id)=>{const d=remote.get(id);if(t.a>0&&(!d||t.a>d.a))pending.add(id)});
        pushCloud();
      }
    }
    saveLocal();if(view==="dash"||view==="account")draw();
  },()=>{sync="error";if(view==="dash")drawDash()});
}

/* ---------- audio: Google France French first, where the browser has it ---------- */
const frVoices=()=>{try{return speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang))}catch(e){return[]}};
const rank=v=>/^fr[-_]FR/i.test(v.lang)?(/google/i.test(v.name)?2:1):0;
const bestBrowser=()=>frVoices().sort((a,b)=>rank(b)-rank(a))[0]||null;
/* returns a browser voice, or null (browser default) */
const choice=()=>frVoices().find(v=>v.name===VOICE)||bestBrowser();
function browserSay(t,v){
  try{
    speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);
    if(v)u.voice=v;u.lang=v?v.lang:"fr-FR";u.rate=0.9;speechSynthesis.speak(u);
  }catch(e){}
}
const say=t=>browserSay(t,choice());
function voiceHTML(){
  const c=choice(),sel=c?c.name:"";
  const opts=frVoices().map(v=>[v.name,v.name+" ("+v.lang+")"]);
  const google=frVoices().some(v=>rank(v)===2);
  return`<div class="lbl">Voice</div><div class="row">${opts.length?`<select id="voice" aria-label="Voice">${opts.map(([k,l])=>`<option value="${esc(k)}" ${k===sel?"selected":""}>${esc(l)}</option>`).join("")}</select>`:""}<button class="btn" id="testVoice">🔊 Test voice</button></div>
  ${google?"":`<p class="mut">Google’s French (France) voice is not available here. Open this page in Chrome on a computer.</p>`}`;
}
function bindVoice(){
  if(!$("#testVoice"))return;
  $("#testVoice").onclick=()=>say("Je parle. Tu finis. Ils attendent. Nous nous lavons.");
  if($("#voice"))$("#voice").onchange=e=>{VOICE=e.target.value;keep("voice",VOICE);say("Bonjour, je parle français.")};
}
/* voices arrive late: redraw only the picker, never the question being typed */
function refreshVoice(){const box=$(".voice");if(box){box.innerHTML=voiceHTML();bindVoice()}}
try{speechSynthesis.addEventListener("voiceschanged",refreshVoice)}catch(e){}

/* ---------- session ---------- */
let S,view="practice",timer=null;
/** Missed verbs being drilled again, or null for a normal session. */
let REVIEW=null;
const pool=()=>REVIEW||VERBS.filter(x=>CFG.types.includes(x.t));
/** @brief Share of the drill time still left, in percent. */
const timeLeft=()=>S.endAt?Math.max(0,S.endAt-Date.now())/(CFG.min*6e4)*100:100;
/** @brief Start a new session that asks only the given verbs, or all chosen groups when null. */
function practise(list){closeSession();REVIEW=list;view="practice";fresh();scrollTo(0,0)}
function fresh(){
  clearInterval(timer);
  S={deck:[],last:null,n:0,answered:0,right:0,streak:0,seen:new Set(),missed:new Map(),endAt:0,prev:"",rec:null,over:false};
  nextQ();
}
function nextQ(){
  if(!S.deck.length){S.deck=shuffle(pool());if(S.deck.length>1&&S.deck[S.deck.length-1]===S.last)S.deck.unshift(S.deck.pop())}
  const x=S.deck.pop();S.last=x;S.n++;
  const tense=pickOne(CFG.tenses),s=Math.random()*8|0;
  S.q={x,tense,s,ok:forms(x,tense,s),tried:false,hints:0,msg:"",cls:"",value:""};
  draw();
}
const clock=()=>{
  const ms=S.endAt?Math.max(0,S.endAt-Date.now()):CFG.min*6e4,t=Math.ceil(ms/1000);
  return String(t/60|0).padStart(2,"0")+":"+String(t%60).padStart(2,"0");
};
function tick(){
  if($("#clock"))$("#clock").textContent=clock();
  if($("#timebar"))$("#timebar").style.width=timeLeft()+"%";
  if(S.endAt&&Date.now()>=S.endAt)finish();
}
function noteAnswer(q,typed,good){
  if(!S.rec)S.rec={id:"t"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),at:Date.now(),min:CFG.min,types:[...CFG.types],tenses:[...CFG.tenses],a:0,r:0,v:0,dur:0,q:[]};
  S.rec.q.push({w:q.x.v,t:q.tense,s:q.s,x:typed.slice(0,60),ok:good?1:0});
  Object.assign(S.rec,{a:S.answered,r:S.right,v:S.seen.size,dur:elapsed()});
  putTest(S.rec);
}
const elapsed=()=>Math.round(Math.min(S.rec.min*6e4,Date.now()-S.rec.at)/1000);
function closeSession(){if(S.rec&&!S.over){S.rec.dur=elapsed();putTest(S.rec)}}
function finish(){
  if(S.over)return;
  clearInterval(timer);closeSession();
  S.used=S.endAt?Math.min(CFG.min*6e4,Date.now()-(S.endAt-CFG.min*6e4)):0;
  S.over=true;draw();
}
const norm=s=>s.toLowerCase().replace(/['‘′`´]/g,"’").replace(/’\s+/g,"’").replace(/[.!?]+$/,"").replace(/\s+/g," ").trim();
const bare=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
/**
 * @brief Mark the typed answer. A correct answer goes straight to the next question,
 * so the clock is spent answering. A wrong one stays until it is typed correctly.
 */
function check(){
  const q=S.q,inp=$("#inp");
  const v=norm(inp.value);if(!v)return;
  q.value=inp.value;
  if(!S.endAt){S.endAt=Date.now()+CFG.min*6e4;timer=setInterval(tick,500)}
  else if(Date.now()>=S.endAt)return finish();
  const hit=q.ok.find(f=>v===f||v===norm(full(q.s,f))),good=!!hit;
  if(!q.tried){
    q.tried=true;S.answered++;S.seen.add(q.x.v);
    if(good){S.right++;S.streak++}else{S.streak=0;S.missed.set(q.x.v,q.x)}
    noteAnswer(q,inp.value.trim(),good);
  }
  if(good){S.prev=full(q.s,hit);return nextQ()}
  const accents=q.ok.some(f=>bare(f)===bare(v));
  q.cls="no";
  q.msg=`<b>✗ ${accents?"Almost. Check the accents.":"Not quite."}</b><br>${esc(explain(q.x,q.tense,q.s))}<br>Answer: <b>${esc(full(q.s,q.ok[0]))}</b>. Type it to continue.`;
  draw();
}
function hint(){
  const q=S.q;
  q.value=$("#inp").value;q.hints++;
  const f=q.ok[0];
  q.cls="";
  q.msg=q.hints===1?`<b>Hint:</b> ${esc(explain(q.x,q.tense,q.s))}`:`<b>Hint:</b> it starts with “${esc(f.slice(0,Math.ceil(f.length/2)))}…”`;
  draw();
}

/* ---------- screens ---------- */
const groupName=x=>{
  const g=x.t==="irr"?"Irregular":x.t==="sc"?"Spelling change":x.t==="rf"?"Reflexive":"Regular -"+x.t;
  return (x.t==="irr"||x.t==="sc")&&/^(se |s’)/.test(x.v)?g+" · reflexive":g;
};
const summaryText=()=>`<b>${CFG.min} min</b> · ${CFG.types.map(t=>TYPES[t]).join(", ")} · ${CFG.tenses.map(t=>TENSES[t]).join(", ")}`;
/** Tabs: button id, view, icon, label. Practice comes first and Account last. */
const NAV=[["vP","practice","✏️","Practice"],["vD","dash","📊","Dashboard"],["vL","list","📖","Verbs"],["vA","account","👤","Account"]];
/** @brief App bar. The tabs move to the bottom of the screen on phones. */
function header(){
  return`<header class="bar"><span class="logo">Verbes 🇫🇷</span><nav class="tabs" aria-label="Main">${NAV.map(([id,v,i,l])=>`<button id="${id}" class="${view===v?"on":""}" ${view===v?'aria-current="page"':""}><span aria-hidden="true">${i}</span>${l}</button>`).join("")}</nav></header>`;
}
function bindHeader(){
  NAV.forEach(([id,v])=>$("#"+id).onclick=()=>{view=v;draw();scrollTo(0,0)});
}
function draw(){
  $("#tip").style.display="none";
  if(view==="list")return drawList();
  if(view==="dash")return drawDash();
  if(view==="account")return drawAccount();
  if(S.over)return drawResults();
  const q=S.q;
  /* keep the phone keyboard open only if it was already open */
  const typing=document.activeElement?.id==="inp";
  $("#app").innerHTML=`${header()}<div class="focus">
  <div class="box status">
    <div class="kpis">
      <div><b id="clock">${clock()}</b><span>${S.endAt?"time left":"starts when you answer"}</span></div>
      <div><b>${S.right} / ${S.answered}</b><span>correct</span></div>
      <div><b>${S.streak}</b><span>in a row</span></div>
      <button class="btn" id="gear">⚙️ <span>Settings</span></button>
    </div>
    <div class="meter" aria-hidden="true"><i id="timebar" style="width:${timeLeft()}%"></i></div>
  </div>
  <div class="box quiz">
    <div class="row tags"><span class="badge t">${TENSES[q.tense]}</span><span class="badge">${groupName(q.x)}</span>${REVIEW?'<span class="badge">Missed verbs</span>':""}<span class="mut">Question ${S.n}</span></div>
    <div class="verb">${esc(q.x.v)}</div>
    <div class="en">${esc(q.x.en)} <button class="ico" id="sayVerb" aria-label="Listen to ${esc(q.x.v)}">🔊</button></div>
    <div class="ans"><span class="subj">${subjectFor(q.s,q.ok[0])}</span><input id="inp" class="${q.cls}" placeholder="type the verb" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="fr" enterkeyhint="done" aria-label="Verb form"></div>
    <div class="keys">${[..."éèêàâçîôûù’ë"].map(c=>`<button data-c="${c}">${c}</button>`).join("")}</div>
    <button class="btn go wide big" id="check">Check</button>
    <div aria-live="polite">${q.msg?`<div class="msg ${q.cls}">${q.msg}</div>`:S.prev?`<div class="msg ok"><b>✓ Correct!</b> ${esc(S.prev)} <button class="btn" id="hear">🔊 Listen</button></div>`:""}</div>
    <div class="row between"><button class="btn" id="hint">💡 Hint</button><button class="link" id="end">End practice</button></div>
  </div>
  <details class="help"><summary>How it works</summary><div>
    <p>Answer as many questions as you can before the time ends. There is no question limit.</p>
    <p>Type the verb only. The subject is already there. For reflexive verbs, include the pronoun (me, te, se…).</p>
    <p>Press Enter to check. A correct answer moves straight on. After a wrong one, type the correct answer to continue.</p>
    <p>The timer starts with your first answer.</p>
    <p class="mut">${summaryText()}</p>
  </div></details></div>`;
  bindHeader();
  const inp=$("#inp");inp.value=q.value;
  inp.onkeydown=e=>{if(e.key==="Enter"&&!e.repeat){e.preventDefault();check()}};
  inp.oninput=()=>{q.value=inp.value};
  if(typing||matchMedia("(pointer:fine)").matches){inp.focus({preventScroll:true});if(q.cls==="no")inp.select()}
  $("#check").onclick=check;$("#hint").onclick=hint;
  $("#gear").onclick=settings;$("#end").onclick=()=>{finish();scrollTo(0,0)};
  $("#sayVerb").onclick=()=>say(q.x.v);
  if($("#hear")){$("#hear").onclick=()=>say(S.prev);$("#hear").onmousedown=e=>e.preventDefault()}
  /* these buttons must not take focus from the answer box */
  ["#check","#hint"].forEach(id=>$(id).onmousedown=e=>e.preventDefault());
  document.querySelectorAll("[data-c]").forEach(k=>{
    k.onmousedown=e=>e.preventDefault();
    k.onclick=()=>{if(inp.readOnly)return;inp.setRangeText(k.dataset.c,inp.selectionStart,inp.selectionEnd,"end");q.value=inp.value;inp.focus()};
  });
}
/** @brief End screen: one clear result and one clear next step. */
function drawResults(){
  const miss=[...S.missed.values()],p=pct(S.right,S.answered);
  const mins=S.used/6e4,rate=mins>=1?` · ${(S.answered/mins).toFixed(1)} per minute`:"";
  const took=S.used?` in ${Math.floor(S.used/6e4)}:${String(Math.floor(S.used/1000)%60).padStart(2,"0")}`:"";
  const title=!S.answered?"No answers yet":p===100?"Parfait ! All correct.":p>=80?"Très bien !":p>=50?"Good work. Keep going.":"A good start. Review and retry.";
  $("#app").innerHTML=`${header()}<div class="focus">
  <div class="box result">
    <h2>${title}</h2>
    <div class="score">${S.right}</div>
    <p><b>correct on the first try</b></p>
    <p class="mut">${S.answered} answered${took} · ${S.answered?p+"% score":"no score"}${rate}</p>
    ${miss.length?`<button class="btn go wide big" id="review">Practise ${miss.length===1?"the missed verb":"the "+miss.length+" missed verbs"}</button>`:`<button class="btn go wide big" id="again">Practise again</button>`}
    <div class="row center">${miss.length?'<button class="btn" id="again">New session</button>':""}<button class="btn" id="toDash">Dashboard</button><button class="btn" id="change">⚙️ Settings</button></div>
  </div>
  ${miss.length?`<div class="box"><h2>Verbs to review</h2>${miss.map((x,i)=>`<div class="line"><span><b>${esc(x.v)}</b><br><span class="mut">${esc(x.en)}</span></span><button class="ico" data-m="${i}" aria-label="Listen to ${esc(x.v)}">🔊</button></div>`).join("")}</div>`:""}</div>`;
  bindHeader();
  if($("#review"))$("#review").onclick=()=>practise(miss);
  $("#again").onclick=()=>practise(null);$("#change").onclick=settings;
  $("#toDash").onclick=()=>{view="dash";draw();scrollTo(0,0)};
  document.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>say(miss[+b.dataset.m].v));
}

/* ---------- settings ---------- */
/** Ready-made group choices, so most people never touch the single groups. */
const PRESETS=[["Regular",["er","ir","re"]],["Irregular",["irr"]],["Spelling change",["sc"]],["Reflexive",["rf"]],["Everything",Object.keys(TYPES)]];
const sig=c=>c.min+"|"+[...c.types].sort()+"|"+[...c.tenses].sort();
/** @brief Settings sheet. Close, Escape or a tap outside discards the changes. */
function settings(){
  const d={min:CFG.min,types:[...CFG.types],tenses:[...CFG.tenses]};
  const chip=(group,val,label,on)=>`<button class="chip ${on?"on":""}" data-g="${group}" data-v="${val}" aria-pressed="${on}">${on?"✓ ":""}${label}</button>`;
  const close=()=>{$("#modal").innerHTML="";document.removeEventListener("keydown",esc_)};
  const esc_=e=>{if(e.key==="Escape")close()};
  const apply=()=>{
    close();
    if(sig(d)===sig(CFG))return;
    closeSession();CFG=d;keep("cfg",CFG);REVIEW=null;view="practice";fresh();
  };
  const paint=()=>{
    const top=$("#modal .sheet")?.scrollTop||0;
    const count=VERBS.filter(x=>d.types.includes(x.t)).length;
    $("#modal").innerHTML=`<div class="veil"><div class="box sheet" role="dialog" aria-modal="true" aria-label="Practice settings">
    <div class="head"><h2>Practice settings</h2><button class="ico" id="close" aria-label="Close without saving">✕</button></div>
    <div class="lbl">Quick choice</div><div class="row">${PRESETS.map(([l,t],i)=>chip("preset",i,l,sig({...d,types:t})===sig(d))).join("")}</div>
    <div class="lbl">Verb groups</div><div class="row">${Object.entries(TYPES).map(([k,l])=>chip("types",k,l,d.types.includes(k))).join("")}</div>
    <div class="lbl">Tenses</div><div class="row">${Object.entries(TENSES).map(([k,l])=>chip("tenses",k,l,d.tenses.includes(k))).join("")}</div>
    <div class="lbl">Timer</div><div class="row">${[2,5,15,30].map(m=>chip("min",m,m+" min",d.min===m)).join("")}</div>
    <div class="voice">${voiceHTML()}</div>
    <div class="foot"><span class="mut">${count} verbs · ${d.tenses.length} ${d.tenses.length===1?"tense":"tenses"}</span><button class="btn go wide big" id="done">${sig(d)===sig(CFG)?"Done":"Start new session"}</button></div></div></div>`;
    $("#modal .sheet").scrollTop=top;
    bindVoice();
    $("#done").onclick=apply;$("#close").onclick=close;
    $("#modal .veil").onclick=e=>{if(e.target===e.currentTarget)close()};
    document.querySelectorAll("#modal [data-g]").forEach(b=>b.onclick=()=>{
      const g=b.dataset.g,v=b.dataset.v;
      if(g==="min")d.min=+v;
      else if(g==="preset")d.types=[...PRESETS[+v][1]];
      else if(!d[g].includes(v))d[g].push(v);
      else if(d[g].length>1)d[g]=d[g].filter(y=>y!==v);
      paint();
    });
  };
  document.addEventListener("keydown",esc_);
  paint();
}

/* ---------- dashboard ---------- */
let RANGE="30",showAll=false;
const openTests=new Set();
const pct=(r,a)=>a?Math.round(r/a*100):0;
const dayKey=t=>new Date(t).toLocaleDateString("en-CA");
const shortDate=t=>new Date(t).toLocaleDateString("en-CA",{month:"short",day:"numeric"});
const clockTime=t=>new Date(t).toLocaleTimeString("en-CA",{hour:"numeric",minute:"2-digit"});
function daysAgo(n){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);return d.getTime()}
function dayStreak(all){
  const days=new Set(all.map(t=>dayKey(t.at)));
  let i=days.has(dayKey(daysAgo(0)))?0:1,n=0;
  while(days.has(dayKey(daysAgo(i)))){n++;i++}
  return n;
}
const minutes=sec=>sec>=3600?(sec/3600).toFixed(1)+" h":Math.round(sec/60)+" min";
const frame=(W,H,body,label)=>`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${body}</svg>`;
function lineChart(el,list){
  const W=Math.max(260,el.clientWidth),H=210,L=36,R=58,T=14,B=24,pw=W-L-R,ph=H-T-B,n=list.length;
  const x=i=>n===1?L+pw/2:L+6+(pw-12)*i/(n-1),y=v=>T+ph*(1-v/100);
  const avg=pct(list.reduce((s,t)=>s+t.r,0),list.reduce((s,t)=>s+t.a,0));
  let b=[0,25,50,75,100].map(v=>`<line class="gl" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${v}%</text>`).join("");
  b+=`<line x1="${L}" x2="${W-R}" y1="${y(avg)}" y2="${y(avg)}" stroke="#56627d" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${W-R+6}" y="${y(avg)+4}">avg ${avg}%</text>`;
  b+=`<polyline fill="none" stroke="#0a53a8" stroke-width="2" stroke-linejoin="round" points="${list.map((t,i)=>x(i)+","+y(pct(t.r,t.a))).join(" ")}"/>`;
  b+=list.map((t,i)=>`<circle cx="${x(i)}" cy="${y(pct(t.r,t.a))}" r="4.5" fill="#0a53a8" stroke="#fff" stroke-width="2"/>`).join("");
  const marks=n>4?[0,(n-1)>>1,n-1]:n>1?[0,n-1]:[0];
  b+=marks.map(i=>`<text x="${x(i)}" y="${H-6}" text-anchor="${n===1?"middle":i===0?"start":i===n-1?"end":"middle"}">${shortDate(list[i].at)}</text>`).join("");
  const hw=Math.max(14,n>1?(pw-12)/(n-1):40);
  b+=list.map((t,i)=>`<rect class="hit" tabindex="0" x="${x(i)-hw/2}" y="${T}" width="${hw}" height="${ph}" data-tip="${esc(shortDate(t.at)+(t.old?"":" "+clockTime(t.at))+"\n"+pct(t.r,t.a)+"% ("+(t.r|0)+" of "+(t.a|0)+")")}"/>`).join("");
  el.innerHTML=frame(W,H,b,"Score for each test");
}
function dayChart(el,all,days){
  const data=[...Array(days)].map((_,i)=>{
    const at=daysAgo(days-1-i),list=all.filter(t=>dayKey(t.at)===dayKey(at));
    const a=list.reduce((s,t)=>s+t.a,0),r=list.reduce((s,t)=>s+t.r,0);
    return{at,r,m:a-r,a};
  });
  const W=Math.max(260,el.clientWidth),H=210,L=36,R=12,T=14,B=24,pw=W-L-R,ph=H-T-B;
  const step=[1,2,5,10,25,50,100,250,500,1000].find(s=>s*4>=Math.max(...data.map(d=>d.a)))||2500,max=step*4;
  const h=v=>ph*v/max,band=pw/days,bw=Math.max(2,Math.min(24,band-2)),base=T+ph;
  const bar=(x,y,w,ht,fill,round)=>{
    if(ht<=0)return "";
    const r=round?Math.min(4,w/2,ht):0;
    return `<path fill="${fill}" d="M${x},${y+ht}V${y+r}Q${x},${y} ${x+r},${y}H${x+w-r}Q${x+w},${y} ${x+w},${y+r}V${y+ht}Z"/>`;
  };
  let b=[0,1,2,3,4].map(i=>{const y=base-h(i*step);return `<line class="gl" x1="${L}" x2="${W-R}" y1="${y}" y2="${y}"/><text x="${L-6}" y="${y+4}" text-anchor="end">${i*step}</text>`}).join("");
  data.forEach((d,i)=>{
    const x=L+band*i+(band-bw)/2,hr=h(d.r),gap=d.r&&d.m?2:0,hm=d.m?Math.max(1,h(d.m)-gap):0;
    b+=bar(x,base-hr,bw,hr,"#0a53a8",!d.m)+bar(x,base-hr-gap-hm,bw,hm,"#c8102e",true);
    b+=`<rect class="hit" tabindex="0" x="${L+band*i}" y="${T}" width="${band}" height="${ph}" data-tip="${shortDate(d.at)}\n${d.r} correct\n${d.m} missed"/>`;
  });
  b+=[0,(days-1)>>1,days-1].map(i=>`<text x="${L+band*i+band/2}" y="${H-6}" text-anchor="${i===0?"start":i===days-1?"end":"middle"}">${shortDate(data[i].at)}</text>`).join("");
  el.innerHTML=frame(W,H,b,"Questions answered each day");
}
const barRows=rows=>rows.map(([label,r,a])=>`<div class="hb"><span>${label}</span><div class="track"><i style="width:${pct(r,a)}%"></i></div><b>${a?pct(r,a)+"%":"–"}</b><small>${r}/${a}</small></div>`).join("");
function testHTML(t){
  const when=shortDate(t.at)+", "+new Date(t.at).getFullYear()+(t.old?"":" · "+clockTime(t.at));
  const rows=(t.q||[]).map(e=>{
    const x=VERBS.find(v=>v.v===e.w);if(!x||!TENSES[e.t])return "";
    const right=full(e.s,forms(x,e.t,e.s)[0]);
    return `<tr><td class="${e.ok?"good":"bad"}">${e.ok?"✓":"✗"}</td><td><b>${esc(x.v)}</b><br><span class="mut">${esc(x.en)}</span></td><td>${TENSES[e.t]}</td><td>${esc(SUBJ[e.s]||"")}</td><td>${esc(e.x)}</td><td>${esc(right)}</td></tr>`;
  }).join("");
  return `<details data-id="${esc(t.id)}" ${openTests.has(t.id)?"open":""}><summary><b>${when}</b><span class="m">${t.r|0} / ${t.a|0} correct · ${t.v|0} verbs${t.old?"":" · "+minutes(t.dur|0)}</span><b style="min-width:0">${pct(t.r,t.a)}%</b></summary>
  <div class="tbl scroll">${rows?`<table><tr><th></th><th>Verb</th><th>Tense</th><th>Subject</th><th>Your first answer</th><th>Correct</th></tr>${rows}</table>`:`<p class="mut">Only totals were saved for this test.</p>`}</div></details>`;
}
function drawDash(){
  $("#tip").style.display="none";
  const all=tests(),from=RANGE==="all"?"":dayKey(daysAgo(+RANGE-1)),list=all.filter(t=>dayKey(t.at)>=from);
  const sum=k=>list.reduce((s,t)=>s+(t[k]|0),0);
  const ranges=[["7","Last 7 days"],["30","Last 30 days"],["all","All time"]];
  const where=sync==="cloud"?"Saved to your account.":sync==="error"?"Could not reach your account. Saved in this browser; it will retry after your next answer.":"Saved in this browser.";
  const head=header()+`<div class="head"><div class="row">${ranges.map(([k,l])=>`<button class="chip ${RANGE===k?"on":""}" data-r="${k}">${l}</button>`).join("")}</div><span class="mut">${where}</span></div>`;
  const bind=()=>{bindHeader();document.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{RANGE=b.dataset.r;drawDash()})};
  if(!list.length){
    $("#app").innerHTML=head+`<div class="box"><h2>${all.length?"No tests in this period":"No tests yet"}</h2><p class="mut">${all.length?"Choose a longer period, or practise now.":"Answer at least one question and your test appears here."}</p><button class="btn go" id="start">Practise now</button></div>`;
    bind();$("#start").onclick=()=>{view="practice";S.over?fresh():draw()};return;
  }
  const byTense={},byType={},byVerb={};
  list.forEach(t=>(t.q||[]).forEach(e=>{
    const x=VERBS.find(v=>v.v===e.w);if(!x)return;
    for(const[map,k]of[[byTense,e.t],[byType,x.t],[byVerb,e.w]]){const c=map[k]||(map[k]={r:0,a:0});c.a++;c.r+=e.ok?1:0}
  }));
  const weak=Object.entries(byVerb).filter(([,c])=>c.a>c.r).sort((p,q)=>(q[1].a-q[1].r)-(p[1].a-p[1].r)||p[1].r/p[1].a-q[1].r/q[1].a).slice(0,10);
  const days=RANGE==="all"?Math.min(90,Math.max(7,Math.round((daysAgo(0)-new Date(all[0].at).setHours(12,0,0,0))/864e5)+1)):+RANGE;
  const recent=list.slice(-40),newest=list.slice().reverse();
  const tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  $("#app").innerHTML=head+`
  <div class="tiles">${tile(pct(sum("r"),sum("a"))+"%","overall score")}${tile(dayStreak(all),"day streak")}${tile(sum("a"),"questions")}</div>
  <p class="mut center-text">${list.length} ${list.length===1?"test":"tests"} · best ${Math.max(...list.map(t=>pct(t.r,t.a)))}% · ${minutes(sum("dur"))} practised</p>
  <div class="box gap"><h2>Verbs to review</h2>${weak.length?`<p class="mut">Your most missed verbs in this period.</p><button class="btn go wide big" id="review">Practise ${weak.length===1?"this verb":"these "+weak.length+" verbs"}</button><div class="scroll"><table><tr><th>Verb</th><th>Missed</th></tr>${weak.map(([w,c])=>`<tr><td><b>${esc(w)}</b><br><span class="mut">${esc(VERBS.find(v=>v.v===w).en)}</span></td><td class="bad">${c.a-c.r} of ${c.a}</td></tr>`).join("")}</table></div>`:`<p class="mut">No missed verbs in this period.</p>`}</div>
  <div class="grid2"><div class="box"><h2>Score per test</h2><p class="mut">${list.length>40?"Last 40 tests":"Oldest to newest"}</p><div id="c1"></div></div>
  <div class="box"><h2>Questions per day</h2><div class="legend"><span><i style="background:var(--blue)"></i>Correct</span><span><i style="background:var(--red)"></i>Missed</span><span>Last ${days} days</span></div><div id="c2"></div></div></div>
  <div class="grid2"><div class="box"><h2>Score by tense</h2>${barRows(Object.entries(TENSES).map(([k,l])=>[l,byTense[k]?.r||0,byTense[k]?.a||0]))}</div>
  <div class="box"><h2>Score by verb group</h2>${barRows(Object.entries(TYPES).map(([k,l])=>[l,byType[k]?.r||0,byType[k]?.a||0]))}</div></div>
  <h2>All tests</h2>${(showAll?newest:newest.slice(0,15)).map(testHTML).join("")}
  ${!showAll&&newest.length>15?`<button class="btn" id="more">Show all ${newest.length}</button>`:""}`;
  bind();
  lineChart($("#c1"),recent);dayChart($("#c2"),all,days);
  if($("#review"))$("#review").onclick=()=>practise(weak.map(([w])=>VERBS.find(v=>v.v===w)));
  if($("#more"))$("#more").onclick=()=>{showAll=true;drawDash()};
  document.querySelectorAll("details[data-id]").forEach(d=>d.ontoggle=()=>{d.open?openTests.add(d.dataset.id):openTests.delete(d.dataset.id)});
}
/* tooltips for the charts */
function showTip(e){
  const hit=e.target.closest?.("[data-tip]"),tip=$("#tip");
  if(!hit){tip.style.display="none";return}
  tip.textContent=hit.dataset.tip;tip.style.display="block";
  const b=hit.getBoundingClientRect(),cx=e.clientX??b.left+b.width/2,cy=e.clientY??b.top;
  tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,cx+12))+"px";
  tip.style.top=Math.max(6,cy-tip.offsetHeight-10)+"px";
}
["pointermove","pointerdown","focusin"].forEach(n=>document.addEventListener(n,showTip));
addEventListener("scroll",()=>{$("#tip").style.display="none"},{passive:true});
let resizing,lastWidth=innerWidth;
addEventListener("resize",()=>{clearTimeout(resizing);resizing=setTimeout(()=>{if(view==="dash"&&innerWidth!==lastWidth){lastWidth=innerWidth;drawDash()}},200)});

/* ---------- verb list ---------- */
const PAGE=30;
const L={type:"all",term:"",hide:false,tense:"pr",shown:PAGE};
function drawList(){
  $("#app").innerHTML=`${header()}
  <input class="search" id="term" type="search" placeholder="🔍 Search French or English" aria-label="Search verbs">
  <div class="row">${[["all","All"],...Object.entries(TYPES)].map(([k,l])=>`<button class="chip ${L.type===k?"on":""}" data-t="${k}">${l}</button>`).join("")}</div>
  <div class="row tools"><label>Tense <select id="tense">${Object.entries(TENSES).map(([k,l])=>`<option value="${k}" ${L.tense===k?"selected":""}>${l}</option>`).join("")}</select></label>
  <label class="check"><input type="checkbox" id="hide" ${L.hide?"checked":""}> Hide English to test yourself</label></div>
  <p class="mut" id="count"></p><div id="rows"></div>`;
  bindHeader();
  $("#term").value=L.term;
  $("#term").oninput=e=>{L.term=e.target.value;L.shown=PAGE;rows()};
  $("#hide").onchange=e=>{L.hide=e.target.checked;rows()};
  $("#tense").onchange=e=>{L.tense=e.target.value;rows()};
  document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{L.type=b.dataset.t;L.shown=PAGE;drawList()});
  rows();
}
function rows(){
  const t=bare(norm(L.term));
  const list=VERBS.filter(x=>(L.type==="all"||x.t===L.type)&&(!t||bare(x.v).includes(t)||x.en.toLowerCase().includes(t)));
  $("#count").textContent=list.length+(list.length===1?" verb":" verbs")+". Tap one to see its forms.";
  const box=$("#rows");box.className=L.hide?"hide":"";
  const rest=list.length-L.shown;
  box.innerHTML=list.slice(0,L.shown).map(x=>`<details data-i="${VERBS.indexOf(x)}"><summary><b>${esc(x.v)}</b><span class="m">${esc(x.en)}</span><button class="ico" aria-label="Listen to ${esc(x.v)}">🔊</button></summary><div class="tbl"></div></details>`).join("")+(rest>0?`<button class="btn wide" id="more">Show ${Math.min(PAGE,rest)} more of ${rest}</button>`:list.length?"":'<p class="box mut">No verb matches. Try another word.</p>');
  if($("#more"))$("#more").onclick=()=>{L.shown+=PAGE;rows()};
  box.querySelectorAll("details").forEach(el=>{
    const x=VERBS[+el.dataset.i];
    el.querySelector("button").onclick=e=>{e.preventDefault();say(x.v)};
    el.ontoggle=()=>{
      if(!el.open)return;
      el.querySelector(".tbl").innerHTML=SUBJ.map((_,s)=>{const f=forms(x,L.tense,s)[0];return `<div><span>${subjectFor(s,f)}</span><b>${esc(f)}</b><button data-say="${esc(full(s,f))}" aria-label="Listen to ${esc(full(s,f))}">🔊</button></div>`}).join("");
      el.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>say(b.dataset.say));
    };
  });
}
/* ---------- account ---------- */
/** @brief Profile details, lifetime totals and account actions. Passwords are never shown. */
function drawAccount(){
  $("#tip").style.display="none";
  const all=tests(),a=all.reduce((s,t)=>s+(t.a|0),0),r=all.reduce((s,t)=>s+(t.r|0),0);
  const day=d=>d?new Date(d).toLocaleDateString("en-CA",{year:"numeric",month:"short",day:"numeric"}):"–";
  const method=USER.providers.map(p=>p==="password"?"Email and password":p==="google.com"?"Google":p).join(", ");
  const list=rows=>`<dl>${rows.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
  $("#app").innerHTML=`${header()}<div class="focus">
  <div class="box"><div class="who"><span class="avatar" aria-hidden="true">${esc((USER.displayName||USER.email||"?").trim().charAt(0).toUpperCase())}</span><h2>${esc(USER.displayName||"Your account")}</h2></div>
  ${list([["Email",USER.email||"–"],["Sign-in method",method],["Member since",day(USER.created)],["Last sign in",day(USER.lastSignIn)]])}
  <p class="mut">You stay signed in on this device until you sign out.</p></div>
  <div class="box"><h2>Your progress</h2>${list([["Tests saved",all.length],["Questions answered",a],["Overall score",a?pct(r,a)+"%":"–"]])}</div>
  <div class="box"><h2>Preferences</h2><div class="lbl">Change name</div><div class="inline"><input id="newName" value="${esc(USER.displayName||"")}" maxlength="40" aria-label="Name"><button class="btn pri" id="saveName">Save</button></div>
  <div class="voice">${voiceHTML()}</div>
  ${USER.providers.includes("password")?`<p><button class="link" id="reset">Email me a password reset link</button></p>`:""}
  <p class="mut" id="note" role="status"></p></div>
  <button class="btn out" id="out">Sign out</button></div>`;
  bindHeader();bindVoice();
  const note=m=>{if($("#note"))$("#note").textContent=m};
  $("#saveName").onclick=()=>{const n=$("#newName").value.trim();if(!n)return;ACCOUNT.rename(n).then(()=>{USER.displayName=n;draw();note("Name saved.")}).catch(()=>note("Could not save the name. Try again."))};
  if($("#reset"))$("#reset").onclick=()=>ACCOUNT.resetPassword().then(()=>note("Reset link sent to "+USER.email+".")).catch(()=>note("Could not send the email. Try again later."));
  $("#out").onclick=()=>{closeSession();ACCOUNT.signOut()};
}

/**
 * @brief Start the practice app for a signed-in user. Called once per page load.
 * @param account Profile, test storage and account actions from auth.js.
 */
function startApp(account){
  ACCOUNT=account;USER=account.user;
  CFG=Object.assign({min:15,types:["er","ir","re","rf","irr","sc"],tenses:["pr","pc"]},load("cfg",{}));
  VOICE=load("voice","");
  load("tests",[]).forEach(t=>STORE.set(t.id,t));
  fresh();
  connect();
}
window.startApp=startApp;
window.redrawApp=()=>draw();
