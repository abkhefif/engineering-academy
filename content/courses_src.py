# Source des parcours « Apprendre » et des questions de quiz associées.
# Génère dist/courses.json et ajoute / met à jour les questions dans dist/exercises.json.
# Lancer : python3 content/courses_src.py
# Règles de contenu : exactitude d'abord ; distinguer norme / implémentation ; options de QCM
# plausibles et de longueur comparable (vérifié par les tests).
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
QUIZ = []          # questions générées
COURSES = []

def T(title, *paras, code=None):
    c = {"type": "text", "title": title, "body": list(paras)}
    if code: c["code"] = code
    return c

def W(widget, title, intro):
    return {"type": "widget", "widget": widget, "title": title, "intro": intro}

def C(prompt, options, answer, explain):
    return {"type": "check", "prompt": prompt, "options": options, "answer": answer, "explain": explain}

def Q(qid, module, skill, title, prompt, options, answer, reference, expected, level=2, code=None, hypothesis=None, source=None):
    q = {"id": qid, "version": 1, "module": module, "skill": skill, "title": title, "prompt": prompt,
         "reference": reference, "expected": expected, "hypothesis": hypothesis or "Question générale. Préciser ses hypothèses si la réponse en dépend.",
         "level": level, "type": "code" if code else "mcq", "options": options, "answer": answer}
    if code: q["code"] = code
    if source: q["source"] = source
    QUIZ.append(q)
    return qid

def unit(uid, title, summary, cards, quiz):
    return {"id": uid, "title": title, "summary": summary, "cards": cards, "quiz": quiz}

# =====================================================================================
M = "C++ : mémoire et objets"
COURSES.append({"id": "cpp", "title": M, "icon": "🧠", "units": [
unit("cpp-stack-heap", "Pile et tas", "Où vivent les objets, combien de temps, et ce qui casse.", [
  T("Deux zones, deux règles",
    "La PILE (stack) contient les variables locales et les paramètres. Chaque appel de fonction empile un cadre (frame) ; le retour le dépile. La libération est automatique, instantanée, dans l’ordre inverse de création.",
    "Le TAS (heap) contient ce qui est alloué dynamiquement (new, malloc, et en coulisse std::vector, std::string…). Sa durée de vie n’est pas liée à une portée : quelqu’un doit le libérer.",
    "La pile est petite (souvent quelques Mo par thread, par exemple 8 Mo par défaut sous Linux et 1 Mo sous Windows) : un tableau local énorme ou une récursion trop profonde provoque un débordement de pile."),
  W("stackHeap", "Avance pas à pas", "Choisis un scénario et regarde les cadres de pile et les blocs du tas apparaître et disparaître."),
  T("Un objet peut être à cheval",
    "std::vector<int> v(1000); dans une fonction : l’objet v (trois pointeurs) est sur la pile, ses 1000 entiers sont sur le tas. Quand v est détruit (fin de portée), son destructeur libère le bloc du tas : c’est le RAII.",
    "Les quatre erreurs classiques : fuite (tas jamais libéré), double libération, utilisation après libération (use-after-free), pointeur ou référence vers une locale détruite (pendant)."),
  C("Une fonction renvoie l’adresse d’une variable locale. Que vaut ce pointeur après le retour ?",
    ["Il pointe vers un cadre de pile détruit : l’utiliser est un comportement indéfini.", "Il reste valide jusqu’à la fin du programme, car la pile n’est jamais effacée.", "Il devient automatiquement nullptr à la sortie de la fonction."], 0,
    "Le cadre est dépilé au retour. La mémoire peut être réutilisée par l’appel suivant : lire ou écrire par ce pointeur est indéfini."),
], [
  Q("c-sh-where", M, "cpp-memory", "Où vit le tableau ?", "Dans une fonction : std::vector<double> v(1'000'000);. Où se trouvent l’objet v et ses éléments ?",
    ["L’objet v est sur la pile ; ses éléments sont alloués sur le tas par le vector.", "L’objet v et ses éléments sont sur la pile, car v est une variable locale.", "L’objet v et ses éléments sont sur le tas, car un vector est toujours alloué avec new."], 0,
    "v est un petit objet local (pile) qui gère un bloc dynamique (tas). Son destructeur libère ce bloc en fin de portée.", ["Objet sur la pile", "Données sur le tas", "Libération par le destructeur"], level=1),
  Q("c-sh-overflow", M, "cpp-memory", "Un tableau local géant", "Une fonction déclare double buf[5'000'000]; en variable locale. Que risque-t-on ?",
    ["Un débordement de pile : 40 Mo dépassent la taille habituelle de la pile d’un thread.", "Rien : le compilateur place automatiquement les gros tableaux locaux sur le tas.", "Une fuite mémoire, car un tableau local de cette taille n’est jamais libéré."], 0,
    "La pile fait souvent quelques Mo. Un gros tampon doit aller sur le tas (std::vector).", ["Pile limitée (quelques Mo)", "Utiliser std::vector"]),
  Q("c-sh-leak", M, "cpp-memory", "Où est la fuite ?", "Quel code fuit si traiter() lance une exception ?",
    ["int* t = new int[100]; traiter(); delete[] t;", "std::vector<int> t(100); traiter();", "auto t = std::make_unique<int[]>(100); traiter();"], 0,
    "Avec new/delete, l’exception saute le delete[]. vector et unique_ptr libèrent dans leur destructeur, appelé pendant le déroulement de pile.", ["delete sauté par l’exception", "RAII libère toujours"], code="void traiter(); // peut lancer"),
  Q("c-sh-uaf", M, "cpp-memory", "Après delete", "int* p = new int(3); delete p; *p = 4; Qu’est-ce que la dernière instruction ?",
    ["Une utilisation après libération : comportement indéfini, détectable par ASan.", "Une écriture valide, car delete ne fait que marquer le bloc comme réutilisable.", "Une erreur de compilation, car le compilateur suit la durée de vie des pointeurs."], 0,
    "Le bloc est rendu ; y écrire est indéfini (heap-use-after-free). Le compilateur ne le détecte pas en général.", ["Use-after-free", "Comportement indéfini", "ASan"]),
  Q("c-sh-speed", M, "cpp-memory", "Pourquoi la pile est rapide", "Pourquoi une allocation sur la pile est-elle beaucoup moins coûteuse qu’une allocation sur le tas ?",
    ["Elle se résume à déplacer le pointeur de pile ; le tas doit chercher et gérer un bloc libre.", "La pile se trouve dans le cache du processeur, alors que le tas est toujours sur le disque.", "Le tas exige un appel système à chaque allocation, contrairement à la pile."], 0,
    "Allouer sur la pile = ajuster un registre. L’allocateur du tas gère des listes de blocs, la fragmentation, parfois des verrous ; il ne fait pas un appel système à chaque fois.", ["Pointeur de pile", "Allocateur du tas plus complexe"], level=1),
]),
unit("cpp-smart", "RAII et pointeurs intelligents", "Qui possède quoi, et qui libère.", [
  T("RAII en une phrase",
    "On attache une ressource (mémoire, fichier, verrou, socket) à un objet : le constructeur l’acquiert, le destructeur la libère. Comme le destructeur d’un objet local est toujours appelé — y compris quand une exception traverse — la ressource ne fuit jamais.",
    "En C++ moderne, on n’écrit presque jamais delete : on utilise std::vector, std::string, std::unique_ptr, std::shared_ptr, std::lock_guard…"),
  T("Trois pointeurs, trois relations",
    "unique_ptr : un seul propriétaire, non copiable, déplaçable. Coût nul. C’est le choix par défaut.",
    "shared_ptr : propriété partagée avec un compteur de références (bloc de contrôle). L’objet est détruit quand le dernier shared_ptr disparaît.",
    "weak_ptr : observe un objet géré par shared_ptr sans le posséder ; lock() rend un shared_ptr (vide si l’objet est mort). Il casse les cycles."),
  W("refCount", "Manipule le compteur", "Crée, copie, réinitialise et observe : regarde quand le destructeur est appelé, puis essaie le scénario de cycle."),
  C("Deux objets se possèdent mutuellement par shared_ptr. Les variables qui les désignaient sont détruites. Que se passe-t-il ?",
    ["Les compteurs restent à 1 : aucun n’est détruit, c’est une fuite.", "Le compteur atteint 0 pour les deux : ils sont détruits normalement.", "Le programme plante, car shared_ptr détecte les références circulaires."], 0,
    "Chacun garde l’autre en vie. Une des deux relations doit être un weak_ptr."),
], [
  Q("c-sp-default", M, "cpp-ownership", "Le choix par défaut", "Une Session est créée et détruite par un seul gestionnaire. Quel pointeur choisir ?",
    ["std::unique_ptr<Session> : propriété unique, aucun coût, intention claire.", "std::shared_ptr<Session> : plus sûr, car le compteur évite toujours les fuites.", "Session* brut, détruit à la main dans le destructeur du gestionnaire."], 0,
    "Propriétaire unique → unique_ptr. shared_ptr ajoute un compteur atomique et brouille la propriété.", ["unique_ptr par défaut", "shared_ptr si propriété réellement partagée"], level=1),
  Q("c-sp-copy", M, "cpp-ownership", "Copier un unique_ptr", "auto a = std::make_unique<int>(1); auto b = a; Que se passe-t-il ?",
    ["Erreur de compilation : le constructeur de copie de unique_ptr est supprimé.", "b et a pointent vers le même entier ; il sera libéré deux fois à la fin.", "b reçoit une copie profonde de l’entier, a garde l’original."], 0,
    "unique_ptr est non copiable. Pour transférer : auto b = std::move(a); a devient vide.", ["Copie interdite (= delete)", "Transfert par std::move"]),
  Q("c-sp-weak", M, "cpp-ownership", "Utiliser un weak_ptr", "Comment accéder sans risque à l’objet observé par un weak_ptr<Client> w ?",
    ["if (auto c = w.lock()) { c->envoyer(); } : lock() rend un shared_ptr vide si l’objet est mort.", "w->envoyer(); : weak_ptr surcharge l’opérateur flèche comme shared_ptr.", "if (w.use_count() > 0) w->envoyer(); : le compteur garantit que l’objet existe."], 0,
    "weak_ptr n’a pas d’opérateur ->. lock() crée un propriétaire temporaire ; tester use_count puis accéder n’est pas atomique.", ["lock()", "Tester le résultat"]),
  Q("c-sp-makeshared", M, "cpp-ownership", "make_shared", "Quel avantage principal a std::make_shared<T>() sur std::shared_ptr<T>(new T) ?",
    ["Une seule allocation pour l’objet et le bloc de contrôle, et aucun new visible.", "L’objet est placé sur la pile, ce qui évite toute allocation dynamique.", "Le compteur de références n’est plus atomique, donc plus rapide."], 0,
    "make_shared alloue objet + bloc de contrôle ensemble et évite d’écrire new.", ["Une allocation", "Pas de new"]),
  Q("c-sp-raii-lock", M, "cpp-ownership", "RAII et exception", "void f(){ std::lock_guard<std::mutex> g(m); risque(); } — risque() lance une exception. Le mutex est-il relâché ?",
    ["Oui : g est détruit pendant le déroulement de pile, son destructeur déverrouille m.", "Non : il faut un bloc catch qui appelle m.unlock() avant de relancer.", "Seulement si l’exception est attrapée plus haut dans la pile d’appels."], 0,
    "Le destructeur des objets locaux est appelé pendant le déroulement de pile. (Si l’exception n’est jamais attrapée, std::terminate peut arrêter le programme sans dérouler, mais le verrou n’a alors plus d’importance.)", ["Déroulement de pile", "Destructeur appelé"]),
]),
unit("cpp-move", "Copie et déplacement", "Copier, déplacer, et la règle de 0 / 3 / 5.", [
  T("Copie superficielle et copie profonde",
    "Si une classe contient un pointeur brut vers une ressource, la copie générée par le compilateur copie l’ADRESSE (copie superficielle) : deux objets croient posséder la même ressource, et la libèrent deux fois.",
    "Solutions : écrire une copie profonde (dupliquer la ressource), ou interdire la copie (= delete) si la ressource est unique (fichier ouvert, socket, thread)."),
  T("Déplacer au lieu de copier",
    "Le constructeur de déplacement T(T&& autre) noexcept VOLE la ressource de autre puis la met à zéro (nullptr). Il y a toujours un seul propriétaire.",
    "std::move(x) ne déplace rien : c’est un cast vers T&&. Il permet au compilateur de choisir le constructeur de déplacement. Après un déplacement, x est « valide mais non spécifié » : on peut le détruire ou lui réaffecter une valeur, pas compter sur son contenu.",
    code="Fichier(Fichier&& o) noexcept : f_(o.f_) { o.f_ = nullptr; }\n~Fichier() { if (f_) std::fclose(f_); }"),
  T("Règle de 0, 3, 5",
    "Règle de 0 : si tous les membres gèrent eux-mêmes leurs ressources (string, vector, unique_ptr), n’écrire aucune des fonctions spéciales. C’est l’objectif.",
    "Règle de 5 : si une classe gère une ressource brute, définir (ou supprimer) destructeur, copie, affectation par copie, déplacement, affectation par déplacement."),
  C("Que fait exactement std::move(a) ?",
    ["Il convertit a en référence de type T&& ; c’est le constructeur choisi qui déplace.", "Il copie le contenu de a dans un temporaire, puis vide a.", "Il transfère a vers le tas pour prolonger sa durée de vie."], 0,
    "std::move est un static_cast<T&&>. Sans constructeur de déplacement, la copie est utilisée."),
], [
  Q("c-mv-what", M, "cpp-move", "Ce que fait std::move", "std::string b = std::move(a); — qu’est-ce qui transfère réellement le contenu de a vers b ?",
    ["Le constructeur de déplacement de std::string, sélectionné grâce au cast de std::move.", "La fonction std::move elle-même, qui recopie les caractères puis efface a.", "Le compilateur, qui supprime a et renomme sa mémoire en b."], 0,
    "std::move ne fait qu’un cast vers std::string&& ; le constructeur de déplacement vole le tampon.", ["Cast vers T&&", "Constructeur de déplacement"], level=1),
  Q("c-mv-after", M, "cpp-move", "Après un déplacement", "Après std::vector<int> b = std::move(a);, que peut-on faire de a ?",
    ["Le détruire ou lui affecter une nouvelle valeur ; ne pas compter sur son contenu.", "L’utiliser normalement : il contient toujours ses éléments d’origine.", "Rien : y accéder, même pour le détruire, est un comportement indéfini."], 0,
    "Les types standard laissent l’objet déplacé dans un état valide mais non spécifié.", ["Valide mais non spécifié", "Réaffecter ou détruire"]),
  Q("c-mv-noexcept", M, "cpp-move", "Pourquoi noexcept", "Pourquoi marquer un constructeur de déplacement noexcept ?",
    ["Sinon std::vector préfère copier les éléments lors d’une réallocation, pour garder sa garantie d’exception.", "Sinon le compilateur refuse de générer l’opérateur d’affectation par déplacement.", "noexcept rend le déplacement atomique entre threads, ce qui évite les data races."], 0,
    "vector::push_back offre une garantie forte : il ne déplace les éléments que si le déplacement ne peut pas lancer.", ["Réallocation de vector", "move_if_noexcept"], level=3),
  Q("c-mv-rule0", M, "cpp-move", "Règle de 0", "Une classe contient std::string nom; std::vector<int> v; std::unique_ptr<Moteur> m;. Quelles fonctions spéciales écrire ?",
    ["Aucune : les membres gèrent leurs ressources ; le déplacement est généré, la copie supprimée à cause de unique_ptr.", "Les cinq, car la classe contient un pointeur (unique_ptr) qui gère une ressource.", "Seulement le destructeur, pour libérer le Moteur possédé par unique_ptr."], 0,
    "Règle de 0. La copie implicite est supprimée car unique_ptr n’est pas copiable ; écrire une copie profonde seulement si le besoin existe.", ["Règle de 0", "Membres RAII"]),
  Q("c-mv-shallow", M, "cpp-move", "Copie générée", "class Buf { char* p_; public: Buf():p_(new char[64]){} ~Buf(){ delete[] p_; } }; Buf a; Buf b = a; — que se passe-t-il à la fin de portée ?",
    ["Double libération : la copie générée copie p_, les deux destructeurs libèrent le même bloc.", "Rien de grave : la copie générée alloue un nouveau tableau de 64 caractères pour b.", "Erreur de compilation : une classe avec destructeur ne peut pas être copiée."], 0,
    "Copie superficielle. Il faut appliquer la règle de 5 (ou utiliser std::vector<char>).", ["Copie superficielle", "Double delete", "Règle de 5"]),
]),
]})

