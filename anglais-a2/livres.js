/* --- Bibliothèque : 14 livres, un par jour. Touchez un mot : la phrase est traduite et le mot mis en évidence avec son sens ici. ---
   Contenu dans livres/<id>.json :
   { id, jour, titre, auteur, min, type:'original'|'resume', niveau, intro, source,
     paras:[ [ {en, fr, g:[[expression anglaise, son équivalent dans fr], …]}, … ], … ] }
   g donne le sens dans CE contexte ; si l’équivalent figure tel quel dans fr, il y est surligné. */
const LIVRES=[
 ['old-man','The Old Man and the Sea','Ernest Hemingway','🎣','#c8102e'],
 ['jane-eyre','Jane Eyre','Charlotte Brontë','🕯️','#1d1d1f'],
 ['usher','The Fall of the House of Usher','Edgar Allan Poe','🏚️','#c8102e'],
 ['seagull','Jonathan Livingston Seagull','Richard Bach','🕊️','#1d1d1f'],
 ['gone-wind','Gone with the Wind','Margaret Mitchell','🌳','#c8102e'],
 ['phantom','The Phantom of the Opera','Gaston Leroux','🎭','#1d1d1f'],
 ['twelve-years','12 Years a Slave','Solomon Northup','⛓️','#c8102e'],
 ['tom-sawyer','The Adventures of Tom Sawyer','Mark Twain','🎣','#1d1d1f'],
 ['wuthering','Wuthering Heights','Emily Brontë','🌫️','#c8102e'],
 ['white-fang','White Fang','Jack London','🐺','#1d1d1f'],
 ['little-women','Little Women','Louisa May Alcott','🎄','#c8102e'],
 ['little-prince','The Little Prince','Antoine de Saint-Exupéry','⭐','#1d1d1f'],
 ['tender-night','Tender Is the Night','F. Scott Fitzgerald','🌴','#c8102e'],
 ['chimneys','The Secret of Chimneys','Agatha Christie','🕵️','#1d1d1f']];
