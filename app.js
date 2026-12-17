{
const $=i=>document.getElementById(i),L='ABCD',B=window.BANK,Q={};
for(const f in B)for(const q of B[f].q)Q[q.id]={...q,f};
const DOM=['','代理架構與協調','工具設計與 MCP 整合','Claude Code 設定與工作流程','提示工程與結構化輸出','Context 管理與可靠度'];
const DEN=['','Agentic Architecture & Orchestration','Tool Design & MCP Integration','Claude Code Configuration & Workflows','Prompt Engineering & Structured Output','Context Management & Reliability'];
const phone=matchMedia('(max-width:700px),(max-height:480px)'),touch=matchMedia('(pointer:coarse)');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};
const KS={exam:'ccarf-mock-session',drill:'ccarf-mock-drill',redo:'ccarf-mock-redo'},KH='ccarf-mock-history',KL='ccarf-mock-lang2';
let S=null,R=null,lang=load(KL,'en'),tick=0,filt='bad',hideT=false,hideN=false,yes=null,warned=false;
// one unfinished session per kind, so a mock exam never clears the practice progress
const SL={};
for(const k in KS){const v=load(KS[k],null);SL[k]=v&&(v.ids||[]).length&&v.ids.every(i=>Q[i])?v:null}
{const o=SL.exam; // sessions saved by earlier versions of this page
if(o&&!o.stage){o.stage='q';o.seen=Object.fromEntries(o.ids.slice(0,o.i+1).map(i=>[i,1]));o.lang=load('ccarf-mock-lang','zh')}
if(o&&o.drill){const k=o.title==='錯題重做'?'redo':'drill';SL[k]??=o;SL.exam=null;save(KS[k],SL[k]);save(KS.exam,null)}
for(const k in SL)if(SL[k])SL[k].kind=k}

// mock exam: 60 random questions, split between the domains like the real exam
const ALL=Object.keys(Q),WEIGHT=[0,27,18,20,20,15],SIZE=Math.min(60,ALL.length);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function pick(){
  const by=[1,2,3,4,5].map(d=>{const ids=shuffle(ALL.filter(i=>Q[i].d===d)),w=SIZE*WEIGHT[d]/100;return{ids,w,n:Math.min(ids.length,Math.floor(w))}});
  for(let left=SIZE-by.reduce((t,x)=>t+x.n,0);left>0;left--)by.filter(x=>x.n<x.ids.length).sort((a,b)=>(b.w-b.n)-(a.w-a.n))[0].n++;
  return shuffle(by.flatMap(x=>x.ids.slice(0,x.n)));
}

const flagSvg=on=>`<svg class="fl ${on?'on':''}" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 17 5.5 3C9 .8 11 5 16 2.5L14 11c-4 2-6-1.5-9.5.6"/></svg>`;
const show=v=>{document.documentElement.classList.toggle('lock',v==='exam');for(const i of['start','exam','result'])$(i).hidden=i!==v;if(v!=='exam')scrollTo(0,0)};
const hms=s=>{s=Math.max(0,Math.ceil(s));return[s/3600,s/60%60,s%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':')};
const left=()=>(S.endAt-Date.now())/1000;
const live=()=>S&&['q','review','end'].includes(S.stage);
const keep=()=>{if(live()){if(S.timed&&S.endAt)S.left=Math.max(0,left());SL[S.kind]=S;save(KS[S.kind],S)}};
const drop=k=>{SL[k]=null;save(KS[k],null)};
const stop=()=>{clearInterval(tick);tick=0};
const full=on=>{try{if(on)document.documentElement.requestFullscreen?.()?.catch?.(()=>{});else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch{}};
const dateStr=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return`${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`};

