// Engineering Academy — schémas interactifs des leçons.
// Chaque widget reçoit un élément HTML et y dessine une petite simulation manipulable.
// Ce sont des MODÈLES PÉDAGOGIQUES simplifiés : ils illustrent un mécanisme, ils ne reproduisent pas
// le comportement exact d'un compilateur, d'un OS ou d'une implémentation DDS.

const h = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- 1. Pile et tas : exécution pas à pas ----------
const STACK_SCENARIOS = {
  normal: {
    label: 'Programme correct',
    code: ['void f(int n) {', '  int y = n * 2;', '}', 'int main() {', '  int a = 5;', '  int* p = new int(7);', '  f(a);', '  delete p;', '}'],
    steps: [
      {line: 3, note: 'Entrée dans main : un cadre (frame) est empilé pour ses variables locales.', stack: [{f: 'main', vars: []}], heap: []},
      {line: 4, note: 'a est une variable locale : elle vit DANS le cadre de main, sur la pile.', stack: [{f: 'main', vars: ['a = 5']}], heap: []},
      {line: 5, note: 'new réserve un bloc sur le TAS. p (sur la pile) contient seulement son adresse.', stack: [{f: 'main', vars: ['a = 5', 'p → bloc #1']}], heap: [{id: 1, v: '7'}]},
      {line: 6, note: 'Appel de f : un nouveau cadre est empilé au-dessus. n est une COPIE de a.', stack: [{f: 'main', vars: ['a = 5', 'p → bloc #1']}, {f: 'f', vars: ['n = 5', 'y = 10']}], heap: [{id: 1, v: '7'}]},
      {line: 6, note: 'Retour de f : son cadre est dépilé, n et y disparaissent automatiquement.', stack: [{f: 'main', vars: ['a = 5', 'p → bloc #1']}], heap: [{id: 1, v: '7'}]},
      {line: 7, note: 'delete libère le bloc du tas. p contient encore l’ancienne adresse (pointeur pendant) : ne plus l’utiliser.', stack: [{f: 'main', vars: ['a = 5', 'p → (libéré)']}], heap: []},
      {line: 8, note: 'Fin de main : le cadre est dépilé. Rien ne reste sur le tas : aucune fuite.', stack: [], heap: []},
    ]},
  leak: {
    label: 'Oubli du delete (fuite)',
    code: ['void charger() {', '  int* t = new int[1000];', '  // pas de delete[]', '}', 'int main() {', '  charger();', '  charger();', '}'],
    steps: [
      {line: 5, note: 'main appelle charger.', stack: [{f: 'main', vars: []}, {f: 'charger', vars: []}], heap: []},
      {line: 1, note: 'new[] réserve 1000 entiers sur le tas ; t (pile) pointe dessus.', stack: [{f: 'main', vars: []}, {f: 'charger', vars: ['t → bloc #1']}], heap: [{id: 1, v: 'int[1000]'}]},
      {line: 3, note: 'Retour : t est détruit (pile)… mais pas le bloc qu’il désignait. Plus personne ne connaît son adresse : FUITE.', stack: [{f: 'main', vars: []}], heap: [{id: 1, v: 'int[1000]', lost: true}]},
      {line: 6, note: 'Deuxième appel : une deuxième fuite. Dans un serveur qui tourne des jours, la mémoire grossit sans fin.', stack: [{f: 'main', vars: []}], heap: [{id: 1, v: 'int[1000]', lost: true}, {id: 2, v: 'int[1000]', lost: true}]},
      {line: 7, note: 'Remède : un propriétaire RAII (std::vector<int>, std::unique_ptr<int[]>) libère tout seul en fin de portée.', stack: [], heap: [{id: 1, v: 'int[1000]', lost: true}, {id: 2, v: 'int[1000]', lost: true}]},
    ]},
  dangling: {
    label: 'Renvoyer l’adresse d’une locale',
    code: ['int* mauvais() {', '  int x = 42;', '  return &x;', '}', 'int main() {', '  int* p = mauvais();', '  int v = *p;  // ???', '}'],
    steps: [
      {line: 5, note: 'main appelle mauvais.', stack: [{f: 'main', vars: []}, {f: 'mauvais', vars: []}], heap: []},
      {line: 1, note: 'x vit dans le cadre de mauvais, sur la pile.', stack: [{f: 'main', vars: []}, {f: 'mauvais', vars: ['x = 42']}], heap: []},
      {line: 5, note: 'Le cadre de mauvais est dépilé au retour : x n’existe plus. p garde son adresse : pointeur PENDANT.', stack: [{f: 'main', vars: ['p → (cadre détruit)']}], heap: []},
      {line: 6, note: 'Lire *p est un comportement indéfini : valeur aléatoire, plantage, ou « ça marche » par hasard. ASan le détecte (stack-use-after-return).', stack: [{f: 'main', vars: ['p → (cadre détruit)', 'v = ???']}], heap: []},
    ]},
};
function stackHeap(el) {
  let sc = 'normal', i = 0;
  el.innerHTML = `<div class="w-row"><label>Scénario <select class="w-sel">${Object.entries(STACK_SCENARIOS).map(([k, s]) => `<option value="${k}">${h(s.label)}</option>`).join('')}</select></label></div>
  <div class="w-sh"><pre class="w-code"></pre><div class="w-cols"><div><b>Pile (stack)</b><div class="w-stack"></div></div><div><b>Tas (heap)</b><div class="w-heap"></div></div></div></div>
  <p class="w-note"></p><div class="w-row"><button class="w-prev">◀ Précédent</button><span class="w-count"></span><button class="w-next">Suivant ▶</button></div>`;
  const render = () => {
    const S = STACK_SCENARIOS[sc], st = S.steps[i];
    el.querySelector('.w-code').innerHTML = S.code.map((l, n) => `<span class="${n === st.line ? 'w-hl' : ''}">${h(l)}</span>`).join('\n');
    el.querySelector('.w-stack').innerHTML = st.stack.length ? [...st.stack].reverse().map(fr => `<div class="w-frame"><small>${h(fr.f)}()</small>${fr.vars.map(v => `<div>${h(v)}</div>`).join('') || '<div class="w-mut">(vide)</div>'}</div>`).join('') : '<div class="w-mut">pile vide</div>';
    el.querySelector('.w-heap').innerHTML = st.heap.length ? st.heap.map(b => `<div class="w-block ${b.lost ? 'w-lost' : ''}">#${b.id} · ${h(b.v)}${b.lost ? ' · perdu' : ''}</div>`).join('') : '<div class="w-mut">aucun bloc</div>';
    el.querySelector('.w-note').textContent = st.note;
    el.querySelector('.w-count').textContent = `${i + 1} / ${S.steps.length}`;
    el.querySelector('.w-prev').disabled = i === 0; el.querySelector('.w-next').disabled = i === S.steps.length - 1;
  };
  el.querySelector('.w-sel').onchange = e => { sc = e.target.value; i = 0; render(); };
  el.querySelector('.w-prev').onclick = () => { i--; render(); };
  el.querySelector('.w-next').onclick = () => { i++; render(); };
  render();
}

