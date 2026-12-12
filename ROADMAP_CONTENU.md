# Feuille de route du contenu — Engineering Academy

Objectif : couvrir progressivement **toutes les bases de l'informatique**, du premier programme à l'architecture distribuée.
Chaque **set** = une catégorie « Apprendre » (notions avec leçon, schéma interactif, quiz, code) **et** un set de cartes à collectionner (un terme = une carte).

Légende statut : ✅ fait · 🟡 partiel · ⬜ à faire. Priorité : **P0** stage DDS-Web · **P1** fondamentaux · **P2** langages · **P3** systèmes et outils · **P4** approfondissements.

## Vue d'ensemble

| # | Set | Priorité | Statut | Cartes visées |
|---|---|---|---|---|
| 1 | C++ : mémoire et objets | P0 | ✅ | 16 |
| 2 | Concurrence | P0 | ✅ | 12 |
| 3 | DDS | P0 | ✅ | 28 |
| 4 | Réseau et binaire | P0 | ✅ | 10 → 25 |
| 5 | Web et JavaScript | P0 | ✅ | 11 → 30 |
| 6 | Simulation distribuée (DIS, HLA) | P0 | ✅ | 8 → 20 |
| 7 | Algorithmique et complexité | P0 | 🟡 | 2 → 30 |
| 8 | Architecture et qualité | P0 | ✅ | 16 |
| 9 | **Bases de la programmation** | P1 | ⬜ | 40 |
| 10 | **Représentation des données** | P1 | ⬜ | 30 |
| 11 | **Structures de données** | P1 | ⬜ | 30 |
| 12 | **Algorithmes classiques** | P1 | ⬜ | 30 |
| 13 | **Langage C** | P2 | ⬜ | 35 |
| 14 | **C++ (langage complet)** | P2 | ⬜ | 50 |
| 15 | **Python** | P2 | ⬜ | 40 |
| 16 | **JavaScript (langage complet)** | P2 | ⬜ | 35 |
| 17 | **TypeScript** | P2 | ⬜ | 25 |
| 18 | **SQL et bases de données** | P2 | ⬜ | 30 |
| 19 | Java (si besoin en entreprise) | P2 | ⬜ | 30 |
| 20 | **Systèmes d'exploitation et Linux** | P3 | ⬜ | 40 |
| 21 | **Réseau (approfondi)** | P3 | ⬜ | 35 |
| 22 | **Outils du développeur** (Git, build, débogage) | P3 | ⬜ | 35 |
| 23 | **Sécurité** | P3 | ⬜ | 30 |
| 24 | **Tests et qualité (approfondi)** | P3 | ⬜ | 25 |
| 25 | Systèmes distribués (théorie) | P4 | ⬜ | 30 |
| 26 | Conception et patterns (catalogue) | P4 | ⬜ | 30 |
| 27 | Performance et optimisation | P4 | ⬜ | 25 |
| 28 | Embarqué et temps réel | P4 | ⬜ | 25 |
| 29 | DevOps, conteneurs, cloud | P4 | ⬜ | 30 |
| 30 | Défense et simulation (contexte métier, générique) | P4 | ⬜ | 20 |

**Ordre conseillé :** finir les sets P0 (avant le 04/01), puis P1 (sets 9 à 12), puis le langage du moment (C++ pendant le stage), puis le reste selon les besoins.

---

## P1 — Fondamentaux

### 9. Bases de la programmation (indépendant du langage)
Variable · Affectation · Type · Constante · Littéral · Expression · Opérateur arithmétique · Opérateur de comparaison · Opérateur logique (ET, OU, NON) · Priorité des opérateurs · Instruction · Bloc · Condition (if / else) · Switch / match · Boucle while · Boucle for · Boucle do-while · break / continue · Boucle infinie · Fonction · Paramètre · Argument · Valeur de retour · Portée (scope) · Variable locale / globale · Passage par valeur · Passage par référence · Récursion · Cas de base · Tableau · Indice (index) · Chaîne de caractères · Entrée / sortie · Commentaire · Erreur de compilation · Erreur d'exécution · Bug · Débogage · Pseudo-code · Algorithme.
Schémas : exécution pas à pas d'une boucle (variables qui changent), pile des appels récursifs.