# =====================================================================================
M = "Concurrence"
COURSES.append({"id": "conc", "title": M, "icon": "🧵", "units": [
unit("conc-race", "Threads et data races", "Deux fils d’exécution, une mémoire commune.", [
  T("Threads",
    "Un thread est un fil d’exécution. Les threads d’un même processus partagent le tas et les variables globales ; chacun a sa propre pile.",
    "std::thread t(f); lance f. Avant la destruction de t, il faut appeler join() (attendre la fin) ou detach() ; sinon std::terminate est appelé. std::jthread (C++20) fait join automatiquement."),
  T("Data race",
    "Deux threads accèdent à la même donnée, au moins un écrit, sans synchronisation : c’est une data race, donc un comportement indéfini en C++ — pas seulement un résultat imprévisible.",
    "++x n’est pas une opération unique : lire, calculer, écrire. Deux threads peuvent lire la même valeur et perdre un incrément."),
  W("threadRace", "Choisis l’ordre d’exécution", "Fais avancer les deux threads dans l’ordre de ton choix. Essaie d’obtenir x = 1, puis active le mutex ou l’atomique."),
  T("Trois protections",
    "std::mutex + std::lock_guard : une seule section critique à la fois.",
    "std::atomic<int> x; x.fetch_add(1) : une lecture-modification-écriture indivisible. Mais deux opérations atomiques successives (load puis store) ne forment pas un tout atomique.",
    "Ne pas partager : chaque donnée a un seul thread propriétaire, et on échange des messages (file protégée)."),
  C("Deux threads font chacun x.store(x.load() + 1) sur un std::atomic<int> x initialisé à 0. Résultat ?",
    ["1 ou 2 : chaque opération est atomique, mais pas la séquence load puis store.", "Toujours 2, puisque x est déclaré atomique.", "Comportement indéfini, car deux threads écrivent le même atomique."], 0,
    "Il faut une opération composée atomique : fetch_add(1) ou ++x sur l’atomique."),
], [
  Q("c-rc-join", "Concurrence", "concurrency", "Oublier join", "std::thread t(travail); puis la fonction se termine sans join() ni detach(). Que se passe-t-il ?",
    ["std::terminate est appelé : détruire un std::thread encore joignable arrête le programme.", "Le thread est détaché automatiquement et continue en arrière-plan.", "Le destructeur attend la fin du thread, comme un join implicite."], 0,
    "C’est std::jthread (C++20) qui fait un join automatique, pas std::thread.", ["std::terminate", "jthread"], level=1),
  Q("c-rc-shared", "Concurrence", "concurrency", "Qu’est-ce qui est partagé ?", "Entre deux threads d’un même processus, qu’est-ce qui n’est PAS partagé ?",
    ["Leurs piles : chaque thread a la sienne, avec ses variables locales.", "Le tas : chaque thread alloue dans une zone qui lui est réservée.", "Les variables globales : chaque thread en reçoit une copie."], 0,
    "Le tas et les globales sont communs ; chaque thread a sa pile (et ses thread_local).", ["Pile par thread", "Tas partagé"], level=1),
  Q("c-rc-ub", "Concurrence", "concurrency", "Conséquence d’une data race", "Deux threads incrémentent un int ordinaire sans verrou. Que garantit le C++ ?",
    ["Rien : une data race est un comportement indéfini.", "Un résultat entre 1 et 2, au pire un incrément perdu.", "Le bon résultat sur x86, car l’incrément y est une seule instruction."], 0,
    "Le modèle mémoire du C++ ne donne aucune garantie en présence d’une data race.", ["Comportement indéfini"]),
  Q("c-rc-flag", "Concurrence", "concurrency", "Drapeau d’arrêt", "Un thread boucle while(!stop) et le main met stop à true. Quel type pour stop ?",
    ["std::atomic<bool> : lecture et écriture concurrentes sans data race.", "bool : une seule écriture d’un booléen ne pose jamais de problème.", "volatile bool : volatile rend la variable sûre entre threads."], 0,
    "volatile n’est pas un outil de synchronisation en C++. Un bool ordinaire écrit et lu par deux threads = data race (le compilateur peut même sortir la lecture de la boucle).", ["atomic<bool>", "volatile ≠ synchronisation"]),
  Q("c-rc-critical", "Concurrence", "concurrency", "Section critique trop large", "Un thread garde un mutex pendant l’envoi réseau bloquant d’un message (plusieurs ms). Quel problème ?",
    ["Les autres threads qui ont besoin du mutex attendent tout ce temps : débit effondré, risque de blocage.", "Aucun : un mutex ne peut pas être tenu pendant un appel système, il est relâché automatiquement.", "Le message risque d’être envoyé deux fois, car le mutex empêche l’accusé de réception."], 0,
    "On copie la donnée sous verrou, on relâche, puis on fait l’opération lente hors verrou.", ["Section critique courte", "Pas d’E/S sous verrou"], level=3),
]),
unit("conc-sync", "Attendre et se coordonner", "condition_variable, file protégée, deadlock.", [
  T("Attendre sans tourner en rond",
    "std::condition_variable permet à un thread de dormir jusqu’à ce qu’une condition soit vraie. Il faut un std::unique_lock (pas lock_guard) car wait() relâche le verrou pendant l’attente et le reprend au réveil.",
    "Toujours attendre avec un prédicat : cv.wait(lock, [&]{ return !file.empty() || stop; }); — il protège contre les réveils intempestifs et contre une notification envoyée avant l’attente.",
    code="std::unique_lock<std::mutex> lk(m);\ncv.wait(lk, [&]{ return !q.empty() || stop; });\nif (stop && q.empty()) return;\nauto msg = std::move(q.front()); q.pop();"),
  T("Producteur / consommateur et backpressure",
    "Un producteur dépose, un consommateur retire. Si le producteur va plus vite, une file non bornée grossit sans fin (mémoire).",
    "File bornée : quand elle est pleine, il faut choisir — bloquer le producteur, rejeter le nouveau message, écraser le plus ancien, ou ne garder que le dernier état par clé (coalescence). Chaque stratégie perd quelque chose : c’est la backpressure."),
  T("Deadlock",
    "Thread 1 prend A puis attend B ; thread 2 prend B puis attend A : blocage définitif.",
    "Remèdes : toujours prendre les verrous dans le même ordre ; std::scoped_lock lk(a, b); qui les prend ensemble sans interblocage ; ne jamais appeler du code inconnu (callback) en tenant un verrou."),
  C("Pourquoi passer un prédicat à condition_variable::wait ?",
    ["Pour revérifier la condition à chaque réveil, y compris un réveil intempestif.", "Pour que la notification soit mémorisée si personne n’attend encore.", "Pour pouvoir se passer du mutex autour de la file partagée."], 0,
    "Sans prédicat, un réveil intempestif ou une notification déjà passée cassent l’attente."),
], [
  Q("c-sy-unique", "Concurrence", "concurrency", "unique_lock ou lock_guard", "Pourquoi condition_variable::wait exige-t-il un std::unique_lock et pas un std::lock_guard ?",
    ["wait doit relâcher puis reprendre le verrou, ce que seul unique_lock permet.", "lock_guard n’est pas compatible avec std::mutex, seulement avec recursive_mutex.", "unique_lock est plus rapide, et wait est souvent appelé dans des boucles serrées."], 0,
    "lock_guard ne peut pas être déverrouillé avant sa destruction ; unique_lock offre unlock()/lock().", ["wait relâche le verrou", "unique_lock"], level=1),
  Q("c-sy-deadlock", "Concurrence", "concurrency", "Éviter l’interblocage", "Une fonction doit verrouiller deux mutex a et b. Quelle écriture évite le deadlock même si un autre code les prend dans l’ordre inverse ?",
    ["std::scoped_lock lk(a, b); qui les acquiert ensemble avec un algorithme sans interblocage.", "std::lock_guard g1(a); std::lock_guard g2(b); dans cet ordre exact, partout.", "Deux std::unique_lock créés dans n’importe quel ordre, puis relâchés au plus vite."], 0,
    "scoped_lock utilise std::lock. Un ordre global fixe fonctionne aussi, mais seulement si TOUT le code le respecte.", ["scoped_lock", "Ordre global"]),
  Q("c-sy-bounded", "Concurrence", "concurrency", "File bornée pleine", "Une file de positions (un état par véhicule) est pleine car le client est lent. Quelle stratégie convient le mieux ?",
    ["Ne garder que la dernière position de chaque véhicule : on perd des états intermédiaires sans importance.", "Bloquer le thread de réception DDS jusqu’à ce que le client rattrape son retard.", "Agrandir la file sans limite : la mémoire est grande et rien n’est perdu."], 0,
    "Pour un état, la coalescence par clé est naturelle. Pour des commandes, on ne peut pas écraser : il faut rejeter ou ralentir explicitement.", ["Coalescence par clé", "Selon le type de donnée"], level=3),
  Q("c-sy-callback-lock", "Concurrence", "concurrency", "Callback sous verrou", "Une classe appelle les callbacks de ses abonnés en tenant son mutex interne. Quel risque principal ?",
    ["Un callback qui rappelle la classe (ou prend un autre verrou) peut provoquer un deadlock.", "Les callbacks s’exécutent plus vite, car ils n’ont plus besoin de verrouiller.", "Les callbacks ne peuvent pas lancer d’exception tant que le mutex est tenu."], 0,
    "Copier la liste des abonnés sous verrou, relâcher, puis appeler.", ["Ne pas appeler de code inconnu sous verrou"], level=3),
  Q("c-sy-notify", "Concurrence", "concurrency", "Notification perdue ?", "Le producteur fait push puis notify_one() avant que le consommateur n’ait commencé à attendre. Avec wait(lk, prédicat), que se passe-t-il ?",
    ["Le prédicat est déjà vrai : wait retourne immédiatement, rien n’est perdu.", "La notification est perdue : le consommateur dort jusqu’à la notification suivante.", "wait lève une exception, car la notification est arrivée trop tôt."], 0,
    "Le prédicat est vérifié AVANT de dormir. Sans prédicat, la notification serait perdue.", ["Prédicat vérifié d’abord"]),
]),
]})