// ---------- 2. Compteur de références (shared_ptr / weak_ptr) ----------
function refCount(el) {
  let owners = new Set(), weak = false, alive = false, log = [], cycle = false;
  el.innerHTML = `<div class="w-row w-wrap"><button data-a="make">auto a = make_shared&lt;Obj&gt;()</button><button data-a="copy">auto b = a (copie)</button><button data-a="resetA">a.reset()</button><button data-a="resetB">b.reset()</button><button data-a="weak">weak_ptr w = a</button><button data-a="lock">w.lock()</button><button data-a="cycle">Scénario : cycle A ↔ B</button><button data-a="clear">Recommencer</button></div>
  <div class="w-rc"><div class="w-obj"></div><div class="w-cnt"></div></div><ol class="w-log"></ol>`;
  const out = () => {
    el.querySelector('.w-obj').className = 'w-obj ' + (alive ? 'w-alive' : 'w-dead');
    el.querySelector('.w-obj').textContent = cycle ? 'A et B : vivants à jamais (fuite)' : alive ? 'Obj vivant' : 'aucun objet';
    el.querySelector('.w-cnt').innerHTML = cycle ? 'use_count(A) = 1 · use_count(B) = 1<br>personne ne les atteint plus' : `use_count = <b>${owners.size}</b>${weak ? ` · weak : ${alive ? 'valide' : 'expiré'}` : ''}<br>propriétaires : ${[...owners].join(', ') || '—'}`;
    el.querySelector('.w-log').innerHTML = log.slice(-6).map(l => `<li>${l}</li>`).join('');
  };
  const drop = n => { owners.delete(n); if (alive && owners.size === 0) { alive = false; log.push('Compteur à 0 → <b>destructeur appelé</b>, mémoire libérée.'); } };
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const a = b.dataset.a;
    if (a === 'clear') { owners = new Set(); weak = alive = cycle = false; log = []; }
    else if (cycle) log.push('Recommence d’abord pour sortir du scénario de cycle.');
    else if (a === 'make') { if (alive) log.push('Un objet existe déjà : copie-le ou recommence.'); else { alive = true; owners = new Set(['a']); log.push('Objet créé sur le tas, compteur = 1.'); } }
    else if (a === 'copy') { if (!owners.has('a')) log.push('a est vide : rien à copier.'); else { owners.add('b'); log.push('Copie : même objet, compteur + 1.'); } }
    else if (a === 'resetA') { if (owners.has('a')) { log.push('a ne possède plus l’objet : compteur − 1.'); drop('a'); } else log.push('a est déjà vide.'); }
    else if (a === 'resetB') { if (owners.has('b')) { log.push('b ne possède plus l’objet : compteur − 1.'); drop('b'); } else log.push('b est vide.'); }
    else if (a === 'weak') { if (!alive) log.push('Aucun objet à observer.'); else { weak = true; log.push('weak_ptr : observe SANS compter. Le compteur ne bouge pas.'); } }
    else if (a === 'lock') { if (!weak) log.push('Crée d’abord un weak_ptr.'); else log.push(alive ? 'lock() rend un shared_ptr valide (temporaire).' : 'lock() rend un shared_ptr VIDE : l’objet est déjà détruit. Aucun plantage, on teste et on abandonne.'); }
    else if (a === 'cycle') { owners = new Set(); weak = false; alive = true; cycle = true; log.push('A possède B et B possède A par shared_ptr. Les variables locales disparaissent : chaque compteur retombe à 1, jamais à 0. Remède : une des deux relations en weak_ptr.'); }
    out();
  });
  out();
}