### 10. Représentation des données
Bit · Octet · Mot · Binaire · Décimal · Hexadécimal · Octal · Conversion de base · Entier non signé · Entier signé · Complément à deux · Débordement · Virgule flottante (IEEE 754) · Mantisse / exposant · Précision et arrondi · NaN / infini · Booléen · Caractère · ASCII · Table ASCII · Unicode · Point de code · UTF-8 · UTF-16 · Encodage · Endianness · Alignement · Padding · Taille d'un type (sizeof) · Format texte contre binaire.
Schémas : convertisseur de bases, table ASCII cliquable, décomposition d'un float IEEE 754, octets UTF-8 d'un caractère.

### 11. Structures de données
Tableau statique · Tableau dynamique (vector) · Liste chaînée · Liste doublement chaînée · Pile (LIFO) · File (FIFO) · File de priorité · Tas binaire · Deque · Table de hachage · Fonction de hachage · Collision · Arbre · Arbre binaire · Arbre binaire de recherche · Arbre équilibré (AVL, rouge-noir) · Trie · Graphe · Sommet / arête · Graphe orienté · Graphe pondéré · Matrice d'adjacence · Liste d'adjacence · Ensemble (set) · Dictionnaire (map) · Tampon circulaire · Itérateur · Invalidation d'itérateur · Localité mémoire (cache).
Schémas : insertion / suppression animées dans chaque structure, table de hachage avec collisions.

### 12. Algorithmes classiques
Recherche linéaire · Recherche dichotomique · Tri à bulles · Tri par insertion · Tri par sélection · Tri fusion · Tri rapide · Tri par tas · Stabilité d'un tri · Diviser pour régner · Récursion contre itération · Programmation dynamique · Mémoïsation · Algorithme glouton · Retour sur trace (backtracking) · Parcours en largeur (BFS) · Parcours en profondeur (DFS) · Dijkstra · Tri topologique · Union-Find · Deux pointeurs · Fenêtre glissante · Complexité temporelle · Complexité spatiale · Cas moyen / pire cas · Coût amorti · Invariant de boucle · Preuve de terminaison.
Schémas : tris animés pas à pas, BFS / DFS sur un graphe, Dijkstra.

---

## P2 — Langages

### 13. Langage C
Compilation (préprocesseur, compilation, édition de liens) · #include · #define · Macro · Fichier d'en-tête · main / argc / argv · Types de base · stdint.h · Pointeur · Arithmétique des pointeurs · Déréférencement · Adresse (&) · NULL · Tableau et pointeur · Chaîne terminée par '\0' · malloc / calloc / realloc / free · Fuite mémoire · Débordement de tampon · struct · union · enum · typedef · Pointeur de fonction · static / extern · const · volatile · Pile d'appels · printf / scanf · Fichiers (fopen, fread) · errno · Comportement indéfini · Makefile.
Schémas : pointeurs et mémoire, débordement de tampon.

### 14. C++ (langage complet)
Classe · Objet · Constructeur / destructeur · Liste d'initialisation · Encapsulation (public, private, protected) · Héritage · Polymorphisme · Méthode virtuelle · Classe abstraite · Interface · Surcharge · Redéfinition (override) · final · Surcharge d'opérateurs · Référence · const correctness · Références rvalue · Sémantique de déplacement · RAII · Pointeurs intelligents · Template de fonction · Template de classe · Spécialisation · Concepts (C++20) · auto · decltype · Lambda · std::function · STL : conteneurs, itérateurs, algorithmes · std::optional / variant / any · Exceptions · noexcept · constexpr · namespace · Unités de compilation · ODR · inline · Modèle mémoire · Threads (std::thread, jthread) · Ranges (C++20) · Coroutines (C++20) · Modules (C++20) · Comportement indéfini · Undefined / unspecified / implementation-defined.
Schémas : table virtuelle (vtable), instanciation de template.

### 15. Python
Interpréteur · Typage dynamique · Indentation · Variables et références · Mutabilité · int / float / str / bool · None · list · tuple · dict · set · Compréhension de liste · Slicing · Fonction · *args / **kwargs · Valeur par défaut mutable (piège) · Lambda · Fermeture (closure) · Décorateur · Générateur (yield) · Itérateur · Gestionnaire de contexte (with) · Classe · self · Méthodes spéciales (__init__, __repr__) · Héritage · Exceptions · Modules et paquets · import · venv · pip · Typage statique (type hints, mypy) · GIL · asyncio · Dataclass · f-string · pytest.
Schémas : références et mutabilité (deux noms, un objet), générateur pas à pas.