const LV_TYPE=Object.fromEntries(['jane-eyre','usher','phantom','twelve-years','tom-sawyer','wuthering','white-fang','little-women'].map(k=>[k,'📜 Texte original']).concat(['old-man','seagull','gone-wind','little-prince','tender-night','chimneys'].map(k=>[k,'✏️ Version facile'])));
const LV_BOOK={d:{},id:null,mot:null};
// Petits mots fréquents, au cas où une phrase n’en donne pas le sens.
const LV_MINI={the:'le, la, les',a:'un, une',an:'un, une',and:'et',or:'ou',but:'mais',of:'de',to:'à, vers (ou marque l’infinitif)',in:'dans, en',on:'sur',at:'à',for:'pour, pendant',with:'avec',without:'sans',from:'de, depuis',by:'par, près de',as:'comme, alors que',so:'si, alors, tellement',that:'que, qui, ce, cela',this:'ce, cette, ceci',these:'ces',those:'ces, ceux',it:'il, elle, ça',its:'son, sa, ses',he:'il',she:'elle',they:'ils, elles',we:'nous',you:'tu, vous',i:'je',me:'me, moi',him:'le, lui',her:'la, lui, son, sa',his:'son, sa, ses',my:'mon, ma, mes',our:'notre, nos',their:'leur, leurs',them:'les, eux',us:'nous',your:'ton, votre',is:'est',are:'sont',was:'était',were:'étaient',be:'être',been:'été',had:'avait',has:'a',have:'avoir',do:'faire (ou auxiliaire)',did:'a fait (ou auxiliaire du passé)',not:'ne… pas',no:'non, aucun',there:'là, il y a',then:'puis, alors',when:'quand',where:'où',what:'quoi, ce que',who:'qui',which:'qui, que, lequel',if:'si',all:'tout, tous',very:'très',would:'conditionnel (-rait)',could:'pouvait, pourrait',will:'futur (-ra)',should:'devrait',can:'peut',into:'dans (avec mouvement)',up:'en haut, vers le haut',out:'dehors',down:'en bas',over:'au-dessus, par-dessus',about:'à propos de, environ',after:'après',before:'avant',again:'encore, de nouveau',now:'maintenant',one:'un, une, on',some:'quelques, du',any:'aucun, n’importe quel',more:'plus',much:'beaucoup',most:'le plus',only:'seulement',just:'juste, venir de',also:'aussi',too:'aussi, trop',every:'chaque',each:'chaque',other:'autre',than:'que (comparaison)',like:'comme',how:'comment',why:'pourquoi'};
function lvState(){S.livres=S.livres||{};return S.livres}
function vLivres(){
  LV_BOOK.id=null;lvSheet(false);window.scrollTo(0,0);
  const st=lvState(),lus=LIVRES.filter(b=>st[b[0]]).length;
  $('view').innerHTML=`${atelierBack}<h2>📚 Bibliothèque</h2>
  <p class="mute">Un livre par jour, 10 à 15 minutes. Lisez en anglais ; quand un mot bloque, <b>touchez-le</b> : la phrase entière est traduite et le mot est mis en évidence avec son sens <b>dans cette phrase</b>.</p>
  <div class="tip" style="margin:0 0 12px">📖 ${lus}/14 lus · <b>Texte original</b> = le vrai début du livre (libre de droits). <b>Version facile</b> = le livre est encore protégé par le droit d’auteur, alors c’est l’histoire racontée en anglais simple.</div>
  ${LIVRES.map((b,i)=>`<button class="card" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left;font:inherit;color:var(--ink);margin:0 0 8px;padding:10px 12px;cursor:pointer" onclick="vLivre('${b[0]}')">
    <div style="width:44px;height:58px;flex:none;border-radius:5px;background:${b[4]};display:flex;align-items:center;justify-content:center;font-size:22px;box-shadow:inset -5px 0 0 rgba(0,0,0,.2)">${b[3]}</div>
    <div style="flex:1;min-width:0"><div class="mute" style="font-size:13px">Jour ${i+1} · ${LV_TYPE[b[0]]}${st[b[0]]?' · ✅ lu':''}${st[b[0]+'_quiz']!==undefined?' · '+st[b[0]+'_quiz']+'/4':''}</div><b style="font-size:16px">${esc(b[1])}</b><div class="mute" style="font-size:13px">${esc(b[2])}</div></div></button>`).join('')}<div style="height:20px"></div>`;
}
async function vLivre(id){
  LV_BOOK.id=id;LV_BOOK.mot=null;lvSheet(false);window.scrollTo(0,0);
  const meta=LIVRES.find(b=>b[0]===id),back=`<a class="back" onclick="vLivres()">← Bibliothèque</a>`;
  if(!LV_BOOK.d[id]){$('view').innerHTML=`${back}<h2>${meta[3]} ${esc(meta[1])}</h2><p class="mute">Chargement…</p>`;
    try{LV_BOOK.d[id]=await (await fetch('livres/'+id+'.json')).json()}catch(e){$('view').innerHTML=`${back}<h2>${esc(meta[1])}</h2><p>Impossible de charger le livre. Vérifiez la connexion.</p>`;return}}
  if(LV_BOOK.id!==id)return;
  const b=LV_BOOK.d[id],st=lvState();
  const badge=b.type==='original'?'📜 Texte original':'✏️ Version facile';
  let n=0;
  const html=b.paras.map((p,pi)=>`<p class="lv-p">${p.map((s,si)=>`<span class="lv-s">${lvWords(s.en,pi,si)}</span>`).join(' ')}</p>`).join('');
  $('view').innerHTML=`${back}<div class="mute">Jour ${b.jour} · ${b.min} min · ${badge} · niveau ${esc(b.niveau)}</div>
  <h2 style="margin:4px 0">${meta[3]} ${esc(b.titre)}</h2><div class="mute" style="margin-bottom:8px">${esc(b.auteur)}</div>
  <div class="tip" style="margin:0 0 12px">🇫🇷 ${esc(b.intro)}</div>
  <div class="row" style="margin:0 0 10px;gap:6px"><button class="btn" style="width:auto" onclick="lvAll(false)">🔊 Écouter</button><button class="btn" style="width:auto" onclick="lvAll(true)">🐢 Lentement</button></div>
  <div class="lv-text">${html}</div>
  <div class="mute" style="font-size:13px;margin:8px 0">${esc(b.source||'')}</div>
  ${lvQuizHtml(b)}
  <button class="btn primary" style="width:100%;margin-bottom:55vh" onclick="lvFini('${id}')">${st[id]?'✅ Déjà lu · relire demain':'✅ J’ai fini ma lecture du jour'}</button>`;
}
/* Questions de fin de lecture : choix mélangés, explication en français après chaque réponse. */
function lvQuizHtml(b){
  if(!b.quiz||!b.quiz.length)return '';
  LV_BOOK.quiz={id:b.id,rep:{},ok:0};
  return `<h2 style="margin-top:18px">✅ As-tu compris ?</h2><p class="mute">Touche la bonne réponse. Une explication s’affiche ensuite.</p>
  ${b.quiz.map((q,qi)=>{const c=[...q.c].sort(()=>Math.random()-.5);
    return `<div class="card" id="lvq${qi}"><div class="mute" style="font-size:13px">Question ${qi+1}/${b.quiz.length}</div><h3 style="margin:4px 0 8px">${esc(q.q)} <button class="btn lv-qs" onclick="say(_t[${T(q.q)}])">🔊</button></h3>
    ${c.map(x=>`<button class="btn lv-qc" style="display:block;width:100%;text-align:left;margin:0 0 6px;color:var(--ink)" onclick="lvRep(${qi},this,_t[${T(x)}])">${esc(x)}</button>`).join('')}<div class="lv-why"></div></div>`}).join('')}
  <div id="lvscore"></div>`;
}
function lvRep(qi,btn,x){
  const Z=LV_BOOK.quiz,b=LV_BOOK.d[LV_BOOK.id];if(!Z||Z.rep[qi]!==undefined)return;
  const q=b.quiz[qi],ok=x===q.a,box=document.getElementById('lvq'+qi);Z.rep[qi]=ok;if(ok)Z.ok++;
  box.querySelectorAll('.lv-qc').forEach(e=>{e.disabled=true;if(e.textContent===q.a){e.style.background='#248a3d';e.style.color='#fff'}});
  if(!ok){btn.style.background='#c0392b';btn.style.color='#fff'}
  box.querySelector('.lv-why').innerHTML=`<div class="tip">${ok?'✅ Bravo !':'❌ La bonne réponse : <b>'+esc(q.a)+'</b>'}<br>💡 ${esc(q.why)}</div>`;
  const n=Object.keys(Z.rep).length;
  if(n===b.quiz.length){const st=lvState(),k=Z.id+'_quiz';st[k]=Math.max(st[k]||0,Z.ok);save();
    document.getElementById('lvscore').innerHTML=`<div class="card" style="text-align:center"><div style="font-size:42px">${Z.ok===n?'🏆':Z.ok>=n/2?'👍':'📖'}</div><h3>${Z.ok}/${n} bonnes réponses</h3><div class="mute">${Z.ok===n?'Parfait, tu as tout compris !':Z.ok>=n/2?'Bien ! Relis les phrases des questions ratées.':'Relis le texte en touchant les mots, puis réessaie demain.'}</div></div>`;
    if(Z.ok===n&&typeof confetti==='function')confetti()}
}
function lvWords(en,pi,si){
  // Chaque mot devient touchable ; la ponctuation reste du texte simple.
  return en.replace(/[A-Za-zÀ-ÿ’'\-]+|[^A-Za-zÀ-ÿ’'\-]+/g,(m,off)=>/[A-Za-zÀ-ÿ]/.test(m)?`<span class="lv-w" onclick="lvTap(${pi},${si},${off},event)">${esc(m)}</span>`:esc(m));
}
function lvFind(s,off){
  // Cherche l’expression du glossaire qui couvre le mot touché (la plus longue gagne).
  const low=s.en.toLowerCase();let best=null;
  for(const [k,fr] of (s.g||[])){
    const kl=k.toLowerCase();let i=-1;
    while((i=low.indexOf(kl,i+1))>=0){
      const okL=i===0||!/[a-z]/i.test(low[i-1]),okR=i+kl.length>=low.length||!/[a-z]/i.test(low[i+kl.length]);
      if(okL&&okR&&off>=i&&off<i+kl.length&&(!best||kl.length>best.len))best={i,len:kl.length,k,fr};
    }
  }
  return best;
}
function lvMark(txt,i,len){return esc(txt.slice(0,i))+'<mark class="lv-hl">'+esc(txt.slice(i,i+len))+'</mark>'+esc(txt.slice(i+len))}
function lvTap(pi,si,off,ev){
  const b=LV_BOOK.d[LV_BOOK.id],s=b.paras[pi][si];
  const wm=s.en.slice(off).match(/^[A-Za-zÀ-ÿ’'\-]+/),word=wm?wm[0]:'';
  document.querySelectorAll('.lv-s.on').forEach(e=>e.classList.remove('on'));
  const sp=ev&&ev.target&&ev.target.closest('.lv-s');if(sp)sp.classList.add('on');
  const f=lvFind(s,off);
  const enH=f?lvMark(s.en,f.i,f.len):lvMark(s.en,off,word.length);
  let frH=esc(s.fr),sens='';
  if(f){const j=s.fr.toLowerCase().indexOf(f.fr.toLowerCase());if(j>=0)frH=lvMark(s.fr,j,f.fr.length);
    sens=`<div style="margin-top:8px"><b>${esc(f.k)}</b> = <b class="lv-sens">${esc(f.fr)}</b> <span class="mute">(dans cette phrase)</span></div>`}
  else{const m=LV_MINI[word.toLowerCase().replace(/’|'.*/g,'')];sens=m?`<div style="margin-top:8px"><b>${esc(word)}</b> ≈ ${esc(m)} <span class="mute">(sens général : regardez la phrase traduite)</span></div>`:`<div class="mute" style="margin-top:8px">Pas de sens isolé pour « ${esc(word)} » : regardez la phrase traduite.</div>`}
  LV_BOOK.mot={en:s.en,word:f?f.k:word};
  lvSheet(`<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button class="btn lv-b" onclick="say(LV_BOOK.mot.word)">🔊 Mot</button><button class="btn lv-b" onclick="say(LV_BOOK.mot.en)">🔊 Phrase</button><button class="btn lv-b" onclick="say(LV_BOOK.mot.en,true)">🐢</button><span style="flex:1"></span><button class="btn lv-b" aria-label="Fermer" onclick="lvSheet(false)">✕</button></div>
   <div class="lv-en">🇬🇧 ${enH}</div>
   <div class="lv-fr">🇫🇷 ${frH}</div>${sens}`);
  // Si la feuille cache le mot touché, on fait défiler le texte juste au-dessus.
  const sh=document.getElementById('lvsheet'),w=ev&&ev.target;
  if(sh&&w&&w.getBoundingClientRect){const r=w.getBoundingClientRect(),top=sh.getBoundingClientRect().top;if(r.bottom>top-8)window.scrollBy({top:r.bottom-top+40,behavior:'smooth'})}
}
function lvSheet(html){
  let el=document.getElementById('lvsheet');
  if(!html){if(el)el.remove();document.querySelectorAll('.lv-s.on').forEach(e=>e.classList.remove('on'));return}
  if(!el){el=document.createElement('div');el.id='lvsheet';document.body.appendChild(el)}
  el.innerHTML=html;
}
function lvAll(slow){const b=LV_BOOK.d[LV_BOOK.id];if(b)say(b.paras.map(p=>p.map(s=>s.en).join(' ')).join(' '),slow)}
function lvFini(id){lvState()[id]=new Date().toISOString().slice(0,10);save();lvSheet(false);if(typeof confetti==='function')confetti();toast('Bravo ! Lecture du jour terminée 📚');vLivres()}
(function(){const st=document.createElement('style');st.textContent=`
.lv-text{font-size:19px;line-height:1.75}.lv-p{margin:0 0 14px}
.lv-w{cursor:pointer;border-radius:4px;-webkit-tap-highlight-color:transparent}
.lv-s.on{background:rgba(232,163,23,.18);border-radius:4px}
.lv-hl{background:#e8a317;color:#111;border-radius:4px;padding:0 2px}
#lvsheet{position:fixed;left:6px;right:6px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:25;max-height:46vh;overflow:auto;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:16px;padding:8px 12px 10px;box-shadow:0 -8px 30px rgba(0,0,0,.35);font-size:15px}
#view .lv-qc:disabled{opacity:1;cursor:default}
#view .lv-qs{width:auto;min-height:30px;padding:2px 8px;margin:0;font-size:13px;vertical-align:middle}
#lvsheet .lv-b{width:auto;min-height:34px;padding:4px 10px;margin:0;font-size:14px}
#lvsheet .lv-en{font-size:16px;line-height:1.45;margin-top:6px}#lvsheet .lv-fr{font-size:16px;line-height:1.45;margin-top:6px;color:var(--mute)}#lvsheet .lv-fr .lv-hl{color:#111}
.lv-sens{color:var(--brand)}`;document.head.appendChild(st)})();
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('nav'))lvSheet(false)},true);