// ---------- 3. Entrelacement de deux threads ----------
function threadRace(el) {
  const PROG = ['lire x', 'calculer x + 1', 'écrire x'];
  let st;
  const reset = () => { st = {x: 0, pc: [0, 0], reg: [null, null], holder: null, mode: el.querySelector('.w-mode').value, log: []}; draw(); };
  el.innerHTML = `<div class="w-row"><label>Protection <select class="w-mode"><option value="none">aucune (data race)</option><option value="mutex">std::mutex autour des 3 étapes</option><option value="atomic">x.fetch_add(1) (atomique)</option></select></label><button class="w-reset">Recommencer</button></div>
  <p class="w-mut">Les deux threads exécutent ++x une fois. Choisis qui avance à chaque pas. Peux-tu obtenir x = 1 ?</p>
  <div class="w-threads"></div><div class="w-x"></div><ol class="w-log"></ol>`;
  const steps = () => st.mode === 'atomic' ? ['fetch_add(1) (indivisible)'] : st.mode === 'mutex' ? ['lock()', ...PROG, 'unlock()'] : PROG;
  function draw() {
    const S = steps();
    el.querySelector('.w-threads').innerHTML = [0, 1].map(t => `<div class="w-th"><b>Thread ${t + 1}</b>${S.map((s, k) => `<div class="${k < st.pc[t] ? 'w-done' : k === st.pc[t] ? 'w-cur' : ''}">${h(s)}</div>`).join('')}<div class="w-mut">registre : ${st.reg[t] ?? '—'}</div><button data-t="${t}" ${st.pc[t] >= S.length ? 'disabled' : ''}>Avancer Thread ${t + 1}</button></div>`).join('');
    const done = st.pc[0] >= S.length && st.pc[1] >= S.length;
    el.querySelector('.w-x').innerHTML = `x = <b>${st.x}</b>${done ? (st.x === 2 ? ' — correct.' : ' — <span class="w-bad">un incrément perdu !</span>') : ''}`;
    el.querySelector('.w-log').innerHTML = st.log.slice(-5).map(l => `<li>${l}</li>`).join('');
    el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => stepT(Number(b.dataset.t)));
  }
  function stepT(t) {
    const S = steps(), s = S[st.pc[t]];
    if (s === 'lock()') { if (st.holder !== null && st.holder !== t) { st.log.push(`Thread ${t + 1} bloqué : le mutex est tenu par le thread ${st.holder + 1}.`); return draw(); } st.holder = t; }
    if (s === 'unlock()') st.holder = null;
    if (s === 'lire x') st.reg[t] = st.x;
    if (s === 'calculer x + 1') st.reg[t] += 1;
    if (s === 'écrire x') st.x = st.reg[t];
    if (s.startsWith('fetch_add')) { st.x += 1; st.reg[t] = st.x; }
    st.log.push(`Thread ${t + 1} : ${s}${s === 'lire x' ? ` (lit ${st.x})` : s === 'écrire x' ? ` (écrit ${st.x})` : ''}`);
    st.pc[t]++; draw();
  }
  el.querySelector('.w-mode').onchange = reset; el.querySelector('.w-reset').onclick = reset; reset();
  el.insertAdjacentHTML('beforeend', '<p class="w-mut">Modèle simplifié : en vrai C++, une data race est un comportement INDÉFINI (pas seulement « 1 ou 2 »).</p>');
}