# =====================================================================================
M = "DDS"
SRC_DDS = "https://www.omg.org/spec/DDS/"
HD = "Norme DDS (OMG) ; certains détails varient selon l’implémentation (Fast DDS, Cyclone DDS, RTI Connext)."
COURSES.append({"id": "dds", "title": M, "icon": "📡", "units": [
unit("dds-basics", "Les briques de DDS", "Publication / abonnement centré sur les données.", [
  T("L’idée",
    "DDS (Data Distribution Service, norme OMG) est un middleware de publication / abonnement CENTRÉ SUR LES DONNÉES : les applications lisent et écrivent des données typées sur des topics, sans se connaître et sans serveur central (pas de broker).",
    "Le protocole réseau standard est DDSI-RTPS : deux implémentations différentes (Fast DDS, Cyclone DDS, RTI…) peuvent communiquer."),
  T("Les entités",
    "Domain : un numéro qui isole les systèmes (deux domaines ne se voient pas). DomainParticipant : la présence d’une application dans un domaine ; il crée tout le reste.",
    "Topic : un nom + un type. Publisher / DataWriter : écrivent. Subscriber / DataReader : reçoivent. Le type est décrit en IDL ; un générateur (fastddsgen, idlc…) produit le code de sérialisation (CDR)."),
  T("La découverte",
    "Chaque participant s’annonce (par défaut en multicast UDP) : c’est la découverte des participants (SPDP), puis des writers et readers (SEDP).",
    "Un DataWriter et un DataReader sont associés (matched) s’ils ont le même domaine, le même nom de topic, des types compatibles et des QoS compatibles. Une donnée écrite avant l’association peut ne jamais arriver."),
  C("Qu’est-ce qui distingue DDS de MQTT ?",
    ["DDS échange de pair à pair, sans broker central ; MQTT passe toujours par un broker.", "DDS passe par un serveur central ; MQTT relie directement les applications.", "DDS ne fonctionne qu’en TCP alors que MQTT utilise UDP."], 0,
    "MQTT : client ↔ broker (TCP). DDS : participants découverts dynamiquement, RTPS (UDP par défaut)."),
], [
  Q("c-dds-domain", M, "dds-model", "Deux domaines", "Un publisher est sur le domaine 0, un subscriber sur le domaine 1, même topic. Que reçoit le subscriber ?",
    ["Rien : les domaines sont isolés, la découverte ne les associe jamais.", "Tout, avec un léger retard dû au routage entre domaines.", "Seulement les données publiées en RELIABLE, qui traversent les domaines."], 0,
    "Le domaine isole les systèmes (ports et découverte distincts).", ["Isolation par domaine"], level=1, hypothesis=HD, source=SRC_DDS),
  Q("c-dds-entities", M, "dds-model", "Qui écrit ?", "Quelle entité DDS envoie effectivement des échantillons sur un topic ?",
    ["Le DataWriter, créé par un Publisher pour un topic donné.", "Le Topic, qui diffuse lui-même les données à tous les abonnés.", "Le DomainParticipant, qui regroupe toutes les écritures du processus."], 0,
    "Topic = nom + type ; Publisher = regroupement ; DataWriter = écrit les échantillons.", ["DataWriter"], level=1, hypothesis=HD),
  Q("c-dds-rtps", M, "dds-model", "Interopérabilité", "Pourquoi une application Fast DDS peut-elle échanger avec une application Cyclone DDS ?",
    ["Les deux implémentent le protocole réseau standard DDSI-RTPS et le format CDR.", "Elles partagent la même bibliothèque interne, distribuée par l’OMG.", "Elles passent par un broker commun qui traduit les messages."], 0,
    "RTPS est le protocole « wire » standardisé ; il faut aussi le même topic, des types compatibles et des QoS compatibles.", ["DDSI-RTPS", "CDR"], hypothesis=HD),
  Q("c-dds-idl", M, "dds-model", "Rôle de l’IDL", "À quoi sert le fichier IDL dans un projet DDS ?",
    ["Décrire les types échangés, indépendamment du langage ; un outil en génère le code.", "Configurer les QoS de chaque topic, comme un fichier de profils XML.", "Lister les adresses IP des participants pour la découverte."], 0,
    "IDL = contrat de données. fastddsgen / idlc génèrent les classes et la sérialisation.", ["Contrat de données", "Génération de code"], level=1, hypothesis=HD),
  Q("c-dds-late-write", M, "dds-qos", "Écrire trop tôt", "Un programme crée un DataWriter VOLATILE et écrit immédiatement une commande, puis se termine. Le lecteur ne reçoit rien. Pourquoi ?",
    ["L’écriture a eu lieu avant l’association : en VOLATILE, rien n’est rejoué au lecteur.", "Les commandes doivent être envoyées en BEST_EFFORT pour partir sans attendre.", "Un DataWriter ne peut pas écrire tant que le topic n’a pas d’instance."], 0,
    "La découverte prend du temps. Attendre que matched > 0 (ou utiliser une durabilité adaptée), et laisser le temps de livrer avant de détruire le writer.", ["Découverte asynchrone", "Attendre matched"], level=3, hypothesis=HD),
]),
unit("dds-instances", "Instances, échantillons, cycle de vie", "Clés, take / read, dispose.", [
  T("Clé, instance, échantillon",
    "Un champ marqué @key identifie à QUOI se rapporte une donnée. Toutes les données ayant la même valeur de clé forment une INSTANCE (un véhicule, un capteur). Chaque publication est un ÉCHANTILLON (sample) de cette instance.",
    "Les QoS d’historique se comptent PAR INSTANCE : KEEP_LAST 1 = la dernière valeur de chaque véhicule."),
  T("Lire les données",
    "take() retire les échantillons du cache du DataReader ; read() les laisse (on peut les relire). Chaque échantillon s’accompagne d’un SampleInfo : valid_data, état de l’instance, horodatage source…",
    "Un échantillon avec valid_data = false ne porte pas de données : il signale un changement d’état de l’instance."),
  T("Fin de vie d’une instance",
    "dispose() : l’entité n’existe plus (ex. véhicule détruit) → état NOT_ALIVE_DISPOSED. unregister / disparition de tous les writers → NOT_ALIVE_NO_WRITERS.",
    "Une passerelle doit transmettre ces fins de vie aux clients, sinon l’entité reste affichée pour toujours."),
  C("5 véhicules publient leur position 10 fois par seconde pendant une minute (clé = id du véhicule). Combien d’instances ?",
    ["5, une par valeur de clé.", "3 000, une par publication.", "1, une seule par topic."], 0, "Les 3 000 publications sont des échantillons répartis sur 5 instances."),
], [
  Q("c-in-take", M, "dds-model", "take ou read", "Quelle différence entre take() et read() sur un DataReader ?",
    ["take retire les échantillons du cache du lecteur ; read les y laisse pour une relecture.", "take attend qu’une donnée arrive ; read retourne immédiatement même sans donnée.", "take lit tous les topics du participant ; read un seul topic."], 0,
    "Les deux sont non bloquants ; la différence est le retrait du cache.", ["take retire", "read laisse"], level=1, hypothesis=HD),
  Q("c-in-valid", M, "dds-model", "valid_data = false", "Dans un callback, SampleInfo::valid_data vaut false. Que faut-il faire ?",
    ["Ne pas lire les champs : l’échantillon signale un changement d’état de l’instance.", "Relire l’échantillon avec read(), il sera valide au deuxième essai.", "Le traiter normalement : valid_data ne concerne que les types sans clé."], 0,
    "Typiquement un dispose ou une perte de writers : regarder instance_state.", ["Pas de données", "instance_state"], hypothesis=HD),
  Q("c-in-dispose", M, "dds-model", "Véhicule détruit", "Un véhicule est détruit dans la simulation. Comment le simulateur doit-il le signaler en DDS ?",
    ["Appeler dispose() sur l’instance : les lecteurs la voient passer à NOT_ALIVE_DISPOSED.", "Publier un dernier échantillon dont toutes les valeurs valent zéro.", "Détruire le DataWriter, ce qui supprime toutes ses instances proprement."], 0,
    "dispose est le signal sémantique « n’existe plus ». Détruire le writer donne NOT_ALIVE_NO_WRITERS pour toutes ses instances, ce qui n’a pas le même sens.", ["dispose", "NOT_ALIVE_DISPOSED"], hypothesis=HD),
  Q("c-in-history", M, "dds-qos", "Historique par instance", "KEEP_LAST 1 sur un topic à 5 instances : combien d’échantillons le writer conserve-t-il au plus ?",
    ["5 : le dernier de chaque instance.", "1 : le dernier échantillon publié, toutes instances confondues.", "Aucun : KEEP_LAST ne concerne que le lecteur."], 0,
    "La profondeur s’applique par instance (dans les limites de ressources).", ["Par instance"], hypothesis=HD),
  Q("c-in-waitset", M, "dds-model", "Listener ou WaitSet", "Pourquoi utiliser un WaitSet plutôt qu’un listener ?",
    ["Le traitement se fait dans MON thread, qui attend des conditions ; pas dans un thread du middleware.", "Le WaitSet reçoit les données plus tôt, car il contourne le cache du lecteur.", "Un listener ne peut surveiller qu’un seul topic, un WaitSet plusieurs participants."], 0,
    "Listener = callback dans un thread interne (doit être court). WaitSet = attente explicite dans un thread applicatif.", ["Thread applicatif", "Contrôle du traitement"], level=3, hypothesis=HD),
]),
unit("dds-qos", "QoS : fiabilité, durabilité, historique", "Les réglages qui décident ce qui arrive.", [
  T("Fiabilité et historique",
    "RELIABLE : les pertes sont détectées et renvoyées. BEST_EFFORT : envoyé une fois, tant pis si c’est perdu (bien pour des mises à jour très fréquentes).",
    "KEEP_LAST n : garder les n derniers échantillons PAR INSTANCE. KEEP_ALL : tout garder jusqu’à livraison (avec des limites de ressources ; quand elles sont atteintes, write() peut bloquer puis échouer)."),
  T("Durabilité",
    "VOLATILE : un lecteur qui arrive en retard ne reçoit rien d’antérieur. TRANSIENT_LOCAL : le writer garde son historique et le rejoue aux nouveaux lecteurs, tant qu’il est vivant.",
    "TRANSIENT et PERSISTENT : les données survivent au writer (service de durabilité, stockage). Elles sont définies par la norme mais leur prise en charge dépend de l’implémentation."),
  W("qosLab", "Associe un writer et un reader", "Change les QoS offertes et demandées, et le moment d’arrivée du lecteur. Observe l’association et les échantillons reçus."),
  T("Règle de compatibilité",
    "Pour les QoS « requested / offered » (RxO) : ce que le lecteur DEMANDE doit être ≤ ce que le writer OFFRE. Reader RELIABLE + writer BEST_EFFORT : pas d’association, et souvent aucun message d’erreur visible. Réflexe : vérifier le compteur matched."),
  C("Un état « statut » doit être disponible pour un écran allumé en retard. Quel couple choisir ?",
    ["TRANSIENT_LOCAL + KEEP_LAST 1, des deux côtés.", "VOLATILE + KEEP_ALL, des deux côtés.", "BEST_EFFORT + KEEP_LAST 1, durabilité par défaut."], 0, "La durabilité décide du rejeu ; l’historique décide de ce qui est gardé."),
], [
  Q("c-qos-rxo", M, "dds-qos", "Demandé ≤ offert", "Writer TRANSIENT_LOCAL, reader VOLATILE : sont-ils associés ?",
    ["Oui : le lecteur demande moins que ce qui est offert ; il ne recevra simplement pas l’historique.", "Non : les durabilités doivent être strictement identiques des deux côtés.", "Oui, et le lecteur reçoit quand même l’historique, car le writer le rejoue."], 0,
    "RxO : VOLATILE ≤ TRANSIENT_LOCAL. Le rejeu n’a lieu que si le lecteur le demande aussi.", ["Compatible", "Pas de rejeu"], hypothesis=HD),
  Q("c-qos-besteffort", M, "dds-qos", "Quand BEST_EFFORT", "Pour quelles données BEST_EFFORT est-il le plus adapté ?",
    ["Des positions publiées à haute fréquence : la suivante remplace vite une valeur perdue.", "Des commandes d’arrêt d’urgence, pour qu’elles partent sans attendre d’accusé.", "Des alertes rares, pour réduire la charge réseau au minimum."], 0,
    "Une perte ponctuelle n’a pas d’importance si la donnée est vite remplacée. Commandes et alertes : RELIABLE.", ["Données vite remplacées"], level=1, hypothesis=HD),
  Q("c-qos-keepall", M, "dds-qos", "KEEP_ALL et lecteur lent", "Writer RELIABLE + KEEP_ALL, un lecteur ne suit plus. Que peut-il arriver au writer ?",
    ["Ses ressources se remplissent : write() bloque puis peut échouer (timeout).", "Rien : KEEP_ALL supprime automatiquement les échantillons déjà envoyés une fois.", "Le writer passe en BEST_EFFORT tout seul pour ne pas ralentir."], 0,
    "KEEP_ALL + RELIABLE : le writer doit garder les échantillons non acquittés. C’est de la backpressure jusqu’à l’application.", ["Blocage du write", "Limites de ressources"], level=3, hypothesis=HD),
  Q("c-qos-transient", M, "dds-qos", "TRANSIENT_LOCAL et writer mort", "Le writer TRANSIENT_LOCAL s’arrête, puis un nouveau lecteur arrive. Reçoit-il l’historique ?",
    ["Non : l’historique vivait dans le writer, qui n’existe plus.", "Oui : le domaine garde l’historique tant qu’un participant est vivant.", "Oui, si le lecteur est en RELIABLE, car la retransmission le reconstruit."], 0,
    "Pour survivre au writer : TRANSIENT ou PERSISTENT (service de durabilité), selon l’implémentation.", ["Lié à la vie du writer", "TRANSIENT / PERSISTENT"], hypothesis=HD),
  Q("c-qos-debug", M, "dds-qos", "Ils ne se parlent pas", "Deux applications sur le même domaine et le même topic n’échangent rien. Quel est le premier réflexe ?",
    ["Vérifier le compteur matched et les QoS demandées / offertes des deux côtés.", "Passer les deux applications en BEST_EFFORT pour supprimer les accusés.", "Augmenter la profondeur de l’historique, car les données sont écrasées."], 0,
    "Cause n°1 : QoS incompatibles ; ensuite types différents, nom de topic, réseau / multicast.", ["matched", "RxO"], level=1, hypothesis=HD),
]),
unit("dds-qos2", "QoS avancées", "Deadline, liveliness, lifespan, ressources.", [
  T("Le temps",
    "DEADLINE : période maximale entre deux mises à jour d’une instance. Le lecteur est prévenu si elle est dépassée (donnée périmée). Compatibilité : période offerte ≤ période demandée.",
    "LIFESPAN : durée de validité d’un échantillon ; passé ce délai, il est retiré des caches.",
    "LIVELINESS : comment savoir qu’un writer est toujours vivant (AUTOMATIC, MANUAL_BY_PARTICIPANT, MANUAL_BY_TOPIC) et en combien de temps on le déclare perdu (lease duration)."),
  T("Les ressources",
    "RESOURCE_LIMITS : max_samples, max_instances, max_samples_per_instance. Elles bornent la mémoire. Avec KEEP_ALL, atteindre une limite bloque le writer ou fait rejeter des données.",
    "Bien choisir ses QoS, c’est partir du BESOIN MÉTIER : une position (fréquente, remplaçable), une commande (rare, critique), une alerte (à ne pas perdre), un statut (à rejouer)."),
  C("Un écran doit griser un capteur qui n’a rien envoyé depuis 2 s. Quelle QoS utiliser ?",
    ["DEADLINE de 2 s côté lecteur : il est notifié quand le délai est dépassé.", "LIFESPAN de 2 s côté writer : les échantillons arrivent plus vite.", "HISTORY KEEP_LAST 2 : le lecteur garde les deux dernières secondes."], 0, "DEADLINE détecte l’absence de mise à jour ; LIFESPAN expire les données."),
], [
  Q("c-q2-deadline", M, "dds-qos", "Compatibilité DEADLINE", "Le lecteur demande une DEADLINE de 100 ms ; le writer offre 500 ms. Associés ?",
    ["Non : le writer promet une mise à jour moins fréquente que ce que demande le lecteur.", "Oui : la plus grande des deux périodes est appliquée aux deux côtés.", "Oui : DEADLINE n’intervient pas dans la compatibilité, seulement dans les notifications."], 0,
    "RxO : période offerte ≤ période demandée. 500 ms > 100 ms → incompatible.", ["Offert ≤ demandé"], level=3, hypothesis=HD),
  Q("c-q2-lifespan", M, "dds-qos", "LIFESPAN", "À quoi sert la QoS LIFESPAN ?",
    ["À retirer un échantillon des caches quand il est trop vieux pour être utile.", "À déclarer un writer mort s’il n’a rien publié depuis ce délai.", "À fixer la durée de vie du DataReader après la fin du writer."], 0,
    "LIFESPAN = validité des données. La perte d’un writer relève de LIVELINESS.", ["Validité des données"], hypothesis=HD),
  Q("c-q2-liveliness", M, "dds-qos", "Writer planté", "Comment un lecteur peut-il détecter qu’un writer a planté, même si ce writer publiait rarement ?",
    ["Avec la QoS LIVELINESS et une lease duration : sans signe de vie, le writer est déclaré perdu.", "Avec DEADLINE, qui détruit automatiquement les writers silencieux.", "Avec RELIABLE, dont les accusés de réception échouent quand le writer meurt."], 0,
    "LIVELINESS (AUTOMATIC : le middleware envoie des battements de cœur).", ["LIVELINESS", "lease duration"], hypothesis=HD),
  Q("c-q2-choose", M, "dds-qos", "Choisir pour une commande", "Quelle combinaison convient à un topic de commandes ponctuelles et rares ?",
    ["RELIABLE, VOLATILE, KEEP_LAST petit : livrée de façon fiable, jamais rejouée à un nouvel arrivant.", "BEST_EFFORT, TRANSIENT_LOCAL, KEEP_LAST 1 : rapide, et rejouée à qui arrive.", "RELIABLE, TRANSIENT_LOCAL, KEEP_ALL : toutes les commandes rejouées à chaque démarrage."], 0,
    "Rejouer une commande à un récepteur qui redémarre la ferait ré-exécuter hors contexte.", ["Commande = événement"], level=3, hypothesis=HD),
  Q("c-q2-limits", M, "dds-qos", "Borner la mémoire", "Quelle QoS borne la mémoire utilisée par un lecteur qui suit des milliers d’instances ?",
    ["RESOURCE_LIMITS (max_samples, max_instances, max_samples_per_instance).", "DURABILITY, en passant de TRANSIENT_LOCAL à VOLATILE.", "OWNERSHIP, qui limite le nombre de writers par instance."], 0,
    "RESOURCE_LIMITS fixe les plafonds ; HISTORY fixe ce qui est gardé par instance.", ["RESOURCE_LIMITS"], level=1, hypothesis=HD),
]),
]})

