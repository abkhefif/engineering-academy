// Engineering Academy — mode cartes à collectionner : INTERFACE.
// Les RÈGLES sont dans engine.js (cardChallenge, cardRarity, cardNext, cardDue) et ne se modifient pas ici.
// Les DONNÉES sont générées par content/cards_src.py (dist/cards.json).
//
// Contrat pour le visuel (Codex) : ce fichier ne fait que du rendu. Il peut être restylé librement
// (structure HTML, classes, animations) tant que :
//   - les fonctions exportées gardent leur signature : albumPage(ctx), cardChallengeRun(ctx, ids, back) ;
//   - l'enregistrement d'un défi passe par recordChallenge(ctx, card, ok, confidence) ;
//   - la rareté affichée vient de rarityOf(ctx, card) (jamais recalculée autrement).
import {cardChallenge, cardRarity, cardNext, cardDue, RARITIES, RARITY_LABEL} from './engine.js';

// ctx = {app, state, save, esc, cards: {sets, cards}, unitScore(unitId) -> 0..1, vibrate, go}
export function logOf(ctx, card) { return (ctx.state.cardLog || []).filter(e => e.card === card.id); }
export function rarityOf(ctx, card) { return cardRarity(logOf(ctx, card), ctx.unitScore(card.unit)); }

export function recordChallenge(ctx, card, ok, confidence) {
  if (!Array.isArray(ctx.state.cardLog)) ctx.state.cardLog = [];
  const before = rarityOf(ctx, card);
  ctx.state.cardLog.push({card: card.id, date: new Date().toISOString(), ok, assisted: false, confidence});
  ctx.save();
  const after = rarityOf(ctx, card);
  return {before, after, upgraded: RARITIES.indexOf(after) > RARITIES.indexOf(before)};
}

// Original geometric symbols for the eight learning sets.
function setSymbol(symbol) {
  const paths = {
    memory: '<rect x="20" y="20" width="40" height="40" rx="8"/><rect x="30" y="30" width="20" height="20" rx="3"/><path d="M28 10v10m12-10v10m12-10v10M28 60v10m12-10v10m12-10v10M10 28h10m-10 12h10m-10 12h10M60 28h10m-10 12h10m-10 12h10"/>',
    threads: '<path d="M20 12v18q0 10 20 10t20 10v18M60 12v18q0 10-20 10T20 50v18M40 12v56"/><circle cx="20" cy="12" r="4"/><circle cx="60" cy="68" r="4"/>',
    network: '<path d="M40 16L16 58h48L40 16v42M16 58l24-18 24 18"/><circle cx="40" cy="16" r="7"/><circle cx="16" cy="58" r="7"/><circle cx="64" cy="58" r="7"/>',
    bits: '<rect x="12" y="17" width="20" height="30" rx="10"/><path d="M48 22l10-5v30m-10 0h20M12 61h12m8 0h12m8 0h16"/>',
    browser: '<rect x="10" y="15" width="60" height="50" rx="7"/><path d="M10 29h60M20 22h1m8 0h1m8 0h1M30 40l-8 8 8 8m20-16 8 8-8 8m-7-19-6 22"/>',
    radar: '<circle cx="40" cy="40" r="29"/><circle cx="40" cy="40" r="18"/><circle cx="40" cy="40" r="6"/><path d="M40 40l21-21M40 8v7M8 40h7M65 40h7M40 65v7"/><circle cx="25" cy="49" r="3"/>',
    chart: '<path d="M13 13v54h56M24 55V43h8v12m10 0V31h8v24m10 0V19h8v36M22 30l17-12 10 5 17-13"/>',
    blueprint: '<rect x="28" y="9" width="24" height="17" rx="3"/><rect x="7" y="53" width="24" height="17" rx="3"/><rect x="49" y="53" width="24" height="17" rx="3"/><path d="M40 26v14H19v13m21-13h21v13"/>'
  };
  return `<svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[symbol] || paths.blueprint}</svg>`;
}

function cardFace(ctx, card, {big = false} = {}) {
  const r = rarityOf(ctx, card), set = ctx.cards.sets.find(s => s.id === card.set), e = ctx.esc;
  const owned = r !== 'none';
  const color = /^#[\da-f]{3,8}$/i.test(set.color) ? set.color : '#6486aa';
  const top = `<div class="tcg-top"><span class="tcg-set">${e(set.title)}</span><span class="tcg-num">${String(card.number).padStart(2, '0')} / ${set.size}</span></div>`;
  return `<div class="tcg-card tcg-${r} ${big ? 'tcg-big' : ''}" style="--set:${color}" data-card="${e(card.id)}">
    <div class="tcg-turn">
      <div class="tcg-face tcg-front">${top}
        <div class="tcg-art">${setSymbol(set.symbol)}${owned ? '' : '<span class="tcg-lock">?</span>'}</div>
        <div class="tcg-name">${owned ? e(card.term) : 'À découvrir'}</div>
        <div class="tcg-rarity"><span aria-hidden="true">${{none:'◇',common:'◆',rare:'◆ ◆',epic:'✦',legendary:'✦ ✦'}[r]}</span> ${RARITY_LABEL[r]}</div>
        ${owned && cardDue(logOf(ctx, card)) ? '<span class="tcg-due">À réviser</span>' : ''}
      </div>
      ${big && owned ? `<div class="tcg-face tcg-back" aria-hidden="true">${top}<h2>${e(card.term)}</h2><dl><dt>Définition</dt><dd>${e(card.short)}</dd><dt>Précision</dt><dd>${e(card.detail)}</dd><dt>Piège à éviter</dt><dd>${e(card.confusion)}</dd></dl></div>` : ''}
    </div>
  </div>`;
}