// ---------- 4. QoS DDS : association et lecteur arrivé en retard ----------
function qosLab(el) {
  const sel = (cls, opts) => `<select class="${cls}">${opts.map(o => `<option>${o}</option>`).join('')}</select>`;
  el.innerHTML = `<div class="w-qos"><div><b>DataWriter (offert)</b>
   <label>Fiabilité ${sel('wr', ['RELIABLE', 'BEST_EFFORT'])}</label><label>Durabilité ${sel('wd', ['TRANSIENT_LOCAL', 'VOLATILE'])}</label><label>Historique KEEP_LAST ${sel('wh', ['1', '3', '10'])}</label></div>
   <div><b>DataReader (demandé)</b><label>Fiabilité ${sel('rr', ['RELIABLE', 'BEST_EFFORT'])}</label><label>Durabilité ${sel('rd', ['VOLATILE', 'TRANSIENT_LOCAL'])}</label><label>Arrive après l’échantillon n° ${sel('join', ['4', '1', '6'])}</label></div></div>
   <div class="w-match"></div><div class="w-timeline"></div><p class="w-note"></p>`;
  const rank = {BEST_EFFORT: 0, RELIABLE: 1, VOLATILE: 0, TRANSIENT_LOCAL: 1};
  const draw = () => {
    const v = c => el.querySelector('.' + c).value;
    const okR = rank[v('rr')] <= rank[v('wr')], okD = rank[v('rd')] <= rank[v('wd')];
    const matched = okR && okD, join = Number(v('join')), depth = Number(v('wh'));
    el.querySelector('.w-match').innerHTML = matched ? '<span class="w-good">✔ Associés</span> : chaque demande ≤ offre.' : `<span class="w-bad">✘ Pas d’association</span> : ${!okR ? 'le lecteur demande RELIABLE, le writer n’offre que BEST_EFFORT. ' : ''}${!okD ? 'le lecteur demande TRANSIENT_LOCAL, le writer n’offre que VOLATILE.' : ''} Aucune donnée, souvent sans message d’erreur.`;
    const replay = matched && v('rd') === 'TRANSIENT_LOCAL' && v('wd') === 'TRANSIENT_LOCAL';
    const cells = [1, 2, 3, 4, 5, 6, 7, 8].map(n => {
      let cls = 'w-miss', why = 'publié avant l’arrivée';
      if (!matched) { cls = 'w-miss'; why = 'pas d’association'; }
      else if (n > join) { cls = 'w-got'; why = 'publié après l’arrivée'; }
      else if (replay && n > join - depth) { cls = 'w-replay'; why = 'rejoué (gardé dans l’historique)'; }
      return `<div class="${cls}" title="${why}">${n}${n === join ? '<small>arrivée</small>' : ''}</div>`;
    }).join('');
    el.querySelector('.w-timeline').innerHTML = `<div class="w-cells">${cells}</div><div class="w-legend"><span class="w-got">reçu</span><span class="w-replay">rejoué au démarrage</span><span class="w-miss">jamais reçu</span></div>`;
    el.querySelector('.w-note').textContent = !matched ? 'Règle « demandé ≤ offert » : c’est la panne DDS la plus fréquente. Premier réflexe : regarder le compteur matched.' : replay ? `TRANSIENT_LOCAL des deux côtés : le writer rejoue ses ${depth} dernier(s) échantillon(s) conservé(s) (KEEP_LAST ${depth}), puis la suite.` : 'Durabilité VOLATILE (côté lecteur ou writer) : seuls les échantillons publiés après l’arrivée sont reçus.';
  };
  el.querySelectorAll('select').forEach(s => s.onchange = draw); draw();
  el.insertAdjacentHTML('beforeend', '<p class="w-mut">Modèle simplifié : une seule instance, réseau sans perte, writer toujours vivant.</p>');
}