# =====================================================================================
M = "Réseau et binaire"
COURSES.append({"id": "net", "title": M, "icon": "🌐", "units": [
unit("net-tcpudp", "TCP et UDP", "Flux fiable ou datagrammes rapides.", [
  T("Deux transports",
    "TCP : connexion, flux d’octets ORDONNÉ et FIABLE (retransmissions), contrôle de flux et de congestion. Une perte retarde tout ce qui suit (blocage en tête de file).",
    "UDP : datagrammes indépendants, sans connexion ; ni fiabilité ni ordre, mais les frontières de chaque message sont préservées. Permet le multicast (un envoi, plusieurs récepteurs). DDS / RTPS utilise UDP par défaut et ajoute sa propre fiabilité."),
  W("tcpUdp", "Envoie des messages", "Règle le taux de perte et compare ce qui arrive en TCP et en UDP."),
  T("Le piège du flux TCP",
    "Deux send() de 100 octets ne donnent pas forcément deux recv() de 100 octets : TCP ne connaît pas vos messages. Il faut un découpage applicatif (framing) : préfixe de longueur, délimiteur, ou protocole au-dessus (HTTP, WebSocket).",
    code="// lecture d’un message préfixé par sa longueur\nuint32_t len = lire_exactement(4);   // boucle sur recv\nauto corps = lire_exactement(ntohl(len));"),
  C("Pourquoi faut-il un « framing » sur TCP ?",
    ["TCP transporte un flux d’octets : les limites des envois ne sont pas conservées.", "TCP perd parfois des octets, le framing permet de les retrouver.", "TCP mélange l’ordre des octets, le framing les remet dans l’ordre."], 0, "TCP est fiable et ordonné, mais ne connaît pas la notion de message."),
], [
  Q("c-net-hol", M, "network", "Blocage en tête de file", "Sur une connexion TCP, le paquet n° 3 est perdu. Que se passe-t-il pour les paquets 4 à 10 déjà arrivés ?",
    ["Ils attendent : l’application ne les reçoit qu’après la retransmission du n° 3.", "Ils sont livrés tout de suite ; le n° 3 sera inséré plus tard à sa place.", "Ils sont jetés et renvoyés avec le n° 3, car l’ordre est rompu."], 0,
    "TCP livre un flux ordonné : une perte retarde tout ce qui suit (head-of-line blocking).", ["Ordre garanti", "Retard"], hypothesis=None),
  Q("c-net-udp-boundary", M, "network", "Frontières UDP", "Un émetteur envoie deux datagrammes UDP de 100 octets. Si les deux arrivent, que lit le récepteur ?",
    ["Deux messages distincts de 100 octets : UDP préserve les frontières.", "Un flux de 200 octets qu’il faut redécouper, comme en TCP.", "Un seul message : le système fusionne les datagrammes proches."], 0,
    "Chaque recvfrom rend un datagramme entier (ou rien).", ["Frontières préservées"], level=1),
  Q("c-net-multicast", M, "network", "Multicast", "Pourquoi le multicast UDP est-il utile en simulation distribuée ?",
    ["Un seul envoi atteint tous les abonnés du groupe, sans connaître leurs adresses.", "Il garantit que chaque abonné reçoit les messages dans le même ordre.", "Il chiffre les messages pour que seuls les membres du groupe les lisent."], 0,
    "Multicast = diffusion à un groupe ; ni fiabilité ni ordre en plus. Souvent filtré hors du réseau local.", ["Un envoi, plusieurs récepteurs"], level=1),
  Q("c-net-port", M, "network", "Adresse et port", "Que désigne le port dans une adresse 192.168.1.20:7400 ?",
    ["L’application (le socket) destinataire sur cette machine.", "Le câble réseau ou la carte réseau à utiliser.", "Le numéro de session TCP, différent à chaque connexion."], 0,
    "L’IP désigne la machine, le port le service / socket.", ["IP = machine", "Port = service"], level=1),
  Q("c-net-choose", M, "network", "Choisir le transport", "Une télémétrie à 100 Hz où seule la valeur la plus récente compte. Quel transport ?",
    ["UDP (ou une QoS BEST_EFFORT) : attendre une retransmission retarderait des valeurs déjà périmées.", "TCP : chaque valeur doit arriver, sinon l’affichage serait faux.", "TCP avec un délai plus long, pour regrouper les valeurs en gros paquets."], 0,
    "Pour de l’état fréquent, la fraîcheur prime sur l’exhaustivité.", ["Fraîcheur > exhaustivité"]),
]),
unit("net-binary", "Bits, octets, endianness", "Lire et écrire des données binaires.", [
  T("Bits et entiers",
    "Un octet = 8 bits, 0 à 255 en non signé. Types de taille fixe : uint8_t, int16_t, uint32_t… Les entiers signés utilisent le complément à deux (C++20 l’impose).",
    "Débordement : en NON signé, le calcul reboucle modulo 2^n (défini). En SIGNÉ, le débordement est un comportement INDÉFINI.",
    "Opérations : & (masquer), | (activer), ^ (basculer), ~ (inverser), << >> (décaler). Désactiver le bit 3 : flags &= ~(1u << 3)."),
  W("bytesLab", "Regarde les octets", "Change la valeur, le type et l’ordre des octets ; passe au maximum puis fais +1."),
  T("Endianness et sérialisation",
    "Big-endian : octet de poids fort en premier (« ordre réseau » de la plupart des protocoles, dont DIS). Little-endian : poids faible en premier (x86, ARM courant). htons / ntohl convertissent.",
    "Ne jamais envoyer une struct avec memcpy : padding (alignement), endianness et tailles diffèrent selon la machine. On sérialise champ par champ, dans un ordre et un format définis (ou on utilise CDR, Protobuf, JSON…)."),
  C("Les octets 0x01 0x00 représentent un uint16_t big-endian. Quelle valeur ?",
    ["256", "1", "16"], 0, "0x0100 = 256. En little-endian, ce serait 1."),
], [
  Q("c-bin-be", M, "bits", "Lire un uint32 big-endian", "Les octets reçus sont 00 00 01 2C (big-endian). Quelle valeur ?",
    ["300", "738 263 040", "44"], 0, "0x0000012C = 256 + 44 = 300.", ["0x12C = 300"], level=1),
  Q("c-bin-signed", M, "bits", "Débordement signé", "int x = INT_MAX; x = x + 1; Que garantit le C++ ?",
    ["Rien : le débordement d’un entier signé est un comportement indéfini.", "x vaut INT_MIN, car les entiers signés rebouclent en complément à deux.", "x reste à INT_MAX, car l’addition sature à la valeur maximale."], 0,
    "C++20 impose le complément à deux pour la représentation, mais le débordement arithmétique signé reste indéfini. En non signé, il reboucle (défini).", ["Signé : indéfini", "Non signé : modulo"]),
  Q("c-bin-mask", M, "bits", "Tester un drapeau", "Comment tester si le bit 5 de flags est à 1 ?",
    ["(flags >> 5) & 1u, ou flags & (1u << 5) différent de 0.", "flags | (1u << 5) différent de 0, car OR conserve le bit testé.", "flags ^ (1u << 5) égal à 0, car XOR annule un bit à 1."], 0,
    "AND avec un masque isole le bit.", ["Masque AND"], level=1),
  Q("c-bin-padding", M, "serialization", "sizeof d’une struct", "struct S { uint8_t a; uint32_t b; }; Sur une plateforme courante, pourquoi sizeof(S) vaut-il souvent 8 et pas 5 ?",
    ["Le compilateur insère 3 octets de remplissage pour aligner b sur 4 octets.", "uint8_t occupe en réalité 4 octets sur les processeurs 32 et 64 bits.", "sizeof ajoute toujours 3 octets d’en-tête aux structures."], 0,
    "Padding d’alignement : une raison de ne pas envoyer une struct brute sur le réseau.", ["Alignement", "Padding"]),
  Q("c-bin-memcpy", M, "serialization", "Envoyer une struct", "Pourquoi éviter send(sock, &s, sizeof(s)) pour transmettre une struct à une autre machine ?",
    ["Padding, endianness et tailles de types peuvent différer : le récepteur lirait n’importe quoi.", "send refuse les adresses de structures, il n’accepte que des tableaux de char.", "La struct est copiée deux fois, ce qui double la taille du message."], 0,
    "Sérialiser explicitement champ par champ dans un format défini.", ["Format défini", "Champ par champ"]),
]),
]})