export function albumPage(ctx, filter = 'all') {
  const {app, esc} = ctx;
  document.body.classList.add('lesson-mode');
  const all = ctx.cards.cards, owned = all.filter(c => rarityOf(ctx, c) !== 'none');
  const due = owned.filter(c => cardDue(logOf(ctx, c)));
  app.innerHTML = `<div class="lhome tcg-album"><div class="tcg-heading"><p class="tcg-eyebrow">ATLAS DES CONNAISSANCES</p><h1 class="lpage">Ta collection</h1><p class="lnote">${owned.length} cartes obtenues sur ${all.length} · ${ctx.cards.sets.length} sets à explorer</p></div>
    <button class="lhero" id="tcg-play"><span class="lhero-t">Défi cartes</span><span class="lhero-s">5 cartes · révisions et découvertes</span></button>
    <div class="tcg-controls"><label>Afficher<select id="tcg-filter"><option value="all">Tous les sets</option><option value="due">À réviser (${due.length})</option>${ctx.cards.sets.map(s => `<option value="${esc(s.id)}">${esc(s.title)}</option>`).join('')}</select></label><label>Trier<select id="tcg-sort"><option value="number">Numéro du set</option><option value="rarity">Rareté décroissante</option><option value="name">Nom de la carte</option></select></label></div>
    <div id="tcg-sets"></div><p class="lnote">Gagne tes cartes en réussissant leurs défis. Fais-les évoluer avec des réussites espacées et les quiz de leur notion.</p></div>`;
  const selection = app.querySelector('#tcg-filter'), sort = app.querySelector('#tcg-sort');
  selection.value = filter;
  const render = () => {
    filter = selection.value;
    const shown = filter === 'all' ? all : filter === 'due' ? due : all.filter(c => c.set === filter);
    app.querySelector('#tcg-sets').innerHTML = ctx.cards.sets.map(set => {
      const cards = shown.filter(c => c.set === set.id);
      if (!cards.length) return '';
      if (sort.value === 'rarity') cards.sort((a,b) => RARITIES.indexOf(rarityOf(ctx,b)) - RARITIES.indexOf(rarityOf(ctx,a)) || a.number-b.number);
      if (sort.value === 'name') cards.sort((a,b) => a.term.localeCompare(b.term,'fr'));
      const n = owned.filter(c => c.set === set.id).length, complete = n === set.size;
      return `<section class="tcg-section ${complete ? 'tcg-complete' : ''}" aria-label="${esc(set.title)}"><div class="tcg-set-heading"><h2>${esc(set.title)}</h2><span>${complete ? '✦ Set complet · ' : ''}${n}/${set.size}</span></div><progress max="${set.size}" value="${n}" aria-label="Cartes obtenues dans ${esc(set.title)}"></progress><div class="tcg-grid">${cards.map(c => `<button class="tcg-open" data-open="${esc(c.id)}" aria-label="${rarityOf(ctx,c)==='none' ? 'Carte non obtenue' : esc(c.term)} · ${RARITY_LABEL[rarityOf(ctx,c)]} · ${c.number}/${set.size}">${cardFace(ctx,c)}</button>`).join('')}</div></section>`;
    }).join('') || '<p class="lnote">Aucune carte à réviser pour le moment.</p>';
    app.querySelectorAll('[data-open]').forEach(button => button.onclick = () => cardDetail(ctx, button.dataset.open, () => albumPage(ctx, filter)));
  };
  selection.onchange = render;
  sort.onchange = render;
  render();
  app.querySelector('#tcg-play').onclick = () => {
    const fresh = all.filter(c => rarityOf(ctx, c) === 'none');
    const pick = [...due, ...fresh.filter(c => ctx.unitScore(c.unit) > 0), ...fresh].slice(0, 5).map(c => c.id);
    cardChallengeRun(ctx, pick, () => albumPage(ctx, filter));
  };
}