// ---------- 5. Boucle d’événements JavaScript ----------
const LOOP_PROGRAMS = {
  basic: {label: 'console, setTimeout, Promise', code: "console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nconsole.log('D');",
    steps: [
      {stack: ['script'], micro: [], tasks: [], out: [], note: 'Le script entier est une tâche qui s’exécute sur la pile d’appels.'},
      {stack: ['script', "console.log('A')"], micro: [], tasks: [], out: ['A'], note: 'Code synchrone : A s’affiche immédiatement.'},
      {stack: ['script'], micro: [], tasks: ['timer → log B'], out: ['A'], note: 'setTimeout(…, 0) programme une TÂCHE pour plus tard, même avec 0 ms.'},
      {stack: ['script'], micro: ['then → log C'], tasks: ['timer → log B'], out: ['A'], note: 'La Promise est déjà résolue : son then devient une MICROTÂCHE.'},
      {stack: ['script', "console.log('D')"], micro: ['then → log C'], tasks: ['timer → log B'], out: ['A', 'D'], note: 'Toujours synchrone : D.'},
      {stack: ['then → log C'], micro: [], tasks: ['timer → log B'], out: ['A', 'D', 'C'], note: 'Pile vide → on vide TOUTES les microtâches avant la tâche suivante : C.'},
      {stack: ['timer → log B'], micro: [], tasks: [], out: ['A', 'D', 'C', 'B'], note: 'Enfin la tâche du timer : B. Ordre final A, D, C, B.'},
    ]},
  await: {label: 'async / await', code: "async function f() {\n  console.log('1');\n  await null;\n  console.log('3');\n}\nf();\nconsole.log('2');",
    steps: [
      {stack: ['script', 'f()'], micro: [], tasks: [], out: ['1'], note: 'Appeler une fonction async exécute son début de façon SYNCHRONE : 1.'},
      {stack: ['script'], micro: ['suite de f'], tasks: [], out: ['1'], note: 'await suspend f et rend la main ; la suite de f devient une microtâche.'},
      {stack: ['script'], micro: ['suite de f'], tasks: [], out: ['1', '2'], note: 'Le script continue : 2.'},
      {stack: ['suite de f'], micro: [], tasks: [], out: ['1', '2', '3'], note: 'Pile vide → microtâche : 3. Ordre 1, 2, 3.'},
    ]},
};
function eventLoop(el) {
  let p = 'basic', i = -1;
  el.innerHTML = `<div class="w-row"><label>Programme <select class="w-sel">${Object.entries(LOOP_PROGRAMS).map(([k, v]) => `<option value="${k}">${h(v.label)}</option>`).join('')}</select></label></div><pre class="w-code"></pre>
  <p class="w-mut">Prédis l’ordre d’affichage avant d’avancer.</p><div class="w-loop"><div><b>Pile d’appels</b><div class="w-q w-st"></div></div><div><b>Microtâches</b><div class="w-q w-mi"></div></div><div><b>Tâches</b><div class="w-q w-ta"></div></div><div><b>Console</b><div class="w-q w-out"></div></div></div>
  <p class="w-note"></p><div class="w-row"><button class="w-prev">◀</button><span class="w-count"></span><button class="w-next">Avancer ▶</button></div>`;
  const draw = () => {
    const P = LOOP_PROGRAMS[p], s = i < 0 ? {stack: [], micro: [], tasks: [], out: [], note: 'Clique sur Avancer.'} : P.steps[i];
    el.querySelector('.w-code').textContent = P.code;
    const fill = (c, a) => el.querySelector(c).innerHTML = a.map(x => `<div>${h(x)}</div>`).join('') || '<div class="w-mut">—</div>';
    fill('.w-st', [...s.stack].reverse()); fill('.w-mi', s.micro); fill('.w-ta', s.tasks); fill('.w-out', s.out);
    el.querySelector('.w-note').textContent = s.note;
    el.querySelector('.w-count').textContent = `${i + 1} / ${P.steps.length}`;
    el.querySelector('.w-prev').disabled = i < 0; el.querySelector('.w-next').disabled = i >= P.steps.length - 1;
  };
  el.querySelector('.w-sel').onchange = e => { p = e.target.value; i = -1; draw(); };
  el.querySelector('.w-prev').onclick = () => { i--; draw(); }; el.querySelector('.w-next').onclick = () => { i++; draw(); };
  draw();
}

