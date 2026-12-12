# Audit de contenu — Engineering Academy (12/12/2026)

## Avant / après

| | Avant (09/12) | Après (12/12) |
|---|---|---|
| Questions de quiz | 35 | 116 (niveau 1 : 38, niveau 2 : 61, niveau 3 : 17) |
| Leçons structurées | 0 | 7 catégories, 16 notions, 64 cartes |
| Schémas interactifs | 2 labs isolés (binaire, complexité) | 8 dans les leçons : pile / tas, compteur shared_ptr, entrelacement de threads, QoS DDS, boucle d'événements JS, octets / endianness, TCP / UDP, croissance des complexités |
| Code à décrypter | 0 | 6 (12 à 44 lignes) |
| Code à déboguer | 3 extraits de 3 lignes | 10 (6 à 36 lignes, 1 à 3 bugs, indices progressifs) |

## Couverture par notion

| Catégorie | Notion | Cartes | Schéma | Quiz | Décrypter | Déboguer |
|---|---|---|---|---|---|---|
| C++ : mémoire et objets | Pile et tas | 4 | stackHeap | 5 | 0 | 0 |
| C++ : mémoire et objets | RAII et pointeurs intelligents | 4 | refCount | 5 | 1 | 1 |
| C++ : mémoire et objets | Copie et déplacement | 4 | — | 5 | 1 | 1 |
| Concurrence | Threads et data races | 5 | threadRace | 5 | 0 | 1 |
| Concurrence | Attendre et se coordonner | 4 | — | 5 | 1 | 2 |
| DDS | Les briques de DDS | 4 | — | 5 | 0 | 0 |
| DDS | Instances, échantillons, cycle de vie | 4 | — | 5 | 1 | 0 |
| DDS | QoS : fiabilité, durabilité, historique | 5 | qosLab | 5 | 1 | 1 |
| DDS | QoS avancées | 3 | — | 5 | 0 | 0 |
| Réseau et binaire | TCP et UDP | 4 | tcpUdp | 5 | 0 | 0 |
| Réseau et binaire | Bits, octets, endianness | 4 | bytesLab | 5 | 0 | 1 |
| Web et JavaScript | Contraintes du navigateur et protocoles | 4 | — | 6 | 0 | 0 |
| Web et JavaScript | JavaScript asynchrone | 4 | eventLoop | 5 | 1 | 1 |
| Simulation distribuée | DIS | 3 | — | 5 | 0 | 0 |
| Simulation distribuée | HLA | 4 | — | 5 | 0 | 0 |
| Algorithmique et complexité | Complexité et structures de données | 4 | growth | 5 | 0 | 2 |

## Couverture du programme (plan v6, section 8)

| Domaine du plan | État | Manques principaux |
|---|---|---|
| A. C++ moderne et mémoire | Bon | templates, polymorphisme / interfaces / virtual, exceptions avancées, const correctness |
| B. Concurrence | Bon | arrêt propre d'un thread (stop_token), atomiques composés avancés, durée de vie des objets partagés entre threads |
| C. Algorithmique | Moyen | récursion, tri, complexité spatiale, coûts des allocations |
| D. Binaire | Moyen | complément à deux détaillé, lecture de buffer pas à pas, conversion entre versions de format |
| E. Réseau | Moyen | sockets en C++ (API), timeouts, heartbeats, reconnexion, Wireshark |
| F. DDS | Bon | RTPS en détail (ports, SPDP / SEDP), WaitSets en code, partitions, ownership, sécurité DDS |
| G. DIS / HLA | Moyen (théorie) | décodage d'un ESPDU réel, conversion v6 → v7, code HLA (RTI) |
| H. Protocoles Web | Bon (théorie) | code serveur (Boost.Beast), gestion des clients lents côté serveur |
| I. JavaScript / TypeScript | Moyen | closures, modules, génériques TypeScript, conception d'API (exercices dédiés) |
| J. Architecture | Faible | patterns (Adapter, Facade, Observer, Strategy), SOLID, exercices de conception à plusieurs réponses |
| K. Performance / qualité | Faible | percentiles, tests (conception de cas), revue de code |

## Modules du cahier des charges V2 encore absents

Arbre de compétences avec prérequis, glossaire, fiches de synthèse, variantes générées, Memory Inspector autonome, Deadlock Escape, Packet Inspector, Performance Lab, Test Designer, Code Review, Legacy Code, API Designer, Incident Response, Boss Battles, export hebdomadaire.

## Limites connues

- Les schémas sont des modèles pédagogiques simplifiés (indiqué dans chacun).
- Les réponses libres et la maîtrise restent auto-évaluées ; seule la validation à distance et sans aide établit une maîtrise.
- Rendu testé en émulation (Chromium, iPhone 13 / Pixel 7) ; pas sur appareil réel. Les icônes emoji ne s'affichent pas dans le navigateur de test (police absente) ; elles devraient s'afficher sur téléphone.


## Mise à jour du 12/12 (soir) — les 5 points de l'audit traités

| Point | Fait |
|---|---|
| 1. Navigation mobile | Barre d'onglets en bas (Apprendre, Quiz, Code, Carnet, Plus) ; page « Plus » avec les autres outils, le mode clair et la sauvegarde ; en-tête « ordinateur » masqué sur téléphone |
| 2. Code lisible | Retour à la ligne (activé par défaut sur téléphone) et taille de police réglable, mémorisés ; énoncés du quiz masqués avant le lancement |
| 3. Architecture et qualité | Nouvelle catégorie : patterns (Adapter, Facade, Observer, Strategy, producteur / consommateur), SOLID et injection de dépendances, tests et revue de code, mesures de performance ; schéma interactif d'architecture de passerelle (découplée contre naïve) |
| 4. Code partout | Plus aucune notion sans code : 14 à décrypter, 17 à déboguer (dont lecture d'un ESPDU DIS, cycle de vie d'un fédéré HLA, framing TCP, revue de code SOLID, tests inutiles) ; 3 questions de vérification par leçon |
| 5. Glossaire et fiches | 103 termes (définition, précision, confusion fréquente, termes liés, lien vers la leçon, recherche) ; fiches de synthèse par catégorie (points clés, questions, vocabulaire), réponses masquables, export Markdown |

Totaux : 8 catégories, 20 notions, 121 cartes, 9 schémas, 136 questions, 31 codes, 103 termes.