# =====================================================================================
M = "Web et JavaScript"
COURSES.append({"id": "web", "title": M, "icon": "🖥️", "units": [
unit("web-browser", "Contraintes du navigateur et protocoles", "Pourquoi une passerelle DDS → Web est nécessaire.", [
  T("Ce qu’un navigateur ne peut pas faire",
    "Une page web n’a pas accès aux sockets TCP / UDP bruts : impossible de parler RTPS (UDP multicast) directement. Elle dispose de HTTP(S), WebSocket, Server-Sent Events, et des API plus récentes (WebTransport, WebRTC).",
    "Sécurité : politique de même origine (same-origin) ; CORS pour autoriser des appels HTTP vers une autre origine (en-têtes renvoyés par le SERVEUR) ; une page HTTPS ne peut pas ouvrir de ws:// non chiffré (contenu mixte) → wss://."),
  T("Les candidats",
    "REST / HTTP : requête-réponse, sans état ; le temps réel passe par du polling (interroger régulièrement) — on voit un état à un instant, on peut rater des événements.",
    "WebSocket : connexion persistante bidirectionnelle, ouverte par une requête HTTP « Upgrade » (réponse 101), puis des trames texte ou binaires dans les deux sens.",
    "SSE : flux serveur → navigateur sur HTTP, texte, reconnexion automatique ; les commandes partent par des requêtes HTTP séparées."),
  T("Et aussi",
    "MQTT : publication / abonnement via un BROKER, QoS 0 / 1 / 2, messages retenus ; dans le navigateur, MQTT passe par WebSocket.",
    "gRPC-Web : appels de procédure typés (Protobuf), mais le navigateur ne fait que de l’unaire et du streaming serveur, et il faut un proxy (ex. Envoy) devant le serveur gRPC.",
    "Une passerelle DDS-Web traduit : abonnements DDS → messages vers les clients ; commandes des clients → publications DDS, après validation."),
  C("Pourquoi une page web ne peut-elle pas s’abonner directement à un topic DDS ?",
    ["Le navigateur n’offre pas de socket UDP brut : il ne peut pas parler RTPS.", "DDS exige une licence que les navigateurs n’ont pas.", "Le JavaScript ne sait pas manipuler de données binaires."], 0, "Il faut un intermédiaire qui parle RTPS d’un côté et un protocole web de l’autre."),
], [
  Q("c-web-ws-handshake", M, "web-protocols", "Ouverture d’un WebSocket", "Comment s’établit une connexion WebSocket ?",
    ["Par une requête HTTP avec l’en-tête Upgrade ; le serveur répond 101 Switching Protocols.", "Par une connexion UDP dédiée, ouverte sur un port négocié en HTTP.", "Par une requête POST répétée que le navigateur maintient ouverte en boucle."], 0,
    "Ensuite, des trames (texte, binaire, ping / pong, close) circulent sur la même connexion TCP.", ["Upgrade", "101"], level=1, source="https://www.rfc-editor.org/rfc/rfc6455"),
  Q("c-web-sse", M, "web-protocols", "Limite de SSE", "Quelle est la principale limite de Server-Sent Events pour une IHM qui envoie des commandes ?",
    ["Le flux va du serveur vers le navigateur seulement : les commandes passent par des requêtes HTTP séparées.", "SSE ne fonctionne qu’en HTTP non chiffré, ce qui interdit HTTPS.", "SSE ne peut transporter qu’un seul message par connexion."], 0,
    "SSE : unidirectionnel, texte, reconnexion automatique intégrée.", ["Unidirectionnel"], level=1),
  Q("c-web-cors", M, "web-protocols", "CORS", "Une page servie par https://ihm.local appelle https://passerelle.local/api. Qui doit autoriser l’appel pour que le navigateur l’accepte ?",
    ["Le serveur de la passerelle, via les en-têtes Access-Control-Allow-Origin.", "La page, en ajoutant un en-tête Origin: * dans sa requête.", "Personne : CORS ne concerne que les requêtes vers un autre port."], 0,
    "CORS est appliqué par le navigateur selon les en-têtes renvoyés par le serveur appelé.", ["Décidé par le serveur", "Appliqué par le navigateur"]),
  Q("c-web-mixed", M, "web-protocols", "Contenu mixte", "La page est servie en HTTPS et tente new WebSocket('ws://passerelle:8080'). Que se passe-t-il ?",
    ["Le navigateur bloque la connexion non chiffrée : il faut wss:// (TLS).", "La connexion s’ouvre, car WebSocket n’est pas concerné par HTTPS.", "Le navigateur convertit automatiquement ws:// en wss:// au même port."], 0,
    "Règle du contenu mixte : depuis HTTPS, pas de ressource active non chiffrée.", ["wss://", "TLS"]),
  Q("c-web-grpcweb", M, "web-protocols", "gRPC-Web", "Que faut-il savoir avant de choisir gRPC-Web pour la passerelle ?",
    ["Il faut un proxy devant le serveur, et le navigateur n’a pas de streaming client ni bidirectionnel.", "Il exige un navigateur particulier, car le JavaScript standard ne lit pas Protobuf.", "Il remplace TCP par UDP, ce qui le rend incompatible avec les pare-feu."], 0,
    "Unaire et streaming serveur : bien pour de la diffusion, moins pour des commandes en flux.", ["Proxy", "Pas de streaming client"], level=3),
  Q("c-web-mqtt", M, "web-protocols", "MQTT et DDS", "Quelle différence d’architecture entre MQTT et DDS ?",
    ["MQTT passe par un broker central ; DDS relie les participants directement.", "MQTT relie les clients directement ; DDS impose un serveur de découverte unique.", "MQTT est réservé au navigateur ; DDS est réservé aux systèmes embarqués."], 0,
    "MQTT : client-broker-client (TCP / WebSocket). DDS : pair à pair, découverte dynamique.", ["Broker", "Pair à pair"], level=1),
]),
unit("web-async", "JavaScript asynchrone", "Boucle d’événements, Promises, async / await.", [
  T("Un seul thread, une boucle",
    "Le JavaScript d’une page s’exécute sur un seul thread. Le code synchrone tourne jusqu’au bout ; ensuite la boucle d’événements prend : d’abord TOUTES les microtâches (réactions de Promises, suite d’un await), puis UNE tâche (timer, événement réseau, clic), et recommence.",
    "Conséquence : un calcul long bloque toute la page, y compris la réception des messages WebSocket."),
  W("eventLoop", "Exécute pas à pas", "Prédis l’ordre d’affichage, puis avance et regarde la pile, les microtâches et les tâches."),
  T("Promises et async / await",
    "Une Promise représente un résultat futur (en attente, tenue, rompue). Une fonction async renvoie toujours une Promise ; await suspend la fonction jusqu’au résultat sans bloquer le thread.",
    "Erreurs : avec await, un try / catch attrape le rejet. Sans await, un try / catch autour de l’appel ne voit rien : il faut .catch() sur la Promise.",
    code="async function envoyer(cmd) {\n  try {\n    await client.send(cmd);   // le rejet arrive ici\n  } catch (e) {\n    afficherErreur(e);\n  }\n}"),
  C("Ordre d’affichage : console.log('A'); setTimeout(()=>console.log('B'),0); Promise.resolve().then(()=>console.log('C')); console.log('D');",
    ["A, D, C, B", "A, B, C, D", "A, D, B, C"], 0, "Synchrone (A, D), puis microtâche (C), puis tâche (B)."),
], [
  Q("c-js-async-return", M, "js-async", "Ce que renvoie async", "async function f() { return 42; } — que renvoie f() ?",
    ["Une Promise qui sera tenue avec la valeur 42.", "Le nombre 42, directement et de façon synchrone.", "undefined, car une fonction async ne peut pas renvoyer de valeur."], 0,
    "Une fonction async renvoie toujours une Promise.", ["Toujours une Promise"], level=1),
  Q("c-js-block", M, "js-async", "Calcul long", "Un traitement synchrone de 2 secondes s’exécute dans la page. Que deviennent les messages WebSocket reçus pendant ce temps ?",
    ["Ils attendent : leurs événements ne seront traités qu’après la fin du calcul.", "Ils sont perdus, car le navigateur ferme la connexion inactive.", "Ils sont traités en parallèle sur un autre thread de la page."], 0,
    "Un seul thread : la boucle d’événements ne reprend qu’à la fin du code synchrone. Solution : découper, ou un Web Worker.", ["Thread unique", "Web Worker"]),
  Q("c-js-all", M, "js-async", "Promise.all", "await Promise.all([a(), b(), c()]) — b() est rejetée. Que se passe-t-il ?",
    ["Promise.all est rejetée dès ce rejet ; a et c continuent mais leurs résultats sont ignorés.", "Promise.all attend les trois, puis renvoie les deux résultats réussis.", "Les trois appels sont annulés automatiquement dès le premier rejet."], 0,
    "Promise.all échoue au premier rejet. Pour tout attendre : Promise.allSettled.", ["Échec rapide", "allSettled"]),
  Q("c-js-strict", M, "js-async", "Égalité", "Que vaut 0 == '' en JavaScript, et que faut-il utiliser ?",
    ["true, à cause des conversions implicites ; utiliser === qui compare sans conversion.", "false, car == compare d’abord les types comme en C++.", "Une erreur, car comparer un nombre et une chaîne est interdit."], 0,
    "== convertit ; === compare valeur ET type.", ["=== strict"], level=1),
  Q("c-js-json", M, "js-async", "Valider un message", "const msg = JSON.parse(data) as Commande; (TypeScript). Le message est-il validé ?",
    ["Non : as est effacé à la compilation ; il faut vérifier la forme à l’exécution.", "Oui : JSON.parse respecte le type indiqué et rejette les champs inattendus.", "Oui : TypeScript ajoute une vérification lors de la conversion as."], 0,
    "TypeScript vérifie le code, pas les données reçues. Parser vers unknown puis valider.", ["Vérification statique ≠ validation"]),
]),
]})

