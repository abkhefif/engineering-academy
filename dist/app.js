import {validatePack,mergeExercises,progress,orderExercises,decode16,bitResult,CONFIDENCE,isSettled,confidenceCase,errorNotebook,errorExercises,seededPick} from './engine.js';
import {WIDGETS} from './widgets.js';
import {albumPage, cardChallengeRun} from './cards.js';
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='engineering-academy-v1', THEME_KEY='engineering-academy-theme';
let state={schemaVersion:1,attempts:[],custom:[],manualErrors:[]}, writable=true;
try {const saved=localStorage.getItem(KEY);if(saved){const parsed=JSON.parse(saved);if(parsed.schemaVersion!==1||!Array.isArray(parsed.attempts)||!Array.isArray(parsed.custom))throw Error('Sauvegarde incompatible');state=parsed;}}catch(e){writable=false;$('#notice').textContent='Sauvegarde illisible ou stockage inaccessible. Exportez votre travail avant de quitter. Les données existantes sont conservées.';}
if(!Array.isArray(state.manualErrors)) state.manualErrors=[];   // champ ajouté en V2, absent des anciennes sauvegardes
function save(){try{if(!writable)throw Error();localStorage.setItem(KEY,JSON.stringify(state));}catch{$('#notice').textContent='Sauvegarde locale indisponible. Exportez votre travail avant de fermer.';}}
function newId(){return (crypto.randomUUID?crypto.randomUUID():Date.now().toString(16)+Math.random().toString(16).slice(2));}
let exercises=[];
try{const response=await fetch('exercises.json');if(!response.ok)throw Error();exercises=mergeExercises(validatePack(await response.json()).exercises,state.custom);}catch{$('#notice').textContent='Impossible de charger les exercices. Lancez le serveur indiqué dans README.md.';}
let courses={courses:[]}, codeBank={items:[]};
try{const r=await fetch('courses.json');if(r.ok)courses=await r.json();}catch{}
try{const r=await fetch('code.json');if(r.ok)codeBank=await r.json();}catch{}
let cardsData={sets:[],cards:[]};
try{const r=await fetch('cards.json');if(r.ok)cardsData=await r.json();}catch{}
let glossary={terms:[]};
try{const r=await fetch('glossary.json');if(r.ok)glossary=await r.json();}catch{}
const app=$('#app');
let queue=[];   // file de révision (ex. « refaire mes erreurs ») ; vide = ordre normal

// --- Thème clair / sombre ---
function applyTheme(t){document.documentElement.dataset.theme=t;$('#theme').textContent=t==='light'?'Mode sombre':'Mode clair';}
let theme='dark';try{theme=localStorage.getItem(THEME_KEY)||'dark';}catch{}
applyTheme(theme);
$('#theme').onclick=()=>{theme=theme==='light'?'dark':'light';applyTheme(theme);try{localStorage.setItem(THEME_KEY,theme);}catch{}};

function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('#export').onclick=()=>download('academy-backup.json',JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2),'application/json');
function confText(a){return Number.isInteger(a.confidence)?CONFIDENCE[a.confidence]:'non indiquée';}
$('#markdown').onclick=()=>{
 const attempts=state.attempts.map(a=>`## ${a.title}\n\n- Date — ${a.date}\n- Compétence — ${a.skill}\n- Mode — ${a.mode||a.kind}\n- Résultat — ${a.score}/10 (${a.assessment})\n- Assistance — ${a.assisted?'oui':'non'}\n- Confiance — ${confText(a)}${a.lucky?' (trouvé par hasard)':''}\n- Diagnostic — ${confidenceCase(a)||'—'}\n- Erreur — ${a.error}\n- Durée — ${a.seconds} s\n\nRéponse\n\n${a.response}\n\nCorrection\n\n${a.reference}\n`).join('\n');
 const notebook=errorNotebook(state.attempts,state.manualErrors).map(e=>`- [${e.origin}] ${e.skill} — ${e.title} — confiance : ${confText(e)}${e.lucky?' — trouvé par hasard':''}`).join('\n');
 const reviews=[...new Set(exercises.map(q=>q.skill))].map(s=>{const p=progress(state.attempts,s);return `- ${s} — ${p.status} — ${p.due?new Date(p.due).toLocaleDateString('fr-FR'):'à découvrir'}`;}).join('\n');
 download('academy-bilan.md','# Bilan Engineering Academy\n\n'+new Date().toLocaleDateString('fr-FR')+'\n\n'+attempts+'\n## Carnet d’erreurs\n\n'+(notebook||'Aucune erreur enregistrée.')+'\n\n## Révisions\n\n'+reviews,'text/markdown');
};