const sleft=s=>s.endAt?(s.endAt-Date.now())/1000:s.left;
function home(){
  stop();S=null;show('start');full(false);
  for(const k of['exam','drill']){const s=SL[k];
    $(k+'-st').hidden=$(k+'-go').hidden=!s;$(k+'-new').classList.toggle('go',!s);
    $(k+'-new').textContent=k==='exam'?(s?'重新抽題':'開始模擬考'):(s?'重新開始':'開始練習');
    if(s)$(k+'-st').textContent=`還沒做完：已答 ${Object.keys(s.ans).length} / ${s.ids.length} 題`+(k==='exam'?(sleft(s)>0?`，時間還在走，剩 ${hms(sleft(s))}`:'，時間已到'):'')}
  const d=SL.redo;$('redo-st').hidden=!d;if(d)$('redo-tx').textContent=`錯題重做還沒做完：已答 ${Object.keys(d.ans).length} / ${d.ids.length} 題`;
  $('f').elements.lang.value=lang;
  const h=load(KH,[]);$('nohist').hidden=h.length>0;
  $('hist').innerHTML=h.slice(0,12).map((r,i)=>`<li><span>${esc(r.title)}<br><small class="mute">${esc(r.date)}</small></span><b>${+r.ok} / ${r.ids.length}</b><button data-h="${i}">看解析</button></li>`).join('');
}
function begin(kind,title,ids){
  const drill=kind!=='exam';drop(kind);
  S={kind,title,ids,timed:!drill,drill,lang,ans:{},flag:{},seen:{},i:0,stage:drill?'q':'welcome'};
  warned=hideT=hideN=false;show('exam');if(drill)clock();draw();
}
function clock(){if(S.timed&&!S.endAt)S.endAt=Date.now()+(S.left??S.ids.length*120)*1000;stop();tick=setInterval(beat,500)}
function resume(){show('exam');clock();draw();beat()}
function beat(){
  if(!S||!S.timed||!S.endAt)return;const l=left();
  if(l<=300&&!warned){warned=true;hideT=false}
  const e=$('clk');if(e){e.textContent=hideT?'◷':'Time Remaining '+hms(l);e.className=l<=300?'warn':''}
  if(l<=0)finish(true);else if(Math.round(l)%5===0)keep();
}

const SECT={
 welcome:()=>`<h2>Confirm your exam</h2><p>Please check that the information below is correct.</p><ul><li><b>Exam:</b> Claude Certified Architect – Foundations (unofficial practice)</li><li><b>Questions:</b> ${S.ids.length}, drawn at random from ${ALL.length}, one correct answer each</li><li><b>Time allowed:</b> ${S.ids.length*2} minutes</li><li><b>Language:</b> ${S.lang==='en'?'English':'Traditional Chinese (practice only)'}</li></ul><p>The clock does not start until you have finished the agreement and the tutorial.</p><p>Select the <b>Next</b> button to continue.</p>`,
 nda:()=>`<h2>Candidate Agreement (practice version)</h2><p>In the real exam, a non-disclosure agreement appears here. This practice version stands in for it.</p><ul><li>I will answer without notes, documentation, AI tools, or help from other people.</li><li>In the real exam, I will not record, copy, or share any question or answer, in any form.</li><li>I understand that this is an unofficial practice exam and that its questions are not actual exam questions.</li></ul><fieldset class="radios"><label><input type="radio" name="nda" value="y" ${S.nda==='y'?'checked':''}><span></span><span>I accept these terms.</span></label><label><input type="radio" name="nda" value="n" ${S.nda==='n'?'checked':''}><span></span><span>I do not accept these terms.</span></label></fieldset>`,
 tut:()=>`<h2>How to use this exam</h2><ul><li><b>Screen:</b> ${matchMedia('(min-width:701px)').matches?'the scenario and the question are on the left, and the answer choices are on the right. Each side scrolls on its own.':'the answer choices are below the question. On a computer they are on the right.'}</li><li><b>Answer:</b> click the circle or the answer text${touch.matches?'':', or press A, B, C, or D'}. Your last selection is your recorded answer.</li><li><b>Move:</b> use <b>Previous</b> and <b>Next</b> at the bottom${touch.matches?'':', or press Alt+P and Alt+N'}.</li><li><b>Flag for Review:</b> use the button at the top right${touch.matches?'':', or press Alt+F,'} to mark a question you want to return to.</li><li><b>Time and progress:</b> both are at the top right. Click either one to hide or show it. The time reappears when 5 minutes remain.</li><li><b>Item Review Screen:</b> it opens after the last question. From there you can review all, incomplete, or flagged questions.</li><li><b>End Review:</b> after you confirm, you cannot return to the questions.</li></ul><p><b>Your time starts when you select Next.</b></p>`
};
const ORDER=['welcome','nda','tut','q'];
const btn=(id,t)=>`<button id="${id}">${t}</button>`,NEXT='<u>N</u>ext →',PREV='← <u>P</u>revious';