// ---------- 6. Octets, endianness et débordement ----------
function bytesLab(el) {
  el.innerHTML = `<div class="w-row w-wrap"><label>Valeur <input class="w-val" type="number" value="4660" min="0"></label><label>Type <select class="w-type"><option value="2">uint16_t</option><option value="4">uint32_t</option><option value="1">uint8_t</option></select></label><label class="w-inl"><input type="checkbox" class="w-le"> afficher en little-endian</label></div>
  <div class="w-bytes"></div><p class="w-note"></p>
  <div class="w-row"><button class="w-plus">+1</button><button class="w-max">Mettre au maximum</button></div>`;
  const draw = () => {
    const n = Number(el.querySelector('.w-type').value), max = 2 ** (8 * n) - 1;
    let v = Math.floor(Number(el.querySelector('.w-val').value)) || 0;
    let wrap = '';
    if (v > max) { wrap = `${v} dépasse ${max} : en non signé, le calcul reboucle modulo ${max + 1} (comportement DÉFINI en C++). Résultat ${v % (max + 1)}. En signé, un débordement serait un comportement INDÉFINI.`; v = v % (max + 1); }
    if (v < 0) { v = 0; }
    const be = []; for (let k = n - 1; k >= 0; k--) be.push(Math.floor(v / 2 ** (8 * k)) % 256);
    const le = el.querySelector('.w-le').checked, order = le ? [...be].reverse() : be;
    el.querySelector('.w-bytes').innerHTML = order.map((b, k) => `<div class="w-byte"><small>octet ${k}</small><b>0x${b.toString(16).padStart(2, '0').toUpperCase()}</b><span>${b.toString(2).padStart(8, '0')}</span><small>${b}</small></div>`).join('');
    el.querySelector('.w-note').textContent = wrap || `${v} = 0x${v.toString(16).toUpperCase().padStart(2 * n, '0')}. En ${le ? 'little-endian (x86, ARM courant) l’octet de POIDS FAIBLE' : 'big-endian (« ordre réseau ») l’octet de POIDS FORT'} vient en premier en mémoire / sur le réseau.`;
  };
  el.querySelectorAll('input,select').forEach(x => x.oninput = draw);
  el.querySelector('.w-plus').onclick = () => { el.querySelector('.w-val').value = Number(el.querySelector('.w-val').value) + 1; draw(); };
  el.querySelector('.w-max').onclick = () => { el.querySelector('.w-val').value = 2 ** (8 * Number(el.querySelector('.w-type').value)) - 1; draw(); };
  draw();
}

