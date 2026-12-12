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

function cardFace(ctx, card, {big = false} = {}) {
  const r = rarityOf(ctx, card), set = ctx.cards.sets.find(s => s.id === card.set), e = ctx.esc;
  const owned = r !== 'none';
  return `<div class="tcg-card tcg-${r} ${big ? 'tcg-big' : ''}" style="--set:${set.color}" data-card="${e(card.id)}">
    <div class="tcg-top"><span class="tcg-set">${e(set.title)}</span><span class="tcg-num">${card.number}/${set.size}</span></div>
    <div class="tcg-art" data-symbol="${e(set.symbol)}">${owned ? '' : '?'}</div>
    <div class="tcg-name">${owned ? e(card.term) : '???'}</div>
    <div class="tcg-rarity">${RARITY_LABEL[r]}</div>
    ${big && owned ? `<p class="tcg-text">${e(card.short)}</p><p class="tcg-sub">${e(card.detail)}</p><p class="tcg-trap"><b>Piège :</b> ${e(card.confusion)}</p>` : ''}
    ${owned && cardDue(logOf(ctx, card)) ? '<span class="tcg-due">à réviser</span>' : ''}
  </div>`;
}

export function albumPage(ctx, filter = 'all') {
  const {app, esc} = ctx;
  document.body.classList.add('lesson-mode');
  const all = ctx.cards.cards, owned = all.filter(c => rarityOf(ctx, c) !== 'none');
  const due = owned.filter(c => cardDue(logOf(ctx, c)));
  const count = r => all.filter(c => rarityOf(ctx, c) === r).length;
  const shown = filter === 'all' ? all : filter === 'due' ? due : all.filter(c => c.set === filter);
  app.innerHTML = `<div class="lhome tcg-album"><h1 class="lpage">Collection</h1>
    <p class="lnote">${owned.length} / ${all.length} cartes · ${RARITIES.map(r => `${RARITY_LABEL[r]} ${count(r)}`).join(' · ')}</p>
    <button class="lhero" id="tcg-play"><span class="lhero-t">Défi cartes</span><span class="lhero-s">5 cartes : à réviser d’abord, puis nouvelles</span></button>
    <div class="lchips tcg-filters"><button class="lchip" data-f="all">Toutes</button><button class="lchip" data-f="due">À réviser (${due.length})</button>${ctx.cards.sets.map(s => {const n = all.filter(c => c.set === s.id && rarityOf(ctx, c) !== 'none').length; return `<button class="lchip" data-f="${esc(s.id)}">${esc(s.title)}<small>${n}/${s.size}${n === s.size ? ' ✔' : ''}</small></button>`;}).join('')}</div>
    <div class="tcg-grid">${shown.map(c => cardFace(ctx, c)).join('')}</div>
    <p class="lnote">On gagne une carte en réussissant son défi sans aide. Elle devient Rare, Épique puis Légendaire avec des réussites espacées de plusieurs jours et la réussite du quiz de sa notion. Une carte ne perd jamais sa rareté.</p></div>`;
  app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => albumPage(ctx, b.dataset.f));
  app.querySelectorAll('.tcg-grid [data-card]').forEach(el => el.onclick = () => cardDetail(ctx, el.dataset.card, () => albumPage(ctx, filter)));
  app.querySelector('#tcg-play').onclick = () => {
    const fresh = all.filter(c => rarityOf(ctx, c) === 'none');
    const pick = [...due, ...fresh.filter(c => ctx.unitScore(c.unit) > 0), ...fresh].slice(0, 5).map(c => c.id);
    cardChallengeRun(ctx, pick, () => albumPage(ctx, filter));
  };
}

function cardDetail(ctx, id, back) {
  const c = ctx.cards.cards.find(x => x.id === id), r = rarityOf(ctx, c), log = logOf(ctx, c);
  ctx.app.innerHTML = `<div class="lhome"><button class="lback" id="bk">← Collection</button>${cardFace(ctx, c, {big: true})}
    <div class="lcard"><b>Prochaine étape</b><p>${ctx.esc(cardNext(log, ctx.unitScore(c.unit)))}</p><p class="lnote">${log.length} défi(s) · ${log.filter(e => e.ok).length} réussi(s)</p></div>
    <button class="lhero" id="one"><span class="lhero-t">${r === 'none' ? 'Gagner cette carte' : 'Défier cette carte'}</span><span class="lhero-s">1 question</span></button></div>`;
  ctx.app.querySelector('#bk').onclick = back;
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