function frame(body,{tools='',l='',r='',count=''}={}){
  $('exam').innerHTML=`<div class="t1"><b>CCAR-F Practice Exam (unofficial)<span class="cand"> – Candidate</span></b><div>${S&&S.timed&&S.endAt?`<button id="clk" aria-label="Show or hide time remaining">${hideT?'◷':'Time Remaining '+hms(left())}</button>`:''}${count?`<button id="cnt" aria-label="Show or hide progress">${hideN?'▤':count}</button>`:''}</div></div>
  <div class="t2"><span>${S?btn('exit','離開練習'):''}</span><span>${tools}</span></div><div class="pg" id="pg" tabindex="-1">${body}</div><div class="t3${l.includes('endr')?' four':''}"><span>${l}</span><span>${r}</span></div>`;
}
function draw(top=true){
  const y=$('pg')?.scrollTop||0;
  if(SECT[S.stage])frame(SECT[S.stage](),{r:(S.stage==='welcome'?'':btn('prev',PREV))+btn('next',NEXT)});
  else if(S.stage==='q')drawQ();
  else if(S.stage==='review')drawR();
  else frame(`<h2>End of exam</h2><p>You have completed the review. You can no longer return to the questions.</p><p>Select the <b>End Exam</b> button to finish and see your score on the screen.</p>`,{l:btn('endx','⇥ <u>E</u>nd Exam')});
  if(!top)$('pg').scrollTop=y;keep();
}
function drawQ(){
  const id=S.ids[S.i],q=Q[id],T=S.lang,a=S.ans[id],sc=B[q.f].sc[q.s][T],open=S.drill&&!!a;S.seen[id]=1;
  const st=T==='en'?sc.t.replace(/^Scenario \d+:\s*/,'Scenario: '):sc.t.replace(/^情境.\s*/,'情境：');
  const sk=q.f+q.s,fresh=S.scn!==sk;S.scn=sk;if(fresh)S.fold=false;
  frame(`<div class="split"><div class="left">${phone.matches?`<details class="scene" id="scn" lang="${T}" ${S.fold?'':'open'}><summary>${esc(st)}</summary><p>${esc(sc.d)}</p></details>`:`<div class="scene" lang="${T}"><b>${esc(st)}</b><p>${esc(sc.d)}</p></div>`}<p class="stem" id="stem" lang="${T}">${esc(q[T].q)}</p></div>
  <div class="right">${open?`<div lang="${T}">${optsHTML(q,a,T)}</div>${whyHTML(q)}`:`<fieldset class="radios" lang="${T}" aria-labelledby="stem">${q[T].o.map((t,i)=>`<label><input type="radio" name="ans" value="${L[i]}" ${a===L[i]?'checked':''}><span>${L[i]}.</span><span>${esc(t)}</span></label>`).join('')}</fieldset>`}</div></div>`,
  {count:`${S.i+1} of ${S.ids.length}`,
   tools:(S.drill?btn('lang',T==='en'?'換中文':'English'):'')+`<button id="flag" class="${S.flag[id]?'on':''}" aria-pressed="${!!S.flag[id]}">${flagSvg(S.flag[id])}<u>F</u>lag for Review</button>`,
   l:S.drill?btn('rscr','☰ 題目列表'):S.rev?btn('rscr','⇥ Review <u>S</u>creen'):'',r:(S.rev||!S.i?'':btn('prev',PREV))+btn('next',NEXT)});
  $('scn')?.addEventListener('toggle',e=>{if(S)S.fold=!e.target.open});
}
function drawR(){
  const un=S.ids.filter(i=>!S.ans[i]).length;
  frame(`<h2 class="mid">Item Review Screen</h2><details class="ins" ${phone.matches?'':'open'}><summary class="rh">Instructions</summary><p>Below is a summary of your answers. The buttons at the bottom correspond to these choices:</p><ul><li><b>Review All:</b> review all of your questions and answers.</li><li><b>Review Incomplete:</b> review only the questions you have not answered.</li><li><b>Review Flagged:</b> review only the questions flagged for review. Click a flag icon to change it.</li></ul><p>You may also click a question number to go directly to that question.</p></details>
  <div class="rh"><span>Exam Section</span><span>(${un} Unseen/Incomplete)</span></div><div class="grid">${S.ids.map((id,i)=>`<div><button data-fl="${id}" aria-label="Flag question ${i+1}" aria-pressed="${!!S.flag[id]}">${flagSvg(S.flag[id])}</button><button class="g" data-q="${i}"><span>Question ${i+1}</span>${S.ans[id]?'':`<em>${S.seen[id]?'Incomplete':'Unseen'}</em>`}</button></div>`).join('')}</div>`,
  {l:btn('endr','⇥ <u>E</u>nd Review'),r:btn('ra','Review <u>A</u>ll')+btn('ri','Review <u>I</u>ncomplete')+btn('rf','Review Fla<u>g</u>ged')});
}
function box(t,m,fn,only){
  $('dt').textContent=t;$('dp').textContent=m;yes=fn;$('dn').hidden=!!only;$('dy').textContent=only?'OK':'Yes';
  $('dlg').showModal();(only?$('dy'):$('dn')).focus();
}
function step(d){
  if(S.stage==='q')S.fold=true;
  if(S.stage==='nda'&&d>0){
    if(!S.nda)return box('Agreement','Please select an answer before you continue.',null,true);
    if(S.nda==='n')return box('Agreement','If you do not accept the terms, the exam will end.\n\nAre you sure you want to end this exam?',()=>{S=null;home()});
  }
  if(S.stage==='q'){
    if(S.rev){const n=S.rev.indexOf(S.i)+1;if(n>=S.rev.length){S.rev=null;S.stage='review'}else S.i=S.rev[n]}
    else if(S.i+d>=S.ids.length)S.stage='review';
    else if(S.i+d>=0)S.i+=d;
    return draw();
  }
  S.stage=ORDER[ORDER.indexOf(S.stage)+d];if(S.stage==='q')clock();draw();
}
function review(list,msg){if(!list.length)return box('Item Review',msg,null,true);S.rev=list;S.i=list[0];S.stage='q';draw()}
function endReview(){
  const n=S.ids.filter(i=>!S.ans[i]).length;
  box('End Review',`You have chosen to end the current review${n?`, but have ${n} incomplete question${n>1?'s':''}`:''}. If you click Yes, you will NOT be able to return to this review.\n\nAre you sure you want to end this review?`,()=>{
    if(S.drill)return finish();
    box('End Review','Please confirm: your answers will be final.\n\nEnd this review now?',()=>{S.stage='end';draw()})});
}
function finish(auto){
  if($('dlg').open)$('dlg').close();
  const total=S.ids.length*120,ok=S.ids.filter(i=>S.ans[i]===Q[i].a).length,dr=S.drill,k=S.kind;
  R={title:S.title,ids:S.ids,ans:S.ans,flag:S.flag,ok,auto:!!auto,used:S.timed?Math.round(total-Math.max(0,left())):null,date:dateStr()};
  stop();S=null;drop(k);save(KH,[R,...load(KH,[])].slice(0,30));filt=ok<R.ids.length?'bad':'all';
  dr?result():scoreReport();
}