// ---------- 7. TCP contre UDP ----------
function tcpUdp(el) {
  el.innerHTML = `<div class="w-row w-wrap"><label>Perte réseau <input class="w-loss" type="range" min="0" max="60" value="30"> <span class="w-lv"></span></label><button class="w-send">Envoyer les messages 1 à 8</button></div>
  <div class="w-proto"><div><b>TCP</b><div class="w-rx w-tcp"></div></div><div><b>UDP</b><div class="w-rx w-udp"></div></div></div><p class="w-note"></p>`;
  const rnd = () => Math.random();
  const send = () => {
    const loss = Number(el.querySelector('.w-loss').value) / 100;
    let tcp = '', retrans = 0;
    for (let n = 1; n <= 8; n++) { let tries = 0; while (rnd() < loss && tries < 5) tries++; retrans += tries; tcp += `<span class="w-pk ${tries ? 'w-late' : ''}" title="${tries ? tries + ' retransmission(s)' : 'direct'}">${n}</span>`; }
    const udpArr = []; for (let n = 1; n <= 8; n++) if (rnd() >= loss) udpArr.push(n);
    for (let k = 0; k < udpArr.length - 1; k++) if (rnd() < loss / 2) [udpArr[k], udpArr[k + 1]] = [udpArr[k + 1], udpArr[k]];
    el.querySelector('.w-tcp').innerHTML = tcp;
    el.querySelector('.w-udp').innerHTML = udpArr.map(n => `<span class="w-pk">${n}</span>`).join('') || '<span class="w-mut">rien reçu</span>';
    el.querySelector('.w-note').textContent = `TCP : les 8 arrivent, dans l’ordre, au prix de ${retrans} retransmission(s) (en orange : retardés). UDP : ${udpArr.length}/8 reçus, ordre non garanti, aucune retransmission. Et TCP est un FLUX d’octets : c’est à l’application de délimiter ses messages.`;
  };
  el.querySelector('.w-loss').oninput = e => el.querySelector('.w-lv').textContent = e.target.value + ' %';
  el.querySelector('.w-lv').textContent = '30 %';
  el.querySelector('.w-send').onclick = send; send();
  el.insertAdjacentHTML('beforeend', '<p class="w-mut">Simulation aléatoire simplifiée, pas une mesure réelle.</p>');
}

// ---------- 8. Croissance des complexités ----------
function growth(el) {
  el.innerHTML = `<label>n = <b class="w-n">1000</b><input class="w-r" type="range" min="1" max="6" step="1" value="3"></label><div class="w-bars"></div><p class="w-mut">Nombre d’opérations (échelle logarithmique), constantes ignorées.</p>`;
  const F = [['O(1)', () => 1], ['O(log n)', n => Math.log2(n)], ['O(n)', n => n], ['O(n log n)', n => n * Math.log2(n)], ['O(n²)', n => n * n]];
  const draw = () => {
    const n = 10 ** Number(el.querySelector('.w-r').value); el.querySelector('.w-n').textContent = n.toLocaleString('fr-FR');
    const mx = Math.log10(1 + 1e12);
    el.querySelector('.w-bars').innerHTML = F.map(([name, f]) => { const v = f(n); return `<div class="w-bar"><span>${name}</span><div><i style="width:${Math.max(2, Math.log10(1 + v) / mx * 100)}%"></i></div><small>${Math.round(v).toLocaleString('fr-FR')}</small></div>`; }).join('');
  };
  el.querySelector('.w-r').oninput = draw; draw();
}


