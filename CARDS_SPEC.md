# Mode cartes — spécification pour le visuel

## Répartition du travail

| Partie | Responsable | Fichiers |
|---|---|---|
| Règles (gain, rareté, révision, défi) | Claude — **ne pas modifier** | `dist/engine.js` (fonctions `card*`, `RARITIES`, `RARITY_LABEL`), tests dans `tests/engine.test.js` |
| Données des cartes | Claude — **ne pas modifier** | `content/cards_src.py` → `dist/cards.json` |
| Interface et visuel | **Codex** | `dist/cards.js` (rendu), **nouveau** `dist/cards.css`, éventuelles images dans `dist/assets/cards/` |

## Données (`dist/cards.json`)

- `sets[]` : `id`, `title`, `color` (couleur du set), `symbol` (nom d'icône : memory, threads, network, bits, browser, radar, chart, blueprint), `size`.
- `cards[]` : `id`, `term`, `short` (définition), `detail`, `confusion` (piège), `set`, `number` (numéro dans le set), `unit`, `related`.
- 103 cartes, 8 sets.

## Règles (déjà implémentées, à respecter)

- Une carte s'obtient en réussissant son **défi** sans aide (QCM : la bonne définition parmi 3 du même set).
- Rareté (`cardRarity(log, unitScore)`), qui **ne redescend jamais** :
  - Commune : 1 réussite ;
  - Rare : ≥ 2 réussites sur ≥ 2 jours, écart ≥ 3 jours ;
  - Épique : ≥ 3 réussites sur ≥ 3 jours, écart ≥ 7 jours, quiz de la notion ≥ 60 % ;
  - Légendaire : ≥ 4 réussites sur ≥ 3 jours, écart ≥ 14 jours, quiz ≥ 80 %.
- `cardDue(log)` : la carte est « à réviser » (dernier défi raté, ou réussite trop ancienne pour sa rareté).
- Journal : `state.cardLog[]` = `{card, date, ok, assisted, confidence}`. Écrire uniquement via `recordChallenge(ctx, card, ok, confidence)`.

## Contrat de `dist/cards.js` (à garder)

- Exports utilisés par `app.js` : `albumPage(ctx)` et `cardChallengeRun(ctx, ids, back)` (mêmes signatures).
- Afficher la rareté avec `rarityOf(ctx, card)`, jamais recalculée autrement.
- `ctx` fournit : `app` (élément racine), `state`, `save()`, `esc()` (échappement HTML), `cards`, `unitScore(unitId)`, `vibrate(ms)`, `go(page)`.
- Classes de rareté disponibles : `tcg-none`, `tcg-common`, `tcg-rare`, `tcg-epic`, `tcg-legendary`.
- Les styles provisoires sont en fin de `dist/style.css` (section « Cartes ») : les déplacer dans `dist/cards.css` et les remplacer.

## Contraintes techniques

- Pas de framework, pas de dépendance, pas de service externe ; HTML / CSS / JS natifs (modules ES).
- Mobile d'abord (390 px), thèmes clair (`html[data-theme=light]`) et sombre, `prefers-reduced-motion` respecté.
- Ajouter tout nouveau fichier à la liste `FILES` de `dist/sw.js` et incrémenter `CACHE`.
- Version fichier unique : `python3 build-download.py` doit continuer à fonctionner (y inliner `cards.css`).
- Ne pas casser : `npm test` (17 tests) ; aucune erreur JavaScript dans la console.
- Contenu générique, aucune marque ni personnage existant.
