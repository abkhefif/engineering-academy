# Engineering Academy — première version locale

Depuis WSL, lancer `bash /mnt/c/Users/abdal/lessonsjava/engineering-academy/start.sh`, puis ouvrir http://localhost:8765 dans le navigateur Windows. Garder le terminal ouvert. Ctrl+C arrête le serveur. Python 3 suffit. Aucun téléchargement ni compte requis.

## Disponible

22 exercices dans dix modules, QCM mélangés, réponses libres, lecture et correction de code, auto-évaluation guidée sur 10, historique, révisions espacées, laboratoires binaire et complexité, exports Markdown et JSON, import de contenus et restauration fusionnée.

Les réponses sont sauvegardées avant affichage de la correction. Les exercices de code sont corrigés par comparaison et auto-évaluation. Le code saisi reste du texte. Les laboratoires sont exploratoires et ne donnent aucun point.

## Progression

Le stockage local utilise la clé stable `engineering-academy-v1`. Conserver le même navigateur et la même adresse avec le port 8765. Exporter régulièrement JSON pour sauvegarder ou transférer. Le Markdown sert au dialogue avec les tuteurs.

Une réussite autonome à au moins 8/10 augmente l’intervalle de révision selon 1, 3, 7, 14 et 30 jours. Une erreur ou une aide ramène l’intervalle à un jour. Les révisions échues sont proposées avant les nouvelles compétences, puis les exercices les moins tentés. Les scores libres sont déclaratifs. Les QCM indiquent au plus une compréhension correcte. Aucun score n’attribue automatiquement une maîtrise vérifiée. Les statuts découverte et maîtrise validée par un tuteur seront ajoutés à un prochain workflow de validation humaine.

## Ajouter du contenu

`dist/exercises.json` contient un exemple complet. Importer un fichier de même structure depuis l’écran Importer. Racine `schemaVersion: 1` et tableau `exercises`. Chaque exercice exige les champs suivants.

- `id` stable et unique, `version` entier positif croissant
- `module`, `skill`, `title`, `prompt`, `reference`, `hypothesis`, chaînes non vides
- `type` parmi `mcq`, `free`, `code`, `architecture`
- `level` entier de 1 à 3
- `expected` tableau non vide des critères attendus
- pour un QCM, `options` tableau de chaînes et `answer` index correct avant mélange
- facultatifs, `code` texte et `source` URL HTTPS officielle pertinente

Pour une nouvelle situation pédagogique, créer un nouvel identifiant. Pour corriger un énoncé, garder l’identifiant et augmenter la version. Les imports de même version ou plus anciens sont ignorés. Les modules et compétences supplémentaires apparaissent automatiquement. Les tentatives contiennent la version et une copie de la correction afin que les mises à jour préservent le contexte historique.

## Structure et évolutions

`engine.js` porte validation, versionnement, progression et calculs. `app.js` porte navigation et interactions. `exercises.json` porte les contenus. `style.css` porte la présentation. Le format de sauvegarde est versionné séparément. Une future migration devra conserver les identifiants de tentatives et sauvegarder le format précédent avant conversion. Cette version refuse un schéma inconnu et préserve le stockage existant.

Les simulations de concurrence et DDS, le mode examen, les associations, la validation humaine des compétences et la gamification avancée restent des extensions. Les dix modules disposent déjà de contenus textuels. Les exemples utilisent des données génériques. Toute contribution pendant le stage doit être générique ou anonymisée et autorisée.

## Vérification

`cd engineering-academy && npm test` exécute les tests Node sans installation de dépendances. Tests couvrant contenus, validation, mises à jour, planification de révision, endian et calculs binaires. Vérification syntaxique JavaScript effectuée. Le rendu et les interactions dans un vrai navigateur restent à vérifier dans cet environnement. Le bac à sable refuse l’ouverture du port local (PermissionError). Le lancement doit être effectué dans votre terminal WSL.

## QCM puis rappel sans écriture

Les 22 exercices proposent désormais un QCM au démarrage, avec propositions mélangées. Le bouton « 2 · Rappel sans choix » masque les propositions et permet de répondre mentalement ou à voix haute. Confirmer avoir formulé une réponse révèle la correction et le barème d’auto-évaluation. Le mode écrit reste accessible.

Après correction, les boutons permettent de refaire en QCM ou de passer au rappel. Cette répétition immédiate est marquée avec assistance. Le défi suivant conserve le mode choisi. Les résultats distinguent QCM automatique et rappel auto-évalué. Une réponse orale n’est pas enregistrée ni analysée. Les réussites de rappel indiquent au plus une compréhension correcte. Les anciennes tentatives restent consultables et exportables.

Les champs `options` et `answer` peuvent désormais accompagner tous les types d’exercice pour proposer le premier niveau QCM. Le validateur les contrôle également sur les exercices de code et les questions libres.

## Journal des modifications

### 09/12/2026 — V2, tranche 1 (Claude)