# =====================================================================================
M = "Simulation distribuée"
COURSES.append({"id": "sim", "title": M, "icon": "🛰️", "units": [
unit("sim-dis", "DIS", "Distributed Interactive Simulation (IEEE 1278).", [
  T("Le principe",
    "DIS (norme IEEE 1278.1 ; la version 7 date de 2012) fait coopérer des simulateurs en échangeant des PDU (Protocol Data Units) binaires, en big-endian, le plus souvent en UDP (broadcast ou multicast). Il n’y a pas de serveur central : chaque simulateur diffuse l’état de ses entités.",
    "Un en-tête commun indique la version du protocole, l’identifiant d’exercice, le type de PDU, l’horodatage et la longueur."),
  T("Entity State PDU",
    "Le PDU le plus courant décrit une entité : Entity ID (site, application, entité), Force ID (camp), Entity Type (kind, domain, country, category…), position en coordonnées géocentriques (ECEF, en double), vitesse, orientation (angles d’Euler), apparence (champ de bits), paramètres de dead reckoning, marquage.",
    "Dead reckoning : les récepteurs EXTRAPOLENT la position entre deux PDU. L’émetteur ne renvoie un PDU que si l’écart dépasse un seuil, ou à l’échéance d’un battement de cœur (heartbeat, typiquement quelques secondes) : cela économise le réseau."),
  C("Pourquoi le dead reckoning réduit-il le trafic DIS ?",
    ["Les récepteurs extrapolent la position ; l’émetteur ne publie que si l’écart dépasse un seuil.", "Il compresse les PDU, qui deviennent deux fois plus petits.", "Il regroupe toutes les entités d’un simulateur dans un seul PDU."], 0, "Moins de PDU pour un mouvement prévisible."),
], [
  Q("c-dis-transport", M, "simulation", "Transport DIS", "Comment les PDU DIS sont-ils généralement échangés ?",
    ["En UDP, souvent en broadcast ou multicast, sans serveur central.", "En TCP, via un serveur central qui redistribue l’état du monde.", "Par une RTI qui gère publication et abonnement, comme en HLA."], 0,
    "DIS : chaque simulateur diffuse ; la RTI est un concept HLA.", ["UDP", "Pas de serveur"], level=1),
  Q("c-dis-entityid", M, "simulation", "Identifier une entité", "Qu’est-ce qui identifie de façon unique une entité dans un exercice DIS ?",
    ["Le triplet Entity ID : site, application, entité.", "L’Entity Type : kind, domain, country, category.", "Le marquage, c’est-à-dire le nom affiché de l’entité."], 0,
    "L’Entity Type décrit la NATURE (char, avion…), pas l’identité.", ["site:application:entité"], level=1),
  Q("c-dis-endian", M, "simulation", "Ordre des octets", "Un PDU DIS est lu sur un PC x86 (little-endian). Que faut-il faire pour les champs numériques ?",
    ["Les convertir : DIS transmet en big-endian (ordre réseau).", "Rien : DIS utilise l’ordre natif de la machine émettrice.", "Seulement inverser les flottants, les entiers sont déjà corrects."], 0,
    "Tous les champs multi-octets sont en big-endian, entiers comme flottants.", ["Big-endian"]),
  Q("c-dis-coords", M, "simulation", "Coordonnées", "Dans quel repère l’Entity State PDU exprime-t-il la position ?",
    ["En coordonnées géocentriques cartésiennes (ECEF), en mètres, en double précision.", "En latitude, longitude et altitude, en degrés et en mètres.", "Dans un repère local propre à chaque simulateur, en mètres."], 0,
    "Un repère commun à tous ; chaque simulateur convertit vers son repère interne.", ["ECEF"]),
  Q("c-dis-heartbeat", M, "simulation", "Entité immobile", "Une entité ne bouge pas. Pourquoi l’émetteur continue-t-il à envoyer des Entity State PDU de temps en temps ?",
    ["Pour signaler qu’elle existe toujours (heartbeat) ; sans PDU pendant un délai, les autres la retirent.", "Pour corriger l’erreur du dead reckoning, qui dérive même à vitesse nulle.", "Parce que la norme impose une fréquence fixe pour tous les PDU."], 0,
    "Le battement de cœur maintient l’entité vivante chez les récepteurs (et rattrape les nouveaux arrivants).", ["Heartbeat", "Timeout"], level=3),
]),
unit("sim-hla", "HLA", "High Level Architecture (IEEE 1516).", [
  T("Fédération et RTI",
    "HLA (norme IEEE 1516) organise des simulateurs — les FÉDÉRÉS — en une FÉDÉRATION. Ils ne communiquent pas directement : ils passent par la RTI (Run-Time Infrastructure), un logiciel qui fournit des services standardisés.",
    "Le FOM (Federation Object Model) décrit ce qui est partagé : classes d’objets et leurs attributs, classes d’interactions et leurs paramètres (format OMT). Chaque fédéré a aussi un SOM qui décrit ce qu’il sait faire."),
  T("Les services de la RTI",
    "Gestion de la fédération (créer, rejoindre, quitter), des déclarations (publier / s’abonner à des classes), des objets (enregistrer, mettre à jour, refléter les attributs ; envoyer / recevoir des interactions), de la propriété des attributs, du TEMPS (avance coordonnée du temps logique), et de la distribution des données.",
    "La gestion du temps est un point fort de HLA : des simulations peuvent avancer de façon synchronisée, ce que ni DIS ni DDS ne proposent nativement."),
  T("DIS, HLA, DDS",
    "DIS : PDU fixes, diffusion UDP, temps réel, pas d’infrastructure. HLA : modèle d’objets configurable (FOM), RTI, gestion du temps. DDS : middleware générique centré données, QoS riches, sans broker.",
    "Une passerelle DIS ↔ HLA s’appuie souvent sur le RPR FOM, qui reprend les notions des PDU DIS en classes HLA. Toute passerelle doit faire correspondre identités, unités, repères et sémantique temporelle."),
  C("Quel service distingue le plus HLA de DIS et DDS ?",
    ["La gestion du temps logique coordonnée entre les fédérés.", "La diffusion en multicast UDP des mises à jour.", "L’identification des entités par site, application, entité."], 0, "Time management : l’avance du temps est coordonnée par la RTI."),
], [
  Q("c-hla-rti", M, "simulation", "Rôle de la RTI", "Que fait la RTI dans une fédération HLA ?",
    ["Elle fournit les services (publication, mises à jour, temps…) par lesquels passent les fédérés.", "Elle est un simulateur maître qui calcule l’état de toutes les entités.", "Elle convertit les PDU DIS reçus en objets du FOM, et rien d’autre."], 0,
    "Les fédérés n’échangent pas directement : tout passe par les services de la RTI.", ["Services standardisés"], level=1),
  Q("c-hla-fom", M, "simulation", "FOM et SOM", "Quelle différence entre FOM et SOM ?",
    ["Le FOM décrit ce que partage la fédération ; le SOM ce qu’un fédéré sait publier et recevoir.", "Le FOM est le format binaire des messages ; le SOM leur ordre de priorité.", "Le FOM concerne les objets ; le SOM concerne uniquement les interactions."], 0,
    "FOM = modèle commun de la fédération ; SOM = capacités d’un simulateur. Tous deux au format OMT.", ["FOM fédération", "SOM fédéré"], level=1),
  Q("c-hla-objint", M, "simulation", "Objet ou interaction", "Une explosion ponctuelle doit être signalée à la fédération. Objet ou interaction ?",
    ["Une interaction : un événement ponctuel avec des paramètres, sans état persistant.", "Un objet : chaque explosion devient une instance dont on met à jour les attributs.", "Ni l’un ni l’autre : les événements passent par le service de gestion du temps."], 0,
    "Objets = entités persistantes à attributs (véhicules). Interactions = événements.", ["Interaction = événement"]),
  Q("c-hla-time", M, "simulation", "Gestion du temps", "À quoi sert la gestion du temps de HLA ?",
    ["À coordonner l’avance du temps logique pour que chaque fédéré reçoive les événements dans l’ordre.", "À synchroniser les horloges système des machines par NTP.", "À limiter la fréquence des mises à jour pour économiser le réseau."], 0,
    "Fédérés « régulateurs » et « contraints » : aucun ne reçoit d’événement dans son passé logique.", ["Temps logique", "Ordre causal"], level=3),
  Q("c-hla-rpr", M, "simulation", "Passerelle DIS ↔ HLA", "Sur quoi s’appuie souvent une passerelle DIS ↔ HLA ?",
    ["Sur le RPR FOM, qui reprend les notions des PDU DIS sous forme de classes HLA.", "Sur DDS, qui sert de format commun obligatoire entre DIS et HLA.", "Sur une conversion directe des PDU en XML, lue par la RTI."], 0,
    "Le RPR FOM (Real-time Platform Reference) facilite la correspondance DIS ↔ HLA.", ["RPR FOM"], level=3),
]),
]})