### 16. JavaScript (langage complet)
let / const / var · Hoisting · Types primitifs · Objet · Prototype · Classe · this · Fonction fléchée · Closure · Portée lexicale · Égalité stricte / non stricte · Conversions implicites · null / undefined · Truthy / falsy · Tableaux et méthodes (map, filter, reduce) · Déstructuration · Spread / rest · Template literal · Modules ES (import / export) · JSON · Boucle d'événements · Tâche / microtâche · Promise · async / await · Gestion d'erreurs · fetch · WebSocket · DOM · Événements du DOM · Délégation d'événements · Node.js · npm · Web Workers.

### 17. TypeScript
Typage statique · Inférence · Annotation · interface · type · Union · Intersection · Littéral de type · Narrowing · Garde de type (is) · unknown / any / never · Génériques · Contraintes de génériques · Types utilitaires (Partial, Pick, Record…) · keyof / typeof · Types mappés · Types conditionnels · enum · readonly · Assertion (as) · Mode strict · Fichiers de déclaration (.d.ts) · tsconfig · Validation à l'exécution (zod…).

### 18. SQL et bases de données
Base relationnelle · Table · Ligne / colonne · Clé primaire · Clé étrangère · SELECT · WHERE · JOIN (INNER, LEFT) · GROUP BY · HAVING · ORDER BY · INSERT / UPDATE / DELETE · Index · Plan d'exécution · Normalisation · Transaction · ACID · Niveaux d'isolation · Verrou · Deadlock (BD) · Injection SQL · Requête préparée · NoSQL · Clé-valeur · Document · Réplication · Partitionnement.

### 19. Java (optionnel)
JVM · Bytecode · Ramasse-miettes · Types primitifs contre objets · Classes / interfaces · Génériques · Collections · Exceptions vérifiées · try-with-resources · Lambdas · Streams · Threads · ExecutorService · synchronized · Maven / Gradle · JUnit · ByteBuffer · Sockets.

---

## P3 — Systèmes et outils

### 20. Systèmes d'exploitation et Linux
Noyau · Espace utilisateur / noyau · Appel système · Processus · PID · fork / exec · Thread (OS) · Ordonnanceur · Changement de contexte · Mémoire virtuelle · Page · Défaut de page · Pile / tas d'un processus · Descripteur de fichier · Système de fichiers · Inode · Permissions · Signal · Tube (pipe) · Socket UNIX · Mémoire partagée · Sémaphore · Variable d'environnement · Shell · Bash · Redirections · Processus zombie · Démon · systemd · Bibliothèque statique / dynamique · Éditeur de liens · ELF · /proc · top / htop · strace.
Schémas : mémoire virtuelle et pages, fork / exec.

### 21. Réseau (approfondi)
Modèle OSI · Modèle TCP/IP · Ethernet · Adresse MAC · IP (v4 / v6) · Masque / CIDR · Routage · Passerelle · NAT · DNS · DHCP · ARP · ICMP / ping · TCP (handshake, fenêtre, congestion) · UDP · Port · Socket · bind / listen / accept / connect · select / poll / epoll · I/O non bloquantes · HTTP/1.1 · HTTP/2 · HTTP/3 / QUIC · TLS · Certificat · Pare-feu · Latence / bande passante · MTU · Multicast · Wireshark.
Schémas : handshake TCP, résolution DNS, en-têtes de paquets.

### 22. Outils du développeur
Git : commit, branche, fusion, rebase, conflit, remote, pull request · Messages de commit · Compilation séparée · Make · CMake (cibles, dépendances, FetchContent) · Gestionnaire de paquets (apt, vcpkg, conan, npm, pip) · Débogueur (gdb, Visual Studio) · Point d'arrêt · Pile d'appels · Inspection de variables · AddressSanitizer · ThreadSanitizer · UBSan · Valgrind · Profilage (perf) · Avertissements du compilateur · Formatage (clang-format) · Analyse statique (clang-tidy) · Intégration continue · Revue de code.