const doms=()=>[1,2,3,4,5].map(d=>{const a=R.ids.filter(i=>Q[i].d===d);return{d,n:a.length,k:a.filter(i=>R.ans[i]===Q[i].a).length}}).filter(x=>x.n);
const pc=(a,b)=>Math.round(a/b*100);
function scoreReport(){
  frame(`<div class="rep"><h2>Score Report (unofficial practice)</h2>${R.auto?'<p><b>Your time expired and the exam ended automatically.</b></p>':''}<dl><dt>Exam:</dt><dd>CCAR-F practice, ${R.ids.length} questions</dd><dt>Date:</dt><dd>${esc(R.date)}</dd><dt>Time used:</dt><dd>${hms(R.used)}</dd><dt>Your score:</dt><dd><b>${R.ok} of ${R.ids.length} correct (${pc(R.ok,R.ids.length)}%)</b></dd><dt>Readiness line:</dt><dd>75%, ${R.ok/R.ids.length>=.75?'reached':'not reached'}</dd></dl>
  <table><thead><tr><th>Section performance</th><th>Correct</th></tr></thead><tbody>${doms().map(x=>`<tr><td>${esc(DEN[x.d])}</td><td>${pc(x.k,x.n)}%</td></tr>`).join('')}</tbody></table><p><small>The 75% line was set by the authors of these questions. It does not convert to the real exam's 720 on a 100–1000 scale.</small></p></div>`,{r:btn('toR','看中文解析 →')});
  show('exam');
}
function optsHTML(q,a,T){return q[T].o.map((t,i)=>{const c=L[i],k=c===q.a?'ok':c===a?'no':'';return`<div class="opt ${k}"><b>${c}.</b><span>${esc(t)}${k?`<br><span class="tag">${k==='ok'?(c===a?'正確答案，你答對了':'正確答案'):'你的答案'}</span>`:''}${q.x[c]?`<em lang="zh-Hant">${esc(q.x[c])}</em>`:''}</span></div>`}).join('')}
const whyHTML=q=>`<div class="why"><p><b>為什麼選 ${q.a}：</b>${esc(q.why)}</p>${q.tip?`<p><b>實務提醒：</b>${esc(q.tip)}</p>`:''}<p class="mute"><small>考點：${esc(q.topic)}<br>領域 ${q.d} ${DOM[q.d]}，指南任務 ${esc(q.task)}</small></p></div>`;
function copyText(){
  const bad=R.ids.filter(i=>R.ans[i]!==Q[i].a),fl=Object.keys(R.flag);
  return `CCAR-F 模擬考 ${R.title}：${R.ok}/${R.ids.length}${R.used!=null?`，用時 ${hms(R.used)}`:''}\n`+(bad.length?'答錯：'+bad.map(i=>`${i}（我選 ${R.ans[i]||'未答'}）`).join('、'):'全部答對')+(fl.length?'\n不確定：'+fl.join('、'):'');
}
function result(){
  const bad=R.ids.filter(i=>R.ans[i]!==Q[i].a);show('result');full(false);
  $('result').innerHTML=`<div class="score"><div class="wrap"><div class="big">${R.ok}<span> / ${R.ids.length}</span></div><div><h2>${esc(R.title)}：答對 ${pc(R.ok,R.ids.length)}%</h2><p>${R.auto?'時間到，系統自動結束考試。':''}${R.used!=null?`用時 ${hms(R.used)}。`:''}出題者建議的報考參考線是 75%，不能換算成正式考試的 720 分。</p>
  <div class="acts">${bad.length?`<button class="go" id="redo">重做 ${bad.length} 題錯題</button>`:''}<button id="copy">複製成績</button><button id="back">回首頁</button></div><div id="copied" role="status"></div></div></div></div>
  <div class="wrap low"><h2>各領域答對題數</h2><div class="dom">${doms().map(x=>`<div><span>${x.d}. ${DOM[x.d]}</span><s><i style="width:${x.k/x.n*100}%"></i></s><b>${x.k} / ${x.n}</b></div>`).join('')}</div>
  <div class="row"><h2>逐題解析</h2><button id="rlang">${lang==='zh'?'題目換 English':'題目換中文'}</button></div><div class="filt">${[['bad','答錯',bad.length],['flag','標記過',Object.keys(R.flag).length],['all','全部',R.ids.length]].map(([k,t,n])=>`<button data-f="${k}" aria-pressed="${filt===k}">${t} ${n}</button>`).join('')}</div><div id="revs"></div></div>`;
  revs();
}
function revs(){
  const ids=R.ids.filter(i=>filt==='all'||(filt==='bad'?R.ans[i]!==Q[i].a:R.flag[i]));
  $('revs').innerHTML=ids.map(i=>{const q=Q[i],sc=B[q.f].sc[q.s][lang];return`<article class="rev"><h2>${q.f} 卷第 ${q.n} 題<small class="mute">${R.ans[i]?'':'（未作答）'}</small></h2><details><summary>${esc(sc.t)}</summary><p>${esc(sc.d)}</p></details><p class="stem" lang="${lang}">${esc(q[lang].q)}</p><div lang="${lang}">${optsHTML(q,R.ans[i],lang)}</div>${whyHTML(q)}</article>`}).join('')||'<p class="mute">這個分類沒有題目。</p>';
}
const setFlag=id=>{S.flag[id]?delete S.flag[id]:S.flag[id]=1;draw(false)};