function cardDetail(ctx, id, back) {
  const c = ctx.cards.cards.find(x => x.id === id), r = rarityOf(ctx, c), log = logOf(ctx, c);
  ctx.app.innerHTML = `<div class="lhome tcg-detail"><button class="lback" id="bk">Collection</button>${cardFace(ctx, c, {big: true})}
    ${r !== 'none' ? '<button class="tcg-flip-button" id="flip" aria-pressed="false">Retourner la carte</button>' : ''}
    <div class="lcard"><b>Prochaine étape</b><p>${ctx.esc(cardNext(log, ctx.unitScore(c.unit)))}</p><p class="lnote">${log.length} défi(s) · ${log.filter(e => e.ok).length} réussi(s)</p></div>
    <button class="lhero" id="one"><span class="lhero-t">${r === 'none' ? 'Gagner cette carte' : 'Défier cette carte'}</span><span class="lhero-s">1 question</span></button></div>`;
  ctx.app.querySelector('#bk').onclick = back;
  if (r !== 'none') {
    const card = ctx.app.querySelector('.tcg-card'), button = ctx.app.querySelector('#flip');
    const flip = () => {
      const turned = card.classList.toggle('tcg-flipped');
      card.querySelector('.tcg-front').setAttribute('aria-hidden', String(turned));
      card.querySelector('.tcg-back').setAttribute('aria-hidden', String(!turned));
      button.setAttribute('aria-pressed', String(turned));
      button.textContent = turned ? 'Voir le recto' : 'Lire le verso';
    };
    button.onclick = flip;
    card.onclick = flip;
  }
  ctx.app.querySelector('#one').onclick = () => cardChallengeRun(ctx, [id], () => cardDetail(ctx, id, back));
}

export function cardChallengeRun(ctx, ids, back) {
  const list = ids.map(id => ctx.cards.cards.find(c => c.id === id)).filter(Boolean);
  if (!list.length) return back();
  const results = [];
  const step = i => {
    if (i >= list.length) return end();
    const card = list[i], q = cardChallenge(card, ctx.cards.cards, Date.now() % 100000 + i), e = ctx.esc;
    let choice = null, conf = null;
    ctx.app.innerHTML = `<div class="lesson"><div class="ltop"><button class="lclose" id="quit">✕</button><div class="lbar"><div style="width:${Math.round(i / list.length * 100)}%"></div></div><span class="lxp">${i + 1}/${list.length}</span></div>
      ${cardFace(ctx, card)}<h1 class="lq">${e(q.prompt)}</h1>
      <div class="lopts">${q.options.map((t, k) => `<button class="lopt" data-k="${k}"><span class="lkey">${'ABC'[k]}</span><span>${e(t)}</span></button>`).join('')}</div>
      <p class="lconf-l">Ta confiance</p><div class="lconf">${['Je ne sais pas', 'Je pense', 'Assez sûr', 'Certain'].map((c, n) => `<button class="lcf" data-c="${n}">${c}</button>`).join('')}</div>
      <div class="lfoot"><button class="lcheck" id="check" disabled>Vérifier</button></div><div class="lsheet" id="sheet"></div></div>`;
    const ready = () => { ctx.app.querySelector('#check').disabled = !(choice !== null && conf !== null); };
    ctx.app.querySelectorAll('.lopt').forEach(b => b.onclick = () => { ctx.app.querySelectorAll('.lopt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); choice = Number(b.dataset.k); ready(); });
    ctx.app.querySelectorAll('.lcf').forEach(b => b.onclick = () => { ctx.app.querySelectorAll('.lcf').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); conf = Number(b.dataset.c); ready(); });
    ctx.app.querySelector('#quit').onclick = back;
    ctx.app.querySelector('#check').onclick = () => {
      const ok = choice === q.answer, res = recordChallenge(ctx, card, ok, conf);
      results.push({card, ok, ...res});
      ctx.app.querySelectorAll('.lopt,.lcf').forEach(b => b.disabled = true);
      ctx.app.querySelectorAll('.lopt').forEach(b => { const k = Number(b.dataset.k); if (k === q.answer) b.classList.add('good'); else if (k === choice) b.classList.add('bad'); });
      ctx.vibrate(ok ? 20 : [30, 40, 30]);
      ctx.app.querySelector('#check').parentElement.remove();
      const sheet = ctx.app.querySelector('#sheet');
      sheet.className = 'lsheet open ' + (ok ? 'ok' : 'ko');
      sheet.innerHTML = `<p class="lverdict">${ok ? (res.upgraded ? `Carte ${RARITY_LABEL[res.after]} !` : 'Correct !') : 'Pas tout à fait'}</p>
        ${res.upgraded ? `<div class="tcg-reveal" data-rarity="${res.after}">${cardFace(ctx, card)}</div>` : ''}
        ${!ok ? `<p class="lanswer"><b>Réponse :</b> ${e(card.short)}</p><p class="lnote"><b>Piège :</b> ${e(card.confusion)}</p>` : ''}
        <button class="lnext" id="next">${i + 1 < list.length ? 'Continuer' : 'Bilan'}</button>`;
      ctx.app.querySelector('#next').onclick = () => step(i + 1);
    };
  };
  const end = () => {
    const up = results.filter(r => r.upgraded);
    ctx.app.innerHTML = `<div class="lesson lend"><h1>${up.length ? `${up.length} carte(s) gagnée(s) ou améliorée(s)` : 'Défi terminé'}</h1>
      <div class="tcg-grid">${results.map(r => cardFace(ctx, r.card)).join('')}</div>
      <button class="lhero" id="again"><span class="lhero-t">Voir la collection</span></button></div>`;
    ctx.app.querySelector('#again').onclick = back;
  };
  step(0);
}