// ---------- 9. Architecture d’une passerelle DDS → Web ----------
const ARCH = {
  good: {label: 'Architecture découplée', nodes: [
    {id: 'reader', name: 'Reader DDS', th: 'thread DDS', role: 'Reçoit les échantillons (callback). Ne fait que convertir le minimum et déposer dans la file : il ne doit jamais bloquer.', dep: 'simbridge::dds (façade DDS)'},
    {id: 'conv', name: 'Adaptateur', th: 'thread DDS', role: 'Traduit l’échantillon DDS en objet du modèle (Adapter). Le reste du code ne voit pas les types générés.', dep: 'types IDL → modèle'},
    {id: 'state', name: 'Registre d’état', th: 'thread diffusion', role: 'Garde le dernier état par entité (unordered_map). Sert l’état initial aux clients qui se connectent.', dep: 'modèle'},
    {id: 'fanout', name: 'Diffuseur', th: 'thread diffusion', role: 'Pour chaque mise à jour, la sérialise une fois en JSON, puis la dépose dans la file de CHAQUE client abonné.', dep: 'registre, sessions'},
    {id: 'session', name: 'Session client (×N)', th: 'E/S réseau', role: 'Une file BORNÉE par client. Si elle est pleine : coalescence par entité pour les états (Strategy). Un client lent ne ralentit que lui-même.', dep: 'WebSocket (Boost.Beast)'},
    {id: 'cmd', name: 'Validateur de commandes', th: 'E/S réseau', role: 'Vérifie forme, valeurs et droits d’une commande reçue du navigateur avant toute publication. Rejette et répond sinon.', dep: 'modèle'},
    {id: 'writer', name: 'Writer DDS', th: 'E/S réseau', role: 'Publie la commande validée dans DDS (RELIABLE, VOLATILE).', dep: 'simbridge::dds'}],
    note: 'Chaque frontière de thread passe par une file. Le cœur (registre, diffuseur, validateur) ne dépend ni de DDS ni de WebSocket : il se teste avec des fakes.'},
  naive: {label: 'Version naïve', nodes: [
    {id: 'reader', name: 'Callback DDS', th: 'thread DDS', role: 'Convertit en JSON PUIS envoie directement à chaque client, de façon bloquante, dans le callback.', dep: 'DDS + WebSocket mélangés', bad: true},
    {id: 'session', name: 'Clients WebSocket', th: 'thread DDS !', role: 'Un client lent (réseau mobile) bloque l’envoi… donc le thread DDS… donc TOUS les clients et tous les topics.', dep: '—', bad: true},
    {id: 'cmd', name: 'Commande reçue', th: 'E/S réseau', role: 'Publiée telle quelle dans DDS, sans validation : un message mal formé ou malveillant atteint le simulateur.', dep: 'aucune validation', bad: true}],
    note: 'Fort couplage : impossible à tester sans DDS ni navigateur, vitesses couplées, aucune défense contre les entrées invalides.'},
};
function gatewayArch(el) {
  let v = 'good';
  el.innerHTML = `<div class="w-row"><button data-v="good">Architecture découplée</button><button data-v="naive">Version naïve</button></div><div class="w-arch"></div><div class="w-panel w-note"></div><p class="w-mut"></p>`;
  const draw = sel => {
    const A = ARCH[v];
    el.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('w-on', b.dataset.v === v));
    el.querySelector('.w-arch').innerHTML = A.nodes.map((n, i) => `${i ? '<span class="w-arrow">↓</span>' : ''}<button class="w-node ${n.bad ? 'w-badnode' : ''} ${sel === n.id ? 'w-on' : ''}" data-n="${n.id}"><b>${h(n.name)}</b><small>${h(n.th)}</small></button>`).join('');
    const n = A.nodes.find(x => x.id === sel);
    el.querySelector('.w-panel').innerHTML = n ? `<b>${h(n.name)}</b> — ${h(n.role)}<br><span class="w-mut">Thread : ${h(n.th)} · dépend de : ${h(n.dep)}</span>` : 'Touche un composant.';
    el.querySelector('p.w-mut').textContent = A.note;
    el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => draw(b.dataset.n));
  };
  el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { v = b.dataset.v; draw(); });
  draw();
}

export const WIDGETS = {stackHeap, refCount, threadRace, qosLab, eventLoop, bytesLab, tcpUdp, growth, gatewayArch};