### 23. Sécurité
Confidentialité / intégrité / disponibilité · Authentification · Autorisation · Hachage · Sel · Chiffrement symétrique · Chiffrement asymétrique · Signature · Certificat · TLS · Injection (SQL, commande) · XSS · CSRF · CORS · Débordement de tampon · Use-after-free (exploitation) · Validation des entrées · Principe du moindre privilège · Secrets (gestion) · OWASP Top 10 · Défense en profondeur.

### 24. Tests et qualité (approfondi)
Test unitaire · Test d'intégration · Test de bout en bout · Pyramide des tests · TDD · Assertion · Fixture · Mock · Stub · Fake · Couverture de code · Test de régression · Test de charge · Test de propriétés · Fuzzing · Test instable · Revue de code · Dette technique · Refactorisation · Lisibilité · Conventions de nommage.

---

## P4 — Approfondissements

### 25. Systèmes distribués
Théorème CAP · Cohérence forte / éventuelle · Consensus (Raft, Paxos) · Horloges logiques (Lamport) · Horloges vectorielles · Réplication · Partitionnement · Idempotence · Au-moins-une-fois / au-plus-une-fois / exactement-une-fois · File de messages · Broker · Pub / sub · RPC · Délai et nouvelle tentative · Disjoncteur (circuit breaker) · Backpressure · Battement de cœur · Détection de panne · Élection de leader.

### 26. Conception et patterns
Patterns de création (Factory, Builder, Singleton) · de structure (Adapter, Facade, Decorator, Proxy, Composite) · de comportement (Observer, Strategy, Command, State, Visitor, Iterator) · Injection de dépendances · Architecture en couches · Hexagonale (ports et adaptateurs) · Événementielle · Microservices · Monolithe modulaire · Couplage / cohésion · SOLID · DRY / KISS / YAGNI · Contrat d'API · Versionnement.

### 27. Performance et optimisation
Mesurer avant d'optimiser · Profilage · Hiérarchie mémoire · Cache CPU · Localité · Faux partage (false sharing) · Prédiction de branchement · SIMD · Allocation mémoire (coût) · Copies évitables · Latence / débit · Percentiles · Loi d'Amdahl · Contention · Sans verrou (lock-free) · Benchmark reproductible.

### 28. Embarqué et temps réel
Temps réel dur / souple · Déterminisme · Échéance · Gigue · Ordonnancement à priorités · Inversion de priorité · RTOS · Interruption · Registre · Microcontrôleur · Mémoire limitée · Watchdog · Bus (CAN, I2C, SPI) · Endianness matérielle · Allocation statique.

### 29. DevOps, conteneurs, cloud
Conteneur · Image · Docker · Dockerfile · Registre · Orchestration (Kubernetes) · Pod · Service · Déploiement continu · Pipeline · Infrastructure as code · Observabilité · Logs · Métriques · Traces · Alerte · Cloud public / privé · Machine virtuelle · Réseau virtuel.

### 30. Défense et simulation (contexte métier, générique et public)
Simulation constructive / virtuelle / réelle (LVC) · Interopérabilité · Liaisons de données tactiques (principes) · Systèmes C2 (principes) · Normes OTAN (STANAG, principes) · Architecture de véhicule ouverte (GVA / NGVA, principes) · Sûreté de fonctionnement · Certification logicielle (principes) · Confidentialité et classification (principes). Uniquement des notions publiques et générales.

---

## Méthode de production (pour chaque nouveau set)

1. Lister les termes (cartes) et les regrouper en 3 à 6 notions.
2. Pour chaque notion : 3 à 5 cartes de leçon, au moins 1 schéma interactif si le mécanisme s'y prête, 3 vérifications, 5 questions de quiz (niveaux 1 à 3), 1 code à décrypter et 1 à déboguer.
3. Ajouter les termes au glossaire (définition, précision, confusion fréquente, termes liés) : les cartes en sont générées.
4. Vérifier l'exactitude (norme, documentation officielle), lancer les tests, tester sur mobile.
5. Mettre à jour cette feuille de route.

Volume estimé : environ **950 cartes** pour l'ensemble ; un set de 30 cartes complet ≈ 3 à 4 h de production et de vérification.