# =====================================================================================
M = "Algorithmique et complexité"
COURSES.append({"id": "algo", "title": M, "icon": "📈", "units": [
unit("algo-bigo", "Complexité et structures de données", "Estimer le coût avant de coder.", [
  T("La notation O",
    "O(f(n)) décrit comment le nombre d’opérations grandit avec la taille n, en ignorant les constantes. O(1) constant, O(log n) logarithmique, O(n) linéaire, O(n log n) (bons tris), O(n²) (deux boucles imbriquées sur n).",
    "On distingue le cas moyen et le pire cas, et le coût AMORTI (push_back d’un vector : O(1) amorti, même si une réallocation coûte O(n) de temps en temps)."),
  W("growth", "Fais grandir n", "Compare la croissance des complexités quand n passe de 10 à un million."),
  T("Les conteneurs",
    "vector : accès par indice O(1), ajout en fin O(1) amorti, insertion au milieu O(n), recherche non triée O(n). deque : ajout aux deux bouts O(1).",
    "map (arbre équilibré) : recherche / insertion O(log n), éléments triés. unordered_map (table de hachage) : O(1) en moyenne, O(n) au pire.",
    "Recherche dichotomique : O(log n), mais sur des données TRIÉES."),
  C("Chercher un id parmi 50 000 entités : quel conteneur ?",
    ["unordered_map<id, Entité> : O(1) en moyenne.", "vector<Entité> parcouru : O(1) car l’id sert d’indice.", "list<Entité> : O(log n) grâce au chaînage."], 0, "Un id n’est pas un indice ; le vector impose un parcours O(n)."),
], [
  Q("c-al-nested", M, "complexity", "Deux boucles", "for (i < n) for (j < n) f(); avec f en O(1). Complexité ?",
    ["O(n²)", "O(2n)", "O(n log n)"], 0, "n × n appels.", ["n × n"], level=1),
  Q("c-al-pushback", M, "complexity", "push_back", "Quel est le coût de vector::push_back ?",
    ["O(1) amorti : une réallocation O(n) survient rarement, la capacité grandit géométriquement.", "O(n) à chaque appel, car le vector recopie tous ses éléments.", "O(log n), car le vector garde ses éléments triés."], 0,
    "reserve() évite les réallocations quand la taille est connue.", ["Amorti", "reserve"]),
  Q("c-al-map", M, "containers", "map ou unordered_map", "Quand préférer std::map à std::unordered_map ?",
    ["Quand il faut parcourir les clés dans l’ordre trié ou chercher par intervalle.", "Quand les recherches doivent être les plus rapides possible en moyenne.", "Quand les clés sont des entiers, que unordered_map ne sait pas hacher."], 0,
    "map : O(log n) mais ordonné. unordered_map : O(1) moyen, pas d’ordre.", ["Ordre", "Intervalles"]),
  Q("c-al-broadcast", M, "complexity", "Diffusion", "Une passerelle envoie m messages par seconde à c clients. Combien d’envois par seconde ?",
    ["m × c : chaque message part vers chaque client.", "m + c : chaque client reçoit un seul flux qui contient tout.", "m : le réseau duplique les messages pour tous les clients."], 0,
    "O(m·c) : à 1 000 msg/s et 50 clients, 50 000 envois par seconde (sauf regroupement ou filtrage).", ["Produit"], level=1),
  Q("c-al-binary", M, "complexity", "Recherche dichotomique", "Combien de comparaisons au plus pour trouver une valeur par dichotomie dans 1 000 000 d’éléments triés ?",
    ["Environ 20", "Environ 1 000", "Environ 500 000"], 0, "log₂(10⁶) ≈ 20.", ["log₂ n"], level=1),
]),
]})

# =====================================================================================
def build():
    ex_path = ROOT / "dist" / "exercises.json"
    pack = json.load(open(ex_path, encoding="utf-8"))
    by_id = {e["id"]: e for e in pack["exercises"]}
    for q in QUIZ:
        old = by_id.get(q["id"])
        if old is None:
            pack["exercises"].append(q)
        else:
            q["version"] = old["version"] if all(old.get(k) == q.get(k) for k in q if k != "version") else old["version"] + 1
            pack["exercises"][pack["exercises"].index(old)] = q
    json.dump(pack, open(ex_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    json.dump({"schemaVersion": 1, "courses": COURSES}, open(ROOT / "dist" / "courses.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    units = sum(len(c["units"]) for c in COURSES)
    print(f"{len(COURSES)} parcours, {units} unités, {len(QUIZ)} questions de quiz ; {len(pack['exercises'])} exercices au total")

if __name__ == "__main__":
    build()