- **Mode clair / sombre** (bouton en haut à droite, préférence mémorisée).
- **Niveau de confiance** demandé avant chaque correction (4 niveaux). Diagnostic : juste et sûr, juste mais hésitant, erreur reconnue, **erreur avec assurance** (mise en avant).
- Case **« trouvé par hasard »** après un QCM juste : la réponse ne compte plus comme réussite autonome et rejoint le carnet.
- **Carnet d'erreurs** : erreurs des exercices + erreurs ajoutées à la main (séance avec Claude, ChatGPT vocal, code). Tri : erreurs avec assurance d'abord. Bouton « Refaire les exercices encore ratés » (dernière tentative en échec).
- **Mode examen** : nombre de questions, niveau, module, graine reproductible ; aucune correction avant la fin ; bilan avec notation des réponses libres ; tentatives enregistrées en mode `exam`.
- Filtre par niveau dans le catalogue ; nouvelles natures d'erreur (vocabulaire, raisonnement, confusion de concepts, cas limite).
- **Contenus** : distracteurs des 22 exercices réécrits (longueurs équilibrées, idées fausses plausibles), niveaux 1 à 3 ajustés ; **13 nouveaux exercices universels** (QoS et instances DDS, thread des callbacks, file protégée, lock_guard, donnée périmée, code généré, séparation en couches, évolution de type, constructeur de déplacement, objet déplacé, atomic entre processus).
- Sauvegarde : champ `manualErrors` ajouté (les anciennes sauvegardes restent lisibles ; la restauration fusionne aussi le carnet).

**Testé :** 14 tests Node (moteur, dont confiance, carnet, file de révision, tirage reproductible, équilibre des QCM) ; parcours complet dans Chromium headless (thème, QCM + confiance, carnet + ajout manuel, refaire ses erreurs, examen de 5 questions, rechargement), aucune erreur JavaScript ; version téléchargeable régénérée.
**Non testé :** `inline/academy-mobile.html` (pas de script de génération, contenu ancien) ; affichage sur petit écran.

## En ligne et sur téléphone

Application publiée : https://abkhefif.github.io/engineering-academy/ (GitHub Pages, branche `gh-pages` = contenu de `dist/`).
Sur téléphone : ouvrir l'adresse, puis « Ajouter à l'écran d'accueil ». Fonctionne hors connexion après une première visite (service worker, réseau d'abord puis cache).
La progression est stockée dans chaque navigateur : utiliser Exporter JSON / Restaurer pour passer d'un appareil à l'autre.

Publier une mise à jour : `git add -A && git commit -m "…" && git push && git subtree push --prefix dist origin gh-pages`. Changer `CACHE` dans `dist/sw.js` quand des fichiers sont ajoutés.

### 09/12/2026 — Mode Leçon (mobile d'abord)

Écran d'accueil par défaut sur téléphone. Leçon de 5 ou 10 questions, par thème ou sur ses erreurs ; barre de progression ; grandes cartes de réponse tactiles ; confiance en un geste ; panneau de correction (vert / rouge) avec réponse attendue et explication ; vibration légère sur Android ; bilan de fin (anneau de score, XP, erreurs avec assurance, notions à revoir). Les XP récompensent l'effort et sont distincts de la maîtrise. Testé en émulation iPhone 13 et Pixel 7, thèmes clair et sombre, leçon complète, aucune erreur JavaScript.

### 12/12/2026 — Apprendre, Quiz, Code

- **Apprendre** (écran d'accueil) : 7 catégories → 16 notions. Chaque notion a trois onglets : **Leçon** (cartes, schéma interactif, question de vérification), **Quiz** (questions de la notion), **Code** (décrypter ou déboguer).
- **8 schémas interactifs** (`dist/widgets.js`) : pile / tas pas à pas, compteur `shared_ptr` / `weak_ptr` et cycle, entrelacement de deux threads (sans protection, mutex, atomique), QoS DDS (association demandé ≤ offert, lecteur arrivé en retard), boucle d'événements JavaScript, octets / endianness / débordement, TCP contre UDP avec pertes, croissance des complexités.
- **Code** : 6 codes à décrypter (toucher une ligne ou visite guidée) et 10 codes à déboguer (sélection des lignes, vérification, indices progressifs, solution).
- **Quiz** (ancien mode Leçon) : 116 questions au total.
- Contenus générés depuis `content/courses_src.py` et `content/code_src.py` (lancer les deux scripts après modification). Audit détaillé : `AUDIT.md`.
- Testé : 15 tests Node ; parcours complet en émulation Pixel 7 (64 cartes, 8 schémas manipulés, 16 quiz d'unité, 16 codes), aucune erreur JavaScript ; version fichier unique testée hors serveur.

### 12/12/2026 (soir) — Navigation mobile, architecture, glossaire, fiches

Barre d'onglets mobile et page « Plus » ; code avec retour à la ligne et taille réglable ; catégorie « Architecture et qualité » (4 notions, schéma d'architecture de passerelle) ; code pour toutes les notions (31 exercices) ; 3 vérifications par leçon ; glossaire de 103 termes ; fiches de synthèse avec réponses masquables et export Markdown. Sources : `content/courses_src.py`, `content/code_src.py`, `content/glossary_src.py`. Testé : parcours complet en émulation iPhone 13 (121 cartes, 9 schémas, 31 codes, glossaire, fiches, bascule de thème), aucune erreur JavaScript ; 15 tests Node.

### 12/12/2026 — Mode cartes à collectionner (règles et version fonctionnelle)

103 cartes (une par terme du glossaire, 8 sets). Gain par défi sans aide ; rareté Commune → Rare → Épique → Légendaire selon des réussites espacées et le quiz de la notion ; jamais de perte de rareté ; « à réviser » selon l'ancienneté. Accès : Plus → Collection, bannière sur Apprendre, « Défi cartes de cette notion » dans l'onglet Quiz d'une notion. Règles dans `engine.js` (testées), données `content/cards_src.py`, interface `dist/cards.js`. Visuel final : voir `CARDS_SPEC.md` (Codex).

### Visuel des cartes (Codex, fusionné après revue)

Design par rareté (Commune, Rare, Épique avec reflet, Légendaire dorée avec brillance), icônes SVG originales par set, recto / verso animé (définition, précision, piège), album groupé par set avec progression et tri, animation de gain respectant `prefers-reduced-motion`. Styles dans `dist/cards.css`.