const range=$('f').elements.range;
range.innerHTML=`<option value="0">全部 ${ALL.length} 題</option>`+[1,2,3,4,5].map(d=>`<option value="${d}">只練領域 ${d} ${DOM[d]}（${ALL.filter(i=>Q[i].d===d).length} 題）</option>`).join('');
for(const e of document.querySelectorAll('[data-all]'))e.textContent=ALL.length;
for(const e of document.querySelectorAll('[data-size]'))e.textContent=SIZE;
for(const e of document.querySelectorAll('[data-min]'))e.textContent=SIZE*2;
const ask=(k,go)=>SL[k]?box('重新開始',(k==='exam'?'上一場模擬考':k==='drill'?'上次的練習':'上次的錯題重做')+'還沒做完，重新開始會清掉它的作答。\n\n要重新開始嗎？',go):go();
$('f').onsubmit=e=>e.preventDefault();
$('f').onchange=e=>{if(e.target.name==='lang'){lang=e.target.value;save(KL,lang)}};
$('exam-new').onclick=()=>ask('exam',()=>{full($('f').elements.full.checked);begin('exam','模擬考',pick())});
$('drill-new').onclick=()=>ask('drill',()=>{const d=+range.value;begin('drill',d?'練習：'+DOM[d]:'練習：全部題目',ALL.filter(i=>!d||Q[i].d===d))});
$('exam-go').onclick=()=>{S=SL.exam;full($('f').elements.full.checked);resume()};
$('drill-go').onclick=()=>{S=SL.drill;S.lang=lang;resume()};
$('redo-go').onclick=()=>{S=SL.redo;S.lang=lang;resume()};
$('dn').onclick=()=>$('dlg').close();
$('dy').onclick=()=>{const p=yes;yes=null;$('dlg').close();p&&p()};
$('hist').onclick=e=>{const b=e.target.closest('[data-h]');if(b){R=load(KH,[])[+b.dataset.h];filt='all';result()}};
const all=()=>S.ids.map((_,i)=>i);
const ACT={
  next:()=>step(1),prev:()=>step(-1),flag:()=>setFlag(S.ids[S.i]),clk:()=>{hideT=!hideT;beat()},cnt:()=>{hideN=!hideN;draw(false)},
  lang:()=>{lang=S.lang=S.lang==='en'?'zh':'en';save(KL,lang);draw(false)},rscr:()=>{S.rev=null;S.stage='review';draw()},endr:endReview,
  ra:()=>review(all()),ri:()=>review(all().filter(i=>!S.ans[S.ids[i]]),'There are no incomplete questions.'),rf:()=>review(all().filter(i=>S.flag[S.ids[i]]),'There are no flagged questions.'),
  endx:()=>box('End Exam','You have chosen to end this exam.\n\nAre you sure you want to end this exam?',()=>finish()),
  toR:()=>result(),
  exit:()=>{if(!live()){S=null;return home()}box('離開練習',S.timed?'離開後時間會繼續走，可以從首頁回來。\n\n要離開嗎？':'進度會留著，可以從首頁回來。\n\n要離開嗎？',()=>{keep();home()})}
};
$('exam').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.fl)setFlag(b.dataset.fl);else if(b.dataset.q)review(all().slice(+b.dataset.q));else ACT[b.id]?.()};
$('exam').onchange=e=>{const t=e.target;if(t.name==='nda')S.nda=t.value;else if(t.name==='ans'){S.ans[S.ids[S.i]]=t.value;keep();if(S.drill)draw(false)}};
$('result').onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.f){filt=b.dataset.f;for(const x of b.parentNode.children)x.setAttribute('aria-pressed',x===b);revs()}
  else if(b.id==='rlang'){lang=lang==='zh'?'en':'zh';const y=scrollY;result();scrollTo(0,y)}
  else if(b.id==='back')home();
  else if(b.id==='redo')ask('redo',()=>begin('redo','錯題重做',R.ids.filter(i=>R.ans[i]!==Q[i].a)));
  else if(b.id==='copy'){try{await navigator.clipboard.writeText(copyText());$('copied').textContent='已複製，可以貼給 Claude 請它講解。'}catch{$('copied').innerHTML='<textarea readonly aria-label="成績文字"></textarea>';const t=$('copied').firstChild;t.value=copyText();t.select()}}
};
addEventListener('keydown',e=>{
  if($('exam').hidden||$('dlg').open||!S||e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();
  if(e.altKey){const id={n:['next'],p:['prev'],f:['flag'],s:['rscr'],e:['endr','endx'],a:['ra'],i:['ri'],g:['rf']}[k]?.find(x=>$(x));if(id){e.preventDefault();$(id).click()}}
  else if(S.stage==='q'&&/^[a-d]$/.test(k)){const r=document.querySelector(`#exam input[name=ans][value=${k.toUpperCase()}]`);if(r){r.focus();r.click()}}
});
addEventListener('pagehide',keep);
document.addEventListener('visibilitychange',()=>{if(document.hidden)keep();else beat()});
if(!document.documentElement.requestFullscreen)$('f').elements.full.closest('label').hidden=true;
home();
}