const pages={'Apprendre':()=>learnHome(),'Collection':()=>albumPage(cardCtx()),'Quiz':()=>lessonHome(),'Code':()=>codeHome(),'Glossaire':()=>glossaryPage(),'Fiches':()=>fichesHome(),'Carnet d’erreurs':notebook,'Mode examen':exam,'Tableau de bord':home,'Exercices':catalog,'Progression':history,'Binary Lab':binary,'Complexity Master':complexity,'Importer':imports};
function go(name){document.querySelectorAll('#nav button,#tabbar button').forEach(x=>x.classList.toggle('active',x.dataset.page===name||(name in MORE_PAGES&&x.dataset.page==='Plus')));queue=[];document.body.classList.remove('lesson-mode');window.scrollTo(0,0);pages[name]();}
for(const name of Object.keys(pages)){const b=document.createElement('button');b.textContent=name;b.dataset.page=name;b.onclick=()=>go(name);$('#nav').append(b);}
// Barre d'onglets mobile : 4 destinations principales + « Plus »
const ICONS={Apprendre:'<path d="M4 5h10a4 4 0 0 1 4 4v10H8a4 4 0 0 1-4-4z"/><path d="M8 9h6M8 13h6"/>',Quiz:'<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5v.7M12 17h.01"/>',Code:'<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>','Carnet d’erreurs':'<path d="M6 4h10l2 2v14H6z"/><path d="M9 10h6M9 14h4"/>',Plus:'<circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/>'};
const TAB_LABEL={'Carnet d’erreurs':'Carnet'};
const MORE_PAGES={'Collection':1,'Glossaire':1,'Fiches':1,'Mode examen':1,'Tableau de bord':1,'Exercices':1,'Progression':1,'Binary Lab':1,'Complexity Master':1,'Importer':1,'Plus':1};
pages['Plus']=morePage;
for(const name of ['Apprendre','Quiz','Code','Carnet d’erreurs','Plus']){const b=document.createElement('button');b.dataset.page=name;b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg><span>${TAB_LABEL[name]||name}</span>`;b.onclick=()=>go(name);$('#tabbar').append(b);}
function morePage(){
 document.body.classList.add('lesson-mode');
 const items=[['Collection','Cartes à collectionner : une par notion, de Commune à Légendaire'],['Glossaire','Les termes techniques, avec leurs confusions fréquentes'],['Fiches','Une page de synthèse par catégorie, réponses masquables'],['Mode examen','Sans aide ni correction avant la fin'],['Tableau de bord','Chiffres et révisions dues'],['Exercices','Toutes les questions, filtrables'],['Progression','Statut par compétence et historique'],['Binary Lab','Manipuler un octet'],['Complexity Master','Courbes de croissance'],['Importer','Ajouter des exercices ou restaurer une sauvegarde']];
 app.innerHTML=`<div class="lhome"><h1 class="lpage">Plus</h1>${items.map(([n,d])=>`<button class="lunit" data-p="${esc(n)}"><span class="lcat-t">${esc(n)}</span><small>${esc(d)}</small></button>`).join('')}
 <h2 class="lh2">Réglages</h2><div class="lrow"><button class="lpill" id="mtheme">${theme==='light'?'Passer en mode sombre':'Passer en mode clair'}</button></div>
 <div class="lrow"><button class="lpill" id="mexp">Sauvegarder (JSON)</button><button class="lpill" id="mmd">Bilan (Markdown)</button></div>
 <p class="lnote">Ta progression est enregistrée dans ce navigateur. Sauvegarde-la de temps en temps, et restaure-la sur un autre appareil depuis « Importer ».</p></div>`;
 app.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>go(b.dataset.p));
 $('#mtheme').onclick=()=>{$('#theme').click();morePage();};
 $('#mexp').onclick=()=>$('#export').click(); $('#mmd').onclick=()=>$('#markdown').click();
}

function home(){
 const skills=[...new Set(exercises.map(q=>q.skill))];
 const due=skills.filter(s=>{const p=progress(state.attempts,s);return p.due&&p.due<=Date.now();}).length;
 const sure=state.attempts.filter(a=>confidenceCase(a)==='Erreur avec assurance').length;
 const toRedo=errorExercises(exercises,state.attempts).length;
 app.innerHTML=`<h1>Construire ton raisonnement.</h1><p class="muted">Des défis courts pour comprendre, justifier et préparer ton stage DDS-Web.</p>
 <div class="grid"><div class="card"><div class="big">${exercises.length}</div>exercices disponibles</div><div class="card"><div class="big">${due}</div>compétences à réviser</div><div class="card"><div class="big">${toRedo}</div>exercices à refaire</div><div class="card"><div class="big">${sure}</div>erreurs commises avec assurance</div></div>
 <div class="card"><span class="tag">SESSION PERSONNALISÉE</span><h2>Une question. Ton raisonnement.</h2><p>Les révisions échues passent en premier, puis les notions nouvelles. Tu indiques ta confiance avant de voir la correction.</p><div class="row"><button class="accent" id="start">Commencer un défi</button><button id="redo" ${toRedo?'':'disabled'}>Refaire mes erreurs (${toRedo})</button><button id="go-exam">Mode examen</button></div></div>
 <h2>Ton parcours</h2><div class="grid">${[...new Set(exercises.map(q=>q.module))].map(m=>`<div class="card"><h2>${esc(m)}</h2><p>${exercises.filter(q=>q.module===m).length} exercices</p><button data-module="${esc(m)}">Explorer</button></div>`).join('')}</div>`;
 $('#start').onclick=()=>question(orderExercises(exercises,state.attempts)[0]);
 $('#redo').onclick=()=>{queue=errorExercises(exercises,state.attempts).map(q=>q.id);question(nextFromQueue());};
 $('#go-exam').onclick=exam;
 app.querySelectorAll('[data-module]').forEach(b=>b.onclick=()=>catalog(b.dataset.module));
}
function nextFromQueue(){while(queue.length){const q=exercises.find(x=>x.id===queue.shift());if(q)return q;}return null;}

function catalog(module=''){app.innerHTML='<h1>Exercices</h1><p class="muted">Lecture, correction et justification. Les choix des QCM sont mélangés à chaque ouverture.</p><div class="row"><label>Module <select id="filter"><option value="">Tous les modules</option>'+[...new Set(exercises.map(q=>q.module))].map(m=>`<option ${m===module?'selected':''}>${esc(m)}</option>`).join('')+'</select></label><label>Niveau <select id="level"><option value="">Tous</option><option>1</option><option>2</option><option>3</option></select></label></div><div id="list" class="grid"></div>';function list(){const filtered=exercises.filter(q=>(!$('#filter').value||q.module===$('#filter').value)&&(!$('#level').value||q.level===Number($('#level').value)));$('#list').innerHTML='';for(const q of orderExercises(filtered,state.attempts)){const card=document.createElement('div');card.className='card';card.innerHTML=`<span class="tag">${esc(q.module)} · niveau ${q.level}</span><h2>${esc(q.title)}</h2><p>${esc(progress(state.attempts,q.skill).status)}</p><button>Ouvrir</button>`;card.querySelector('button').onclick=()=>question(q);$('#list').append(card);}}$('#filter').onchange=list;$('#level').onchange=list;list();}

function confidenceField(){return `<label>Ta confiance, avant de voir la correction<select id="confidence" required><option value="">— choisir —</option>${CONFIDENCE.map((c,i)=>`<option value="${i}">${c}</option>`).join('')}</select></label>`;}
function diagnostic(a){const c=confidenceCase(a);if(!c)return '';const note={'Erreur avec assurance':'⚠ Erreur commise avec assurance : c’est le type d’erreur le plus dangereux. Elle passe en tête du carnet.','Erreur reconnue':'Tu savais que tu hésitais : bonne lucidité. À revoir.','Juste mais hésitant':'Juste, mais pas encore solide : la révision reviendra vite.','Juste et sûr':'Juste et sûr.'}[c];return `<p class="${c==='Erreur avec assurance'?'warn':''}"><strong>${c}</strong> — ${note}</p>`;}

function question(q, mode = 'mcq') {
  if (!q) { app.innerHTML='<h1>Session terminée</h1><p>Plus aucun exercice dans cette file. Bravo — reviens au tableau de bord.</p>'; return; }
  if (mode === 'mcq' && !q.options) mode = 'recall';
  const start = Date.now();
  const isQuiz = mode === 'mcq';
  const isRecall = mode === 'recall';
  const options = (q.options || []).map((text, index) => ({text, index}));
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  let input = '<label>Ta réponse ou ta correction<textarea required id="response"></textarea></label>';
  if (isRecall) input = '<p>Réponds à voix haute ou mentalement, en expliquant ton raisonnement.</p><label class="check"><input required type="checkbox"> J’ai formulé ma réponse avant de voir la correction</label>';
  if (isQuiz) input = '<fieldset><legend>Choisis la réponse la plus juste parmi ces propositions</legend>' + options.map(o => `<label class="option"><input required type="radio" name="choice" value="${o.index}">${esc(o.text)}</label>`).join('') + '</fieldset>';
  app.innerHTML = `
    <p class="tag">${esc(q.module)} · ${esc(q.skill)} · niveau ${q.level}${queue.length?` · encore ${queue.length} dans la file`:''}</p>
    <h1>${esc(q.title)}</h1>
    <div class="row" aria-label="Mode d’entraînement">
      <button data-mode="mcq" ${q.options ? '' : 'disabled'} class="${isQuiz ? 'active' : ''}">1 · QCM</button>
      <button data-mode="recall" class="${isRecall ? 'active' : ''}">2 · Rappel sans choix</button>
      <button data-mode="written" class="${mode === 'written' ? 'active' : ''}">Réponse écrite</button>
    </div>
    <div class="card"><p>${esc(q.prompt)}</p><p class="muted">${esc(q.hypothesis)}</p>
      ${q.code ? `<pre>${esc(q.code)}</pre>` : ''}
      <form id="answer">${input}
        ${confidenceField()}
        <label class="check"><input type="checkbox" id="assisted"> J’ai utilisé une aide, mes notes ou une correction vue juste avant</label>
        <button class="accent">${isRecall ? 'Voir la correction' : 'Valider et voir la correction'}</button>
      </form>
    </div><div id="review"></div>`;
  app.querySelectorAll('[data-mode]').forEach(button => {
    button.onclick = () => question(q, button.dataset.mode);
  });
  $('#answer').onsubmit = event => {
    event.preventDefault();
    const choice = isQuiz ? Number(new FormData(event.target).get('choice')) : null;
    const response = isQuiz ? q.options[choice] : isRecall ? 'Réponse formulée oralement ou mentalement, non enregistrée.' : $('#response').value.trim();
    if (!response) return;
    const attempt = {
      id: newId(), date: new Date().toISOString(), exerciseId: q.id,
      version: q.version, title: q.title, skill: q.skill,
      kind: isQuiz ? 'mcq' : isRecall ? 'recall' : q.type === 'mcq' ? 'free' : q.type,
      mode, response, reference: q.reference, assisted: $('#assisted').checked,
      confidence: Number($('#confidence').value), lucky: false,
      seconds: Math.round((Date.now() - start) / 1000),
      score: isQuiz && choice === q.answer ? 10 : 0,
      assessment: isQuiz ? 'QCM automatique' : 'À auto-évaluer',
      error: isQuiz ? choice === q.answer ? 'Réponse exacte' : 'Erreur technique' : 'À préciser'
    };
    state.attempts.push(attempt);
    save();
    event.target.querySelectorAll('input,textarea,button,select').forEach(element => element.disabled = true);
    const correct = isQuiz && choice === q.answer;
    $('#review').innerHTML = `<div class="card"><h2>Correction expliquée</h2>
      <p>${esc(q.reference)}</p><ul>${q.expected.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      ${q.source ? `<p><a href="${esc(q.source)}" target="_blank" rel="noopener">Documentation de référence</a></p>` : ''}
      ${isQuiz ? `<p>Résultat du QCM — ${attempt.score}/10</p>
        ${correct ? '<label class="check"><input type="checkbox" id="lucky"> J’ai trouvé par hasard ou par élimination, sans vraiment savoir</label>' : ''}
        <div id="diag">${diagnostic(attempt)}</div>` : `
        <h2>Auto-évaluation guidée</h2>
        <p>Compare ta réponse initiale aux critères. Une erreur fondamentale limite la note à 4/10.</p>
        ${isRecall ? '<p>Le résultat du rappel repose sur ton auto-évaluation.</p>' : ''}
        <div class="row">${[['Exactitude',4],['Compréhension',3],['Vocabulaire',2],['Clarté',1]].map(([label,max],i) => `<label>${label}<select id="score${i}">${Array.from({length:max+1},(_,n) => `<option>${n}</option>`).join('')}</select></label>`).join('')}</div>
        <label>Nature de l’erreur<select id="error">${['Erreur de compréhension','Erreur technique','Erreur de vocabulaire','Erreur de raisonnement','Confusion entre deux concepts','Oubli d’un cas limite','Mauvaise justification','Réponse exacte'].map(s => `<option>${s}</option>`).join('')}</select></label>
        <label class="check"><input id="fundamental" type="checkbox"> Erreur fondamentale</label>
        <button id="rate">Enregistrer l’auto-évaluation</button><div id="diag"></div>`}
      <p id="saved" role="status"></p>
      <div class="row"><button id="retry">Refaire en QCM</button><button id="recall">Reprendre en rappel sans choix</button><button id="next">${queue.length?'Erreur suivante':'Défi suivant'}</button></div>
      <p class="muted">Un rappel juste après la correction est un entraînement avec assistance. Vérifie à nouveau tes acquis plus tard.</p>
    </div>`;
    if ($('#lucky')) $('#lucky').onchange = e => { attempt.lucky = e.target.checked; save(); $('#diag').innerHTML = diagnostic(attempt); };
    if ($('#rate')) $('#rate').onclick = () => {
      attempt.score = [0,1,2,3].reduce((sum,i) => sum + Number($('#score'+i).value), 0);
      if ($('#fundamental').checked) attempt.score = Math.min(attempt.score,4);
      attempt.error = $('#error').value;
      attempt.assessment = isRecall ? 'Rappel auto-évalué' : 'Auto-évaluation guidée';
      save();
      $('#rate').disabled = true;
      $('#saved').textContent = 'Auto-évaluation enregistrée.';
      $('#diag').innerHTML = diagnostic(attempt);
    };
    function retry(nextMode) {
      question(q, nextMode);
      $('#assisted').checked = true;
      $('#assisted').disabled = true;
    }
    $('#retry').disabled = !q.options;
    $('#retry').onclick = () => retry('mcq');
    $('#recall').onclick = () => retry('recall');
    $('#next').onclick = () => question(queue.length ? nextFromQueue() : orderExercises(exercises.filter(x => x.id !== q.id),state.attempts)[0], mode);
  };
}

// --- Carnet d'erreurs ---
function notebook(){
 const entries=errorNotebook(state.attempts,state.manualErrors);
 const toRedo=errorExercises(exercises,state.attempts);
 app.innerHTML=`<h1>Carnet d’erreurs</h1><p class="muted">Les erreurs commises avec assurance apparaissent en premier. Un QCM réussi « par hasard » compte comme une erreur à revoir.</p>
 <div class="row"><button class="accent" id="redo" ${toRedo.length?'':'disabled'}>Refaire les exercices encore ratés (${toRedo.length})</button></div>
 <div class="card"><h2>Ajouter une erreur faite ailleurs</h2><p class="muted">Pendant une séance avec Claude, à l’oral avec ChatGPT, ou en codant.</p>
 <form id="manual"><div class="row"><label>Notion <input id="m-skill" required placeholder="ex. dds-qos, lambdas"></label><label>Origine <select id="m-origin"><option>Claude</option><option>ChatGPT vocal</option><option>Code</option><option>Autre</option></select></label><label>Confiance au moment de l’erreur <select id="m-conf">${CONFIDENCE.map((c,i)=>`<option value="${i}">${c}</option>`).join('')}</select></label></div>
 <label>Question<textarea id="m-q" required style="min-height:70px"></textarea></label><label>Ma réponse (fausse)<textarea id="m-r" required style="min-height:70px"></textarea></label><label>Correction<textarea id="m-c" required style="min-height:70px"></textarea></label><button>Ajouter au carnet</button></form></div>
 <h2>${entries.length} erreur(s)</h2>
 ${entries.map(e=>`<details class="card"><summary>${Number.isInteger(e.confidence)&&e.confidence>=2?'⚠ ':''}[${esc(e.origin)}] ${esc(e.skill)} — ${esc(e.title)} — ${new Date(e.date).toLocaleDateString('fr-FR')}</summary><p><strong>Confiance :</strong> ${esc(confText(e))}${e.lucky?' — trouvé par hasard':''}</p><p><strong>Ma réponse :</strong></p><pre>${esc(e.response)}</pre><p><strong>Correction :</strong> ${esc(e.reference)}</p>${e.origin!=='Academy'?`<button data-del="${esc(e.id)}">Retirer du carnet</button>`:''}</details>`).join('')}`;
 $('#redo').onclick=()=>{queue=toRedo.map(q=>q.id);question(nextFromQueue());};
 $('#manual').onsubmit=e=>{e.preventDefault();state.manualErrors.push({id:newId(),date:new Date().toISOString(),origin:$('#m-origin').value,skill:$('#m-skill').value.trim(),title:$('#m-q').value.trim().slice(0,80),question:$('#m-q').value.trim(),response:$('#m-r').value.trim(),reference:$('#m-c').value.trim(),confidence:Number($('#m-conf').value)});save();notebook();};
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{state.manualErrors=state.manualErrors.filter(m=>m.id!==b.dataset.del);save();notebook();});
}

// --- Mode examen : sans aide, sans correction avant la fin ---
function exam(){
 const modules=[...new Set(exercises.map(q=>q.module))];
 app.innerHTML=`<h1>Mode examen</h1><p class="muted">Aucune aide, aucune correction avant la fin. Les résultats sont enregistrés à part (mode « examen ») et ne remplacent pas l’entraînement.</p>
 <div class="card"><form id="cfg"><div class="row"><label>Nombre de questions <select id="n"><option>5</option><option selected>10</option><option>15</option></select></label><label>Niveau <select id="lvl"><option value="">Tous</option><option>1</option><option>2</option><option>3</option></select></label><label>Module <select id="mod"><option value="">Tous</option>${modules.map(m=>`<option>${esc(m)}</option>`).join('')}</select></label><label>Graine <input id="seed" type="number" value="${Math.floor(Math.random()*100000)}"></label></div><p class="muted">La même graine redonne le même examen.</p><button class="accent">Commencer l’examen</button></form></div>`;
 $('#cfg').onsubmit=e=>{e.preventDefault();
  const pool=exercises.filter(q=>(!$('#lvl').value||q.level===Number($('#lvl').value))&&(!$('#mod').value||q.module===$('#mod').value));
  const picked=seededPick(pool,Number($('#n').value),Number($('#seed').value)||1);
  if(!picked.length){$('#notice').textContent='Aucun exercice ne correspond à ces filtres.';return;}
  runExam(picked,Number($('#seed').value)||1);};
}
function runExam(picked, seed){
 const answers=[]; const startAll=Date.now();
 function ask(i){
  if(i>=picked.length) return finish();
  const q=picked[i]; const start=Date.now();
  const input=q.options?'<fieldset><legend>Choisis une réponse</legend>'+seededPick(q.options.map((t,k)=>({t,k})),q.options.length,seed+i+1).map(o=>`<label class="option"><input required type="radio" name="choice" value="${o.k}">${esc(o.t)}</label>`).join('')+'</fieldset>':'<label>Ta réponse<textarea required id="response"></textarea></label>';
  app.innerHTML=`<p class="tag">EXAMEN · question ${i+1} / ${picked.length} · graine ${seed}</p><h1>${esc(q.title)}</h1><div class="card"><p>${esc(q.prompt)}</p><p class="muted">${esc(q.hypothesis)}</p>${q.code?`<pre>${esc(q.code)}</pre>`:''}<form id="a">${input}${confidenceField()}<button class="accent">Question suivante</button></form></div>`;
  $('#a').onsubmit=e=>{e.preventDefault();
   const choice=q.options?Number(new FormData(e.target).get('choice')):null;
   const response=q.options?q.options[choice]:$('#response').value.trim(); if(!response)return;
   answers.push({q,choice,response,confidence:Number($('#confidence').value),seconds:Math.round((Date.now()-start)/1000)});ask(i+1);};
 }
 function finish(){
  app.innerHTML=`<h1>Bilan de l’examen</h1><p class="muted">Durée totale : ${Math.round((Date.now()-startAll)/60000)} min. Les QCM sont notés automatiquement ; note toi-même les réponses libres en comparant à la correction (barème : exactitude 4, compréhension 3, vocabulaire 2, clarté 1).</p>
  ${answers.map((a,i)=>`<div class="card"><span class="tag">${esc(a.q.module)} · ${esc(a.q.skill)}</span><h2>${i+1}. ${esc(a.q.title)}</h2><p><strong>Ta réponse :</strong></p><pre>${esc(a.response)}</pre><p><strong>Confiance :</strong> ${CONFIDENCE[a.confidence]}</p><p><strong>Correction :</strong> ${esc(a.q.reference)}</p>${a.q.options?`<p>QCM — ${a.choice===a.q.answer?'10/10 ✔':'0/10 ✘'}</p>`:`<label>Note sur 10 <select data-score="${i}">${Array.from({length:11},(_,n)=>`<option>${n}</option>`).join('')}</select></label>`}</div>`).join('')}
  <button class="accent" id="save-exam">Enregistrer le bilan</button><p id="exam-saved" role="status"></p>`;
  $('#save-exam').onclick=()=>{
   answers.forEach((a,i)=>{const sel=app.querySelector(`[data-score="${i}"]`);const score=a.q.options?(a.choice===a.q.answer?10:0):Number(sel.value);
    state.attempts.push({id:newId(),date:new Date().toISOString(),exerciseId:a.q.id,version:a.q.version,title:a.q.title,skill:a.q.skill,kind:a.q.options?'mcq':a.q.type,mode:'exam',response:a.response,reference:a.q.reference,assisted:false,confidence:a.confidence,lucky:false,seconds:a.seconds,score,assessment:'Examen',error:score>=8?'Réponse exacte':'À préciser'});});
   save();$('#save-exam').disabled=true;
   const total=answers.reduce((s,a,i)=>{const sel=app.querySelector(`[data-score="${i}"]`);return s+(a.q.options?(a.choice===a.q.answer?10:0):Number(sel.value));},0);
   const sure=state.attempts.slice(-answers.length).filter(a=>confidenceCase(a)==='Erreur avec assurance').length;
   $('#exam-saved').innerHTML=`Bilan enregistré — moyenne ${(total/answers.length).toFixed(1)}/10. Erreurs commises avec assurance : ${sure}. Elles sont dans le carnet d’erreurs.`;};
 }
 ask(0);
}

function history(){const skills=[...new Set(exercises.map(q=>q.skill))];app.innerHTML=`<h1>Progression</h1><p>Les statuts sont des indicateurs issus des tentatives. La maîtrise vérifiée exige une validation humaine dans plusieurs contextes et à distance.</p><div class="card" style="overflow:auto"><table><thead><tr><th>Compétence</th><th>Statut observé</th><th>Prochaine révision</th></tr></thead><tbody>${skills.map(s=>{const p=progress(state.attempts,s);return `<tr><td>${esc(s)}</td><td>${p.status}</td><td>${p.due?new Date(p.due).toLocaleDateString('fr-FR'):'À découvrir'}</td></tr>`;}).join('')}</tbody></table></div><h2>Historique des réponses</h2>${[...state.attempts].reverse().map(a=>`<details class="card"><summary>${esc(a.title)} · ${a.score}/10 · ${a.assisted?'avec aide':'sans aide'} · ${esc(a.assessment)} · ${esc(a.mode || a.kind)}${confidenceCase(a)?' · '+esc(confidenceCase(a)):''}</summary><p>${esc(a.error)}</p><pre>${esc(a.response)}</pre><p>${esc(a.reference)}</p></details>`).join('')}`;}
function binary(){app.innerHTML='<h1>Binary Lab</h1><p>Manipule un octet. Les résultats sont ramenés sur 8 bits, modulo 256.</p><div class="card"><div id="bits" class="row bits"></div><p id="value" class="big"></p><div class="row"><label>Opération <select id="op">'+['AND','OR','XOR','NOT','<<','>>'].map(o=>`<option>${esc(o)}</option>`).join('')+'</select></label><label>Second opérande / décalage <input id="operand" type="number" min="0" max="255" value="15"></label></div><p id="result"></p><button id="apply">Appliquer au registre</button></div><div class="card"><h2>Décoder un buffer 16 bits</h2><p>Deux octets saisis en décimal, dans leur ordre de réception.</p><div class="row"><label>Octet 0 <input id="byte0" type="number" min="0" max="255" value="18"></label><label>Octet 1 <input id="byte1" type="number" min="0" max="255" value="52"></label></div><p id="buffer"></p></div>';let value=42;function render(){const b=Number($('#operand').value),op=$('#op').value;const valid=Number.isInteger(b)&&b>=0&&b<=(['<<','>>'].includes(op)?7:255);$('#apply').disabled=!valid;$('#bits').innerHTML=Array.from({length:8},(_,i)=>`<button class="${value&(1<<(7-i))?'on':''}" aria-label="Bit ${7-i}" aria-pressed="${!!(value&(1<<(7-i)))}">${(value>>(7-i))&1}</button>`).join('');$('#bits').querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{value^=1<<(7-i);render();});$('#value').textContent=`${value} · 0x${value.toString(16).padStart(2,'0').toUpperCase()} · signé complément à deux ${value>=128?value-256:value}`;$('#result').textContent=valid?`Résultat sur 8 bits : ${bitResult(value,b,op)}`:'Utilise un entier entre 0 et 255, ou un décalage entre 0 et 7.';}$('#operand').oninput=render;$('#op').onchange=render;$('#apply').onclick=()=>{value=bitResult(value,Number($('#operand').value),$('#op').value);render();};function buffer(){const a=Number($('#byte0').value),b=Number($('#byte1').value);$('#buffer').textContent=[a,b].every(x=>Number.isInteger(x)&&x>=0&&x<=255)?`Big-endian : ${decode16(a,b)} · Little-endian : ${decode16(a,b,true)}`:'Chaque octet doit être compris entre 0 et 255.';}$('#byte0').oninput=buffer;$('#byte1').oninput=buffer;buffer();render();}
function complexity(){app.innerHTML='<h1>Complexity Master</h1><p>Comparer des fonctions de croissance. Ces valeurs modélisent des opérations, avec constantes unitaires.</p><div class="card"><label>Taille n <input id="size" type="range" min="2" max="1000" value="100"></label><p id="n"></p><canvas id="chart" width="900" height="280" aria-label="Courbes de croissance, échelle logarithmique en ordonnée"></canvas><p class="muted">Abscisse linéaire de 1 à n. Ordonnée log₁₀(1 + opérations), de 0 au maximum affiché.</p><div id="counts"></div></div>';function draw(){const n=Number($('#size').value);$('#n').textContent=`n = ${n}`;const ctx=$('#chart').getContext('2d'),colors=['#76e3bf','#8fbaff','#f8ca77','#dd9fff','#ff8d97'],fns=[()=>1,x=>Math.log2(x),x=>x,x=>x*Math.log2(x),x=>x*x],names=['1','log₂ n','n','n log₂ n','n²'];ctx.clearRect(0,0,900,280);fns.forEach((f,i)=>{ctx.beginPath();ctx.strokeStyle=colors[i];ctx.lineWidth=2;for(let x=1;x<=n;x++){const px=15+(x-1)/(n-1)*870,py=260-Math.log10(1+f(x))/Math.log10(1+n*n)*245;x===1?ctx.moveTo(px,py):ctx.lineTo(px,py);}ctx.stroke();});$('#counts').innerHTML=fns.map((f,i)=>`<p style="color:${colors[i]}">${names[i]} ≈ ${Math.round(f(n)).toLocaleString('fr-FR')} opérations</p>`).join('');}$('#size').oninput=draw;draw();}
function imports(){app.innerHTML='<h1>Faire évoluer ton atelier</h1><div class="card"><h2>Importer des exercices JSON</h2><p>Les versions supérieures remplacent le contenu du même identifiant. Les tentatives précédentes conservent leur réponse et leur correction.</p><input type="file" id="pack" accept=".json,application/json"><p id="import-result" role="status"></p></div><div class="card"><h2>Restaurer une sauvegarde</h2><p>Fusionne les tentatives et le carnet d’erreurs par identifiant avec l’historique présent.</p><input type="file" id="backup" accept=".json,application/json"><p id="restore-result" role="status"></p></div>';
$('#pack').onchange=async e=>{try{const pack=validatePack(JSON.parse(await e.target.files[0].text()));state.custom=mergeExercises(state.custom,pack.exercises);exercises=mergeExercises(exercises,pack.exercises);save();$('#import-result').textContent=`${pack.exercises.length} exercices traités.`;}catch(err){$('#import-result').textContent=err.message;}};
$('#backup').onchange=async e=>{try{const backup=JSON.parse(await e.target.files[0].text());if(backup.schemaVersion!==1||!Array.isArray(backup.attempts)||!Array.isArray(backup.custom))throw Error('Sauvegarde incompatible.');if(backup.custom.length)validatePack({schemaVersion:1,exercises:backup.custom});for(const a of backup.attempts){if(!['id','date','exerciseId','title','skill','response','reference','assessment','error','kind'].every(k=>typeof a[k]==='string')||!Number.isFinite(Date.parse(a.date))||!Number.isFinite(a.score)||a.score<0||a.score>10||typeof a.assisted!=='boolean')throw Error('Tentative invalide.');}const map=new Map(state.attempts.map(a=>[a.id,a]));backup.attempts.forEach(a=>{if(!map.has(a.id))map.set(a.id,a);});state.attempts=[...map.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));state.custom=mergeExercises(state.custom,backup.custom);if(Array.isArray(backup.manualErrors)){const ids=new Set(state.manualErrors.map(m=>m.id));for(const m of backup.manualErrors)if(m&&typeof m.id==='string'&&!ids.has(m.id))state.manualErrors.push(m);}exercises=mergeExercises(exercises,state.custom);save();$('#restore-result').textContent='Sauvegarde fusionnée.';}catch(err){$('#restore-result').textContent=err.message;}};}
// ================= Mode Leçon (mobile d'abord, inspiré des applis d'apprentissage) =================
if(typeof state.xp!=='number') state.xp=0;
const CONF_SHORT=['Je ne sais pas','Je pense','Assez sûr','Certain'];
function activeDays(){const d=new Set(state.attempts.filter(a=>a.mode==='lesson').map(a=>a.date.slice(0,10)));const today=new Date();let week=0;for(let i=0;i<7;i++){const k=new Date(today-i*86400000).toISOString().slice(0,10);if(d.has(k))week++;}return week;}
function vibrate(ms){try{navigator.vibrate&&navigator.vibrate(ms);}catch{}}
function lessonHome(){
 document.body.classList.add('lesson-mode');
 const modules=[...new Set(exercises.map(q=>q.module))];
 const toRedo=errorExercises(exercises,state.attempts).length;
 app.innerHTML=`<div class="lhome">
  <div class="lstats"><div><b>${state.xp}</b><span>XP</span></div><div><b>${activeDays()}/7</b><span>jours actifs</span></div><div><b>${toRedo}</b><span>à revoir</span></div></div>
  <button class="lhero" id="go5"><span class="lhero-t">Quiz rapide</span><span class="lhero-s">5 questions · environ 3 min</span></button>
  <div class="lrow"><button class="lpill" id="go10">10 questions</button><button class="lpill" id="goerr" ${toRedo?'':'disabled'}>Revoir mes erreurs</button></div>
  <h2 class="lh2">Choisir un thème</h2>
  <div class="lchips">${modules.map(m=>`<button class="lchip" data-m="${esc(m)}">${esc(m)}<small>${exercises.filter(q=>q.module===m).length}</small></button>`).join('')}</div>
  <p class="lnote">Les XP récompensent l'effort. Ils ne mesurent pas la maîtrise : celle-ci se vérifie à distance, sans aide.</p></div>`;
 $('#go5').onclick=()=>startLesson(orderExercises(exercises,state.attempts).slice(0,5));
 $('#go10').onclick=()=>startLesson(orderExercises(exercises,state.attempts).slice(0,10));
 $('#goerr').onclick=()=>startLesson(errorExercises(exercises,state.attempts).slice(0,10));
 app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>startLesson(orderExercises(exercises.filter(q=>q.module===b.dataset.m),state.attempts).slice(0,5)));
}
function startLesson(list, back=lessonHome){
 const items=list.filter(q=>q&&q.options&&q.options.length);
 if(!items.length) return back();
 const run={items,i:0,results:[],xp:0,back,source:list};
 lessonStep(run);
}
function lessonStep(run){
 const q=run.items[run.i]; const start=Date.now();
 let choice=null, conf=null;
 const opts=seededPick(q.options.map((t,k)=>({t,k})),q.options.length,Date.now()%100000+run.i);
 const pct=Math.round(run.i/run.items.length*100);
 app.innerHTML=`<div class="lesson">
  <div class="ltop"><button class="lclose" id="quit" aria-label="Quitter la leçon">✕</button><div class="lbar"><div style="width:${pct}%"></div></div><span class="lxp">${run.xp} XP</span></div>
  <p class="ltag">${esc(q.module)} · niveau ${q.level}</p>
  <h1 class="lq">${esc(q.prompt)}</h1>
  ${q.code?`<pre class="lcode">${esc(q.code)}</pre>`:''}
  <div class="lopts">${opts.map((o,n)=>`<button class="lopt" data-k="${o.k}"><span class="lkey">${'ABCD'[n]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>
  <p class="lconf-l">Ta confiance</p>
  <div class="lconf">${CONF_SHORT.map((c,n)=>`<button class="lcf" data-c="${n}">${c}</button>`).join('')}</div>
  <div class="lfoot"><button class="lcheck" id="check" disabled>Vérifier</button></div>
  <div class="lsheet" id="sheet" aria-live="polite"></div></div>`;
 const ready=()=>{$('#check').disabled=!(choice!==null&&conf!==null);};
 app.querySelectorAll('.lopt').forEach(b=>b.onclick=()=>{app.querySelectorAll('.lopt').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');choice=Number(b.dataset.k);vibrate(8);ready();});
 app.querySelectorAll('.lcf').forEach(b=>b.onclick=()=>{app.querySelectorAll('.lcf').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');conf=Number(b.dataset.c);ready();});
 $('#quit').onclick=()=>{if(run.results.length===0||confirm('Quitter le quiz ? Tes réponses déjà données sont enregistrées.'))run.back();};
 $('#check').onclick=()=>{
  const ok=choice===q.answer;
  const attempt={id:newId(),date:new Date().toISOString(),exerciseId:q.id,version:q.version,title:q.title,skill:q.skill,kind:'mcq',mode:'lesson',response:q.options[choice],reference:q.reference,assisted:false,confidence:conf,lucky:false,seconds:Math.round((Date.now()-start)/1000),score:ok?10:0,assessment:'QCM automatique',error:ok?'Réponse exacte':'Erreur technique'};
  state.attempts.push(attempt);
  const gain=ok?(conf>=2?15:10):0; run.xp+=gain; state.xp+=gain; save();
  run.results.push({q,ok,conf,attempt});
  app.querySelectorAll('.lopt,.lcf').forEach(b=>b.disabled=true);
  app.querySelectorAll('.lopt').forEach(b=>{const k=Number(b.dataset.k);if(k===q.answer)b.classList.add('good');else if(k===choice)b.classList.add('bad');});
  vibrate(ok?20:[30,40,30]);
  const sure=!ok&&conf>=2;
  $('#check').parentElement.remove();
  const sheet=$('#sheet');
  sheet.className='lsheet open '+(ok?'ok':'ko');
  sheet.innerHTML=`<p class="lverdict">${ok?'Correct !':'Pas tout à fait'}${ok?` <span>+${gain} XP</span>`:''}</p>
   ${sure?'<p class="lwarn">Erreur commise avec assurance : elle passe en tête de ton carnet.</p>':''}
   ${!ok?`<p class="lanswer"><b>Réponse attendue :</b> ${esc(q.options[q.answer])}</p>`:''}
   <details class="lexp" ${ok?'':'open'}><summary>Explication</summary><p>${esc(q.reference)}</p></details>
   ${ok?'<label class="llucky"><input type="checkbox" id="lucky"> J’ai trouvé un peu par hasard</label>':''}
   <button class="lnext" id="next">${run.i+1<run.items.length?'Continuer':'Voir mon bilan'}</button>`;
  if($('#lucky')) $('#lucky').onchange=e=>{attempt.lucky=e.target.checked;if(e.target.checked){state.xp-=gain;run.xp-=gain;}else{state.xp+=gain;run.xp+=gain;}save();};
  $('#next').onclick=()=>{run.i++;run.i<run.items.length?lessonStep(run):lessonEnd(run);};
 };
}
function lessonEnd(run){
 const good=run.results.filter(r=>r.ok&&!r.attempt.lucky).length, n=run.results.length;
 const sure=run.results.filter(r=>!r.ok&&r.conf>=2).length;
 const wrong=run.results.filter(r=>!r.ok||r.attempt.lucky);
 app.innerHTML=`<div class="lesson lend">
  <div class="lring" style="--p:${Math.round(good/n*100)}"><b>${good}/${n}</b><span>réussies</span></div>
  <h1>${good===n?'Quiz parfait !':good>=n/2?'Bien joué.':'Bonne séance d’entraînement.'}</h1>
  <div class="lstats"><div><b>+${run.xp}</b><span>XP</span></div><div><b>${sure}</b><span>erreurs avec assurance</span></div><div><b>${wrong.length}</b><span>à revoir</span></div></div>
  ${wrong.length?`<h2 class="lh2">À revoir</h2>${wrong.map(r=>`<details class="lrev"><summary>${esc(r.q.title)}</summary><p>${esc(r.q.reference)}</p></details>`).join('')}`:''}
  <button class="lhero" id="again"><span class="lhero-t">Nouveau quiz</span><span class="lhero-s">5 questions</span></button>
  <div class="lrow">${wrong.length?'<button class="lpill" id="redo">Refaire mes erreurs</button>':''}<button class="lpill" id="back">Retour</button></div></div>`;
 $('#again').onclick=()=>run.back===lessonHome?startLesson(orderExercises(exercises,state.attempts).slice(0,5)):startLesson(run.source,run.back);
 if($('#redo')) $('#redo').onclick=()=>startLesson(wrong.map(r=>r.q),run.back);
 $('#back').onclick=()=>run.back();
}

// ================= Apprendre : catégories → unités → leçon / quiz / code =================
if(!state.seen||typeof state.seen!=='object') state.seen={};      // cartes de leçon vues, par unité
if(!state.code||typeof state.code!=='object') state.code={};      // résultats des exercices de code
const exById=id=>exercises.find(q=>q.id===id);
function unitQuizScore(u){const last=new Map();for(const a of state.attempts)if(isSettled(a))last.set(a.exerciseId,a);const ok=u.quiz.filter(id=>{const a=last.get(id);return a&&a.score>=8&&!a.assisted&&!a.lucky;}).length;return {ok,total:u.quiz.length};}
function unitCode(u){return codeBank.items.filter(i=>i.unit===u.id);}
function unitDone(u){const q=unitQuizScore(u),code=unitCode(u),cd=code.filter(i=>state.code[i.id]?.done).length;const parts=[state.seen[u.id]?1:0,q.total?q.ok/q.total:1,code.length?cd/code.length:1];return Math.round(parts.reduce((a,b)=>a+b,0)/3*100);}
function bar(p){return `<div class="lbar small"><div style="width:${p}%"></div></div>`;}
function learnHome(){
 document.body.classList.add('lesson-mode');
 app.innerHTML=`<div class="lhome"><h1 class="lpage">Apprendre</h1><p class="lnote">Choisis une catégorie : chaque notion a sa leçon interactive, son quiz et son code à lire ou à déboguer.</p>${cardsData.cards.length?`<button class="lunit tcg-banner" id="tcg"><span class="lcat-t">Collection : ${new Set((state.cardLog||[]).filter(e=>e.ok&&!e.assisted).map(e=>e.card)).size} / ${cardsData.cards.length} cartes</span><small>Gagne une carte par notion, fais-la monter jusqu’à Légendaire en révisant.</small></button>`:''}
 <div class="lcats">${courses.courses.map(c=>{const p=Math.round(c.units.reduce((s,u)=>s+unitDone(u),0)/c.units.length);return `<button class="lcat" data-c="${esc(c.id)}"><span class="lico">${c.icon||'📘'}</span><span class="lcat-t">${esc(c.title)}</span><small>${c.units.length} notions · ${p} %</small>${bar(p)}</button>`;}).join('')}</div></div>`;
 app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>courseView(b.dataset.c));
 if($('#tcg')) $('#tcg').onclick=()=>go('Collection');
}
function courseView(cid){
 const c=courses.courses.find(x=>x.id===cid); if(!c) return learnHome();
 app.innerHTML=`<div class="lhome"><button class="lback" id="bk">← Catégories</button><h1 class="lpage">${c.icon||''} ${esc(c.title)}</h1>
 ${c.units.map(u=>{const q=unitQuizScore(u),code=unitCode(u);return `<button class="lunit" data-u="${esc(u.id)}"><span class="lcat-t">${esc(u.title)}</span><small>${esc(u.summary)}</small><span class="ltags"><i>${state.seen[u.id]?'✔ ':''}Leçon</i><i>Quiz ${q.ok}/${q.total}</i>${code.length?`<i>Code ${code.filter(i=>state.code[i.id]?.done).length}/${code.length}</i>`:''}</span>${bar(unitDone(u))}</button>`;}).join('')}</div>`;
 $('#bk').onclick=learnHome;
 app.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>unitView(cid,b.dataset.u));
}
function unitView(cid,uid,tab='lesson'){
 const c=courses.courses.find(x=>x.id===cid), u=c&&c.units.find(x=>x.id===uid); if(!u) return learnHome();
 const code=unitCode(u), q=unitQuizScore(u);
 app.innerHTML=`<div class="lhome"><button class="lback" id="bk">← ${esc(c.title)}</button><h1 class="lpage">${esc(u.title)}</h1>
 <div class="ltabs"><button data-t="lesson" class="${tab==='lesson'?'on':''}">Leçon</button><button data-t="quiz" class="${tab==='quiz'?'on':''}">Quiz ${q.ok}/${q.total}</button><button data-t="code" class="${tab==='code'?'on':''}" ${code.length?'':'disabled'}>Code ${code.length}</button></div><div id="tab"></div></div>`;
 $('#bk').onclick=()=>courseView(cid);
 app.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>unitView(cid,uid,b.dataset.t));
 const back=()=>unitView(cid,uid,'quiz');
 if(tab==='lesson') cardsView($('#tab'),u,0,()=>unitView(cid,uid,'quiz'),code.length?()=>unitView(cid,uid,'code'):null);
 if(tab==='quiz') $('#tab').innerHTML=`<p class="lnote">${q.total} questions sur cette notion. Réussies sans aide : ${q.ok}.</p><button class="lhero" id="qz"><span class="lhero-t">Lancer le quiz</span><span class="lhero-s">${q.total} questions · niveaux ${[...new Set(u.quiz.map(exById).filter(Boolean).map(x=>x.level))].sort().join(', ')}</span></button><p class="lnote">Les énoncés restent masqués jusqu’au quiz, pour ne pas fausser ta première réponse.</p>`;
 if(tab==='quiz') $('#qz').onclick=()=>startLesson(u.quiz.map(exById),back);
 if(tab==='quiz'){const ids=cardsData.cards.filter(c=>c.unit===u.id).map(c=>c.id);if(ids.length){$('#tab').insertAdjacentHTML('beforeend',`<button class="lpill wide" id="qcards">Défi cartes de cette notion (${ids.length})</button>`);$('#qcards').onclick=()=>cardChallengeRun(cardCtx(),ids,()=>unitView(cid,uid,'quiz'));}}
 if(tab==='code') $('#tab').innerHTML=code.map(i=>`<button class="lunit" data-k="${esc(i.id)}"><span class="lcat-t">${i.kind==='debug'?'🐞 Déboguer':'🔍 Décrypter'} · ${esc(i.title)}</span><small>${esc(i.intro)}</small><span class="ltags"><i>${esc(i.lang.toUpperCase())}</i><i>${i.code.split('\n').length} lignes</i>${state.code[i.id]?.done?'<i>✔ fait</i>':''}</span></button>`).join('');
 if(tab==='code') app.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>codeView(b.dataset.k,()=>unitView(cid,uid,'code')));
}
function cardsView(el,u,i,toQuiz,toCode){
 const card=u.cards[i], n=u.cards.length;
 if(i===n-1){state.seen[u.id]=true;save();}
 let body='';
 if(card.type==='text') body=`<h2>${esc(card.title)}</h2>${card.body.map(p=>`<p>${esc(p)}</p>`).join('')}${card.code?`<pre class="lcode">${esc(card.code)}</pre>`:''}`;
 if(card.type==='widget') body=`<h2>${esc(card.title)}</h2><p class="lnote">${esc(card.intro)}</p><div class="widget" id="wg"></div>`;
 if(card.type==='check') body=`<h2>Vérifie</h2><p>${esc(card.prompt)}</p><div class="lopts">${seededPick(card.options.map((t,k)=>({t,k})),card.options.length,i+7).map(o=>`<button class="lopt" data-k="${o.k}"><span>${esc(o.t)}</span></button>`).join('')}</div><p id="ck" class="lnote"></p>`;
 el.innerHTML=`<div class="lcard">${bar(Math.round((i+1)/n*100))}<p class="ltag">carte ${i+1} / ${n}</p>${body}</div>
 <div class="lrow"><button class="lpill" id="pv" ${i===0?'disabled':''}>◀ Précédent</button>${i<n-1?'<button class="lpill lgo" id="nx">Suivant ▶</button>':''}</div>
 ${i===n-1?`<button class="lhero" id="tq"><span class="lhero-t">Passer au quiz</span><span class="lhero-s">pour ancrer la notion</span></button>${toCode?'<button class="lpill wide" id="tc">Voir le code de cette notion</button>':''}`:''}`;
 if(card.type==='widget'){try{WIDGETS[card.widget]($('#wg'));}catch(e){$('#wg').textContent='Schéma indisponible.';}}
 if(card.type==='check') el.querySelectorAll('.lopt').forEach(b=>b.onclick=()=>{const k=Number(b.dataset.k);el.querySelectorAll('.lopt').forEach(x=>{x.disabled=true;const xk=Number(x.dataset.k);if(xk===card.answer)x.classList.add('good');else if(xk===k)x.classList.add('bad');});$('#ck').textContent=(k===card.answer?'Exact. ':'Pas tout à fait. ')+card.explain;vibrate(k===card.answer?20:[30,40,30]);});
 $('#pv').onclick=()=>cardsView(el,u,i-1,toQuiz,toCode);
 if($('#nx')) $('#nx').onclick=()=>{cardsView(el,u,i+1,toQuiz,toCode);el.scrollIntoView({behavior:'smooth'});};
 if($('#tq')) $('#tq').onclick=toQuiz;
 if($('#tc')) $('#tc').onclick=toCode;
}
// ---- Code : décrypter et déboguer ----
function codeHome(){
 document.body.classList.add('lesson-mode');
 const unitTitle=id=>{for(const c of courses.courses)for(const u of c.units)if(u.id===id)return c.title+' · '+u.title;return id;};
 const sec=(kind,title,txt)=>`<h2 class="lh2">${title}</h2><p class="lnote">${txt}</p>${codeBank.items.filter(i=>i.kind===kind).map(i=>`<button class="lunit" data-k="${esc(i.id)}"><span class="lcat-t">${esc(i.title)}</span><small>${esc(unitTitle(i.unit))}</small><span class="ltags"><i>${esc(i.lang.toUpperCase())}</i><i>${i.code.split('\n').length} lignes</i>${state.code[i.id]?.done?'<i>✔ fait</i>':''}</span></button>`).join('')}`;
 app.innerHTML=`<div class="lhome"><h1 class="lpage">Code</h1>${sec('decode','🔍 Décrypter','Touche une ligne colorée pour savoir ce qu’elle fait, ou suis la visite guidée.')}${sec('debug','🐞 Déboguer','Trouve la ou les lignes fautives. Indices progressifs, puis la solution.')}</div>`;
 app.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>codeView(b.dataset.k,codeHome));
}
function codeView(id,back){
 const it=codeBank.items.find(x=>x.id===id); if(!it) return back();
 const lines=it.code.split('\n');
 const notesAt=n=>(it.notes||[]).filter(a=>n>=a.line&&n<a.line+(a.span||1));
 const sel=new Set(); let hint=0, k=-1;
 app.innerHTML=`<div class="lhome"><button class="lback" id="bk">← Retour</button><p class="ltag">${it.kind==='debug'?'🐞 Déboguer':'🔍 Décrypter'} · ${esc(it.lang.toUpperCase())}</p><h1 class="lpage">${esc(it.title)}</h1><p>${esc(it.intro)}</p>${it.caveat?`<p class="lnote">${esc(it.caveat)}</p>`:''}
 <div class="lrow ltools"><button class="lpill" id="wrap">↵ Retour à la ligne</button><button class="lpill" id="fminus" aria-label="Réduire le texte">A−</button><button class="lpill" id="fplus" aria-label="Agrandir le texte">A+</button></div><div class="lsrc">${lines.map((l,n)=>`<div class="lsl ${it.kind==='decode'&&notesAt(n).length?'lann':''}" data-n="${n}"><span class="lno">${n+1}</span><code>${esc(l)||' '}</code></div>`).join('')}</div>
 <div id="panel" class="lpanel"></div>
 ${it.kind==='decode'?'<div class="lrow"><button class="lpill" id="gp">◀</button><button class="lpill lgo" id="gn">Visite guidée ▶</button></div>':'<div class="lrow"><button class="lpill" id="hint">Indice</button><button class="lpill lgo" id="chk">Vérifier</button></div><button class="lpill wide" id="sol">Voir la solution</button>'}</div>`;
 $('#bk').onclick=back;
 const prefs=(()=>{try{return JSON.parse(localStorage.getItem('ea-code-prefs'))||{};}catch{return {};}})();
 const applyPrefs=()=>{const src=app.querySelector('.lsrc');src.classList.toggle('wrap',!!prefs.wrap);src.style.fontSize=(prefs.size||13)+'px';$('#wrap').classList.toggle('lgo',!!prefs.wrap);try{localStorage.setItem('ea-code-prefs',JSON.stringify(prefs));}catch{}};
 $('#wrap').onclick=()=>{prefs.wrap=!prefs.wrap;applyPrefs();};
 $('#fminus').onclick=()=>{prefs.size=Math.max(10,(prefs.size||13)-1);applyPrefs();};
 $('#fplus').onclick=()=>{prefs.size=Math.min(20,(prefs.size||13)+1);applyPrefs();};
 if(window.matchMedia('(max-width: 800px)').matches&&prefs.wrap===undefined) prefs.wrap=true;
 applyPrefs();
 const panel=$('#panel');
 const mark=ns=>app.querySelectorAll('.lsl').forEach(e=>e.classList.toggle('lcur',ns.includes(Number(e.dataset.n))));
 if(it.kind==='decode'){
  const show=a=>{panel.innerHTML=`<b>Ligne ${a.line+1}${(a.span||1)>1?'–'+(a.line+a.span):''} · ${esc(a.title)}</b><p>${esc(a.explain)}</p>`;mark(Array.from({length:a.span||1},(_,j)=>a.line+j));panel.scrollIntoView({block:'nearest',behavior:'smooth'});};
  app.querySelectorAll('.lsl').forEach(e=>e.onclick=()=>{const as=notesAt(Number(e.dataset.n));if(as.length){k=it.notes.indexOf(as[0]);show(as[0]);}else{panel.innerHTML='<p class="lnote">Pas d’explication sur cette ligne : choisis une ligne colorée.</p>';mark([]);}});
  $('#gn').onclick=()=>{k=Math.min(k+1,it.notes.length-1);show(it.notes[k]);if(k===it.notes.length-1){state.code[id]={done:true,date:new Date().toISOString()};save();}};
  $('#gp').onclick=()=>{k=Math.max(k-1,0);show(it.notes[k]);};
  panel.innerHTML=`<p class="lnote">${it.notes.length} explications. Touche une ligne colorée ou lance la visite guidée.</p>`;
 } else {
  const bugLines=new Set(it.bugs.map(b=>b.line));
  app.querySelectorAll('.lsl').forEach(e=>e.onclick=()=>{const n=Number(e.dataset.n);sel.has(n)?sel.delete(n):sel.add(n);e.classList.toggle('lpick');});
  panel.innerHTML='<p class="lnote">Touche les lignes que tu soupçonnes, puis « Vérifier ».</p>';
  $('#hint').onclick=()=>{if(hint<it.hints.length){hint++;}panel.innerHTML=`<b>Indice ${hint} / ${it.hints.length}</b>${it.hints.slice(0,hint).map(x=>`<p>${esc(x)}</p>`).join('')}`;};
  const reveal=found=>{panel.innerHTML=`<b>${found?'Bien vu !':'Solution'}</b>${it.bugs.map(b=>`<p><b>Ligne ${b.line+1}</b> — ${esc(b.explain)}</p>`).join('')}<p><b>Correction :</b> ${esc(it.solution)}</p>`;app.querySelectorAll('.lsl').forEach(e=>{if(bugLines.has(Number(e.dataset.n)))e.classList.add('lbug');});state.code[id]={done:true,found,hints:hint,date:new Date().toISOString()};save();};
  $('#chk').onclick=()=>{const hit=[...sel].filter(n=>bugLines.has(n)).length, wrong=[...sel].filter(n=>!bugLines.has(n)).length;
   if(!sel.size){panel.innerHTML='<p class="lnote">Sélectionne au moins une ligne.</p>';return;}
   if(hit===bugLines.size&&!wrong){vibrate(20);reveal(true);return;}
   panel.innerHTML=`<p>${hit} ligne(s) fautive(s) trouvée(s) sur ${bugLines.size}${wrong?`, ${wrong} ligne(s) correcte(s) marquée(s) à tort`:''}. Continue, ou demande un indice.</p>`;vibrate([30,40,30]);};
  $('#sol').onclick=()=>reveal(false);
 }
}

// ================= Glossaire =================
function findUnit(uid){for(const c of courses.courses)for(const u of c.units)if(u.id===uid)return {c,u};return null;}
function glossaryPage(focus=''){
 document.body.classList.add('lesson-mode');
 app.innerHTML=`<div class="lhome"><h1 class="lpage">Glossaire</h1><input id="gq" class="lsearch" type="search" placeholder="Chercher un terme (ex. QoS, mutex, endianness)" value="${esc(focus)}"><p class="lnote" id="gn"></p><div id="gl"></div></div>`;
 const list=()=>{const q=$('#gq').value.trim().toLowerCase();
  const rank=t=>{const n=t.term.toLowerCase();return n===q?0:n.startsWith(q)?1:n.includes(q)?2:3;};
  const hits=glossary.terms.filter(t=>!q||t.term.toLowerCase().includes(q)||t.short.toLowerCase().includes(q)||t.detail.toLowerCase().includes(q)).sort((a,b)=>q?rank(a)-rank(b):0);
  $('#gn').textContent=`${hits.length} terme(s)`;
  $('#gl').innerHTML=hits.map(t=>{const f=findUnit(t.unit);return `<details class="lrev lterm" ${q&&hits.length<=3?'open':''}><summary><b>${esc(t.term)}</b> — ${esc(t.short)}</summary><p>${esc(t.detail)}</p><p class="lwarnsoft"><b>Confusion fréquente :</b> ${esc(t.confusion)}</p>${t.related.length?`<div class="ltags">${t.related.map(r=>`<button class="lchiplink" data-g="${esc(r)}">${esc(r)}</button>`).join('')}</div>`:''}${f?`<button class="lpill wide" data-unit="${esc(t.unit)}">Leçon : ${esc(f.c.title)} · ${esc(f.u.title)}</button>`:''}</details>`;}).join('');
  $('#gl').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{$('#gq').value=b.dataset.g;list();window.scrollTo(0,0);});
  $('#gl').querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{const f=findUnit(b.dataset.unit);unitView(f.c.id,f.u.id);});
 };
 $('#gq').oninput=list; list();
}
// ================= Fiches de synthèse =================
function fichesHome(){
 document.body.classList.add('lesson-mode');
 app.innerHTML=`<div class="lhome"><h1 class="lpage">Fiches de synthèse</h1><p class="lnote">L’essentiel de chaque catégorie sur une page. Masque les réponses pour t’en servir comme exercice de mémoire.</p>${courses.courses.map(c=>`<button class="lunit" data-c="${esc(c.id)}"><span class="lcat-t">${c.icon||''} ${esc(c.title)}</span><small>${c.units.length} notions · ${c.units.reduce((n,u)=>n+(u.keypoints||[]).length,0)} points clés</small></button>`).join('')}</div>`;
 app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>ficheView(b.dataset.c));
}
function ficheView(cid,hide=false){
 const c=courses.courses.find(x=>x.id===cid); if(!c) return fichesHome();
 const terms=glossary.terms.filter(t=>c.units.some(u=>u.id===t.unit));
 app.innerHTML=`<div class="lhome lfiche ${hide?'hide':''}"><button class="lback" id="bk">← Fiches</button><h1 class="lpage">${c.icon||''} ${esc(c.title)}</h1>
 <div class="lrow"><button class="lpill ${hide?'lgo':''}" id="hide">${hide?'Afficher les réponses':'Masquer les réponses'}</button><button class="lpill" id="md">Exporter (Markdown)</button></div>
 ${c.units.map(u=>`<div class="lcard"><h2>${esc(u.title)}</h2><p class="lnote">${esc(u.summary)}</p><ul>${(u.keypoints||[]).map(k=>`<li>${esc(k)}</li>`).join('')}</ul>${u.cards.filter(k=>k.type==='check').map(k=>`<p class="lq2"><b>Q.</b> ${esc(k.prompt)}</p><p class="lans"><b>R.</b> ${esc(k.options[k.answer])}</p>`).join('')}</div>`).join('')}
 ${terms.length?`<div class="lcard"><h2>Vocabulaire</h2>${terms.map(t=>`<p><b>${esc(t.term)}</b> <span class="lans">— ${esc(t.short)}</span></p>`).join('')}</div>`:''}</div>`;
 $('#bk').onclick=fichesHome;
 $('#hide').onclick=()=>ficheView(cid,!hide);
 $('#md').onclick=()=>download(`fiche-${c.id}.md`,`# ${c.title}\n\n`+c.units.map(u=>`## ${u.title}\n\n${u.summary}\n\n${(u.keypoints||[]).map(k=>'- '+k).join('\n')}\n\n${u.cards.filter(k=>k.type==='check').map(k=>`**Q.** ${k.prompt}  \n**R.** ${k.options[k.answer]}`).join('\n\n')}`).join('\n\n')+(terms.length?'\n\n## Vocabulaire\n\n'+terms.map(t=>`- **${t.term}** — ${t.short}`).join('\n'):''),'text/markdown');
}

// ================= Cartes : contexte transmis au module cards.js =================
function cardCtx(){
 return {app,state,save,esc,cards:cardsData,vibrate,go,
  unitScore:uid=>{const f=findUnit(uid);if(!f)return 0;const q=unitQuizScore(f.u);return q.total?q.ok/q.total:0;}};
}

go('Apprendre');
