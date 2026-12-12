# Source des exercices de code (décrypter / déboguer). Génère dist/code.json.
# Les annotations et les bugs repèrent leurs lignes par un extrait de texte (match), pas par un numéro :
# on peut modifier le code sans casser les références. Lancer : python3 content/code_src.py
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
ITEMS = []
DDS_NOTE = "Code inspiré de l’API Fast DDS 2.x, simplifié pour l’étude (gestion d’erreurs réduite)."

def A(match, title, explain, span=1):
    return {"match": match, "title": title, "explain": explain, "span": span}

def decode(iid, unit, title, lang, intro, code, notes, note=None):
    ITEMS.append({"id": iid, "unit": unit, "kind": "decode", "title": title, "lang": lang, "intro": intro, "code": code.strip("\n"), "notes": notes, "caveat": note})

def debug(iid, unit, title, lang, intro, code, bugs, hints, solution, note=None):
    ITEMS.append({"id": iid, "unit": unit, "kind": "debug", "title": title, "lang": lang, "intro": intro, "code": code.strip("\n"), "bugs": bugs, "hints": hints, "solution": solution, "caveat": note})

# ------------------------------------------------------------------ DÉCRYPTER
decode("dec-reader", "dds-instances", "Un DataReader avec un callback", "cpp",
 "Une petite classe qui s’abonne à un topic et appelle une fonction de l’utilisateur à chaque donnée. Touche chaque ligne colorée.",
 r'''
template <typename T, typename PubSubType>
class Reader {
public:
    using Callback = std::function<void(const T&)>;

    Reader(DomainParticipant* p, const std::string& topicName,
           const DataReaderQos& qos, Callback onData)
        : listener_(std::move(onData))
    {
        TypeSupport type(new PubSubType());
        type.register_type(p);
        topic_ = p->create_topic(topicName, type.get_type_name(), TOPIC_QOS_DEFAULT);
        subscriber_ = p->create_subscriber(SUBSCRIBER_QOS_DEFAULT);
        reader_ = subscriber_->create_datareader(topic_, qos, &listener_);
    }

private:
    struct Listener : public DataReaderListener {
        explicit Listener(Callback cb) : cb_(std::move(cb)) {}

        void on_data_available(DataReader* reader) override {
            T sample;
            SampleInfo info;
            while (reader->take_next_sample(&sample, &info) == ReturnCode_t::RETCODE_OK) {
                if (info.valid_data)
                    cb_(sample);
            }
        }
        Callback cb_;
    };

    Listener listener_;
    Topic* topic_ = nullptr;
    Subscriber* subscriber_ = nullptr;
    DataReader* reader_ = nullptr;
};
''', [
 A("template <typename T, typename PubSubType>", "Template à deux paramètres", "T est le type de donnée généré depuis l’IDL (ex. Position) ; PubSubType est la classe générée qui sait le sérialiser (PositionPubSubType). Une seule classe Reader sert pour tous les topics."),
 A("using Callback", "Alias de type pour le callback", "std::function<void(const T&)> : une « boîte » qui peut contenir n’importe quelle fonction ou lambda qui prend un const T& et ne renvoie rien. L’utilisateur passera une lambda."),
 A("Reader(DomainParticipant* p", "Constructeur", "Il reçoit le participant (déjà créé), le nom du topic, les QoS du lecteur et le callback.", span=2),
 A(": listener_(std::move(onData))", "Liste d’initialisation + déplacement", "On construit le membre listener_ en lui DÉPLAÇANT le callback (pas de copie de la std::function)."),
 A("TypeSupport type(new PubSubType());", "Enregistrer le type", "Le participant doit connaître le type avant qu’un topic l’utilise. TypeSupport prend la propriété de l’objet créé par new.", span=2),
 A("topic_ = p->create_topic", "Créer le topic", "Topic = nom + nom de type. Deux applications doivent utiliser le même nom de topic ET des types compatibles pour communiquer."),
 A("subscriber_ = p->create_subscriber", "Créer le Subscriber", "Le Subscriber regroupe des DataReaders (et porte des QoS de groupe, comme la partition)."),
 A("reader_ = subscriber_->create_datareader(topic_, qos, &listener_);", "Créer le DataReader", "C’est lui qui reçoit. On lui donne l’ADRESSE du listener : il devra rester vivant tant que le reader existe (ici, c’est un membre)."),
 A("struct Listener : public DataReaderListener", "Hériter du listener DDS", "DataReaderListener a des méthodes virtuelles que DDS appelle sur événement. On redéfinit celles qui nous intéressent."),
 A("void on_data_available(DataReader* reader) override", "Le point d’entrée des données", "Appelé par un THREAD INTERNE du middleware quand des données arrivent — pas par ton thread. override : le compilateur vérifie qu’on redéfinit bien une méthode virtuelle."),
 A("while (reader->take_next_sample", "Vider le cache du lecteur", "take_next_sample retire UN échantillon et remplit sample + info. On boucle jusqu’à ce qu’il n’y en ait plus (RETCODE_NO_DATA)."),
 A("if (info.valid_data)", "Échantillon avec données ?", "valid_data = false : l’échantillon signale un changement d’état de l’instance (dispose, plus de writers), sans données à lire."),
 A("cb_(sample);", "Appel du callback utilisateur", "La lambda de l’utilisateur s’exécute ici… donc dans le thread du middleware. Elle doit être courte et protéger ce qu’elle partage."),
 A("Listener listener_;", "Ordre des membres", "listener_ est déclaré avant reader_ : construit avant, détruit APRÈS. Le reader ne survit donc jamais à son listener."),
], DDS_NOTE)

decode("dec-writer-qos", "dds-qos", "Configurer et utiliser un DataWriter", "cpp",
 "Création d’un writer avec des QoS choisies pour un état rejouable, attente de la découverte, puis publication.",
 r'''
DataWriterQos qos = DATAWRITER_QOS_DEFAULT;
qos.reliability().kind = RELIABLE_RELIABILITY_QOS;
qos.durability().kind = TRANSIENT_LOCAL_DURABILITY_QOS;
qos.history().kind = KEEP_LAST_HISTORY_QOS;
qos.history().depth = 1;

Publisher* pub = participant->create_publisher(PUBLISHER_QOS_DEFAULT);
DataWriter* writer = pub->create_datawriter(topic, qos);

// Attendre qu'au moins un lecteur compatible soit découvert (5 s maximum)
PublicationMatchedStatus st;
auto deadline = std::chrono::steady_clock::now() + std::chrono::seconds(5);
do {
    writer->get_publication_matched_status(st);
    std::this_thread::sleep_for(std::chrono::milliseconds(50));
} while (st.current_count == 0 && std::chrono::steady_clock::now() < deadline);

Status s;
s.id(7);
s.running(true);
if (!writer->write(&s))
    std::cerr << "write refusé\n";

pub->delete_datawriter(writer);
participant->delete_publisher(pub);
''', [
 A("DataWriterQos qos = DATAWRITER_QOS_DEFAULT;", "Partir des QoS par défaut", "On copie les valeurs par défaut, puis on ne modifie que ce qui compte pour le besoin métier."),
 A("RELIABLE_RELIABILITY_QOS", "Fiabilité", "Les pertes sont détectées et renvoyées. Pour un lecteur RELIABLE, le writer DOIT offrir RELIABLE (règle demandé ≤ offert)."),
 A("TRANSIENT_LOCAL_DURABILITY_QOS", "Durabilité", "Le writer garde son historique et le rejoue aux lecteurs qui arrivent plus tard (s’ils demandent aussi TRANSIENT_LOCAL)."),
 A("KEEP_LAST_HISTORY_QOS", "Historique", "KEEP_LAST + depth 1 : on garde le dernier échantillon de CHAQUE instance. Idéal pour un état : un nouvel écran voit tout de suite l’état courant.", span=2),
 A("create_publisher", "Publisher", "Regroupe des DataWriters ; ses QoS de groupe (partition…) restent par défaut ici."),
 A("create_datawriter(topic, qos)", "Le DataWriter", "Il écrit sur le topic avec les QoS choisies."),
 A("PublicationMatchedStatus st;", "Statut d’association", "current_count = nombre de lecteurs compatibles actuellement associés."),
 A("do {", "Attente de la découverte", "La découverte est asynchrone. Sans cette attente, une donnée écrite trop tôt pourrait ne jamais arriver à un lecteur VOLATILE.", span=4),
 A("writer->write(&s)", "Publier", "Sérialise l’échantillon (CDR) et l’envoie. Peut échouer, par exemple si une limite de ressources est atteinte en KEEP_ALL."),
 A("pub->delete_datawriter(writer);", "Libérer dans l’ordre", "On supprime le writer avant son publisher. Ces suppressions manuelles sont un bon candidat pour une classe RAII.", span=2),
], DDS_NOTE)

decode("dec-lambdas", "cpp-smart", "Toutes les formes de lambda", "cpp",
 "Les captures et leurs pièges, ligne par ligne.",
 r'''
int seuil = 10;
std::vector<int> v = {4, 12, 7, 30};

auto grand = [seuil](int x) { return x > seuil; };
auto n = std::count_if(v.begin(), v.end(), grand);

auto ajoute = [&v](int x) { v.push_back(x); };
ajoute(42);

auto compteur = [c = 0]() mutable { return ++c; };
compteur(); compteur();

auto prend = [buf = std::move(v)]() { return buf.size(); };

std::function<void(int)> cb = [](int code) { std::cout << code; };

class Capteur {
    int id_ = 3;
public:
    auto rapport() { return [this] { return id_; }; }
};

auto generique = [](const auto& a, const auto& b) { return a < b; };
''', [
 A("auto grand = [seuil](int x)", "Capture par valeur", "[seuil] : la lambda garde SA copie de seuil, faite à la création. Changer seuil ensuite ne change pas la lambda. Sûr même si la lambda survit à la portée."),
 A("std::count_if(v.begin(), v.end(), grand);", "Passer une lambda à un algorithme", "count_if appelle grand(x) pour chaque élément. Le corps s’exécute à CE moment-là, pas à la création."),
 A("auto ajoute = [&v]", "Capture par référence", "[&v] : la lambda manipule le VRAI v. Rapide, mais dangereux si la lambda vit plus longtemps que v (référence pendante)."),
 A("auto compteur = [c = 0]() mutable", "Capture initialisée + mutable", "[c = 0] crée une variable propre à la lambda. Par défaut, ses copies sont const ; mutable autorise ++c."),
 A("auto prend = [buf = std::move(v)]", "Capture par déplacement", "C++14 : on DÉPLACE v dans la lambda (buf). Après, v est vide (non spécifié). Utile pour donner la propriété d’un tampon à un thread."),
 A("std::function<void(int)> cb", "Stocker une lambda", "std::function peut contenir la lambda (avec une éventuelle allocation). C’est ainsi qu’on stocke des callbacks de types différents."),
 A("auto rapport() { return [this]", "Capturer this", "[this] capture le POINTEUR this, pas une copie de l’objet. Si la lambda est appelée après la destruction du Capteur : pointeur pendant. C++17 : [*this] copie l’objet."),
 A("auto generique = [](const auto& a", "Lambda générique", "auto dans les paramètres (C++14) : la lambda est un template, utilisable avec tout type comparable."),
])

decode("dec-queue", "conc-sync", "Une file bloquante complète", "cpp",
 "La file protégée qui relie un callback (producteur) et un thread de traitement (consommateur), avec arrêt propre.",
 r'''
template <typename T>
class BlockingQueue {
public:
    explicit BlockingQueue(std::size_t capacity) : cap_(capacity) {}

    bool push(T item) {
        std::lock_guard<std::mutex> lk(m_);
        if (stop_ || q_.size() >= cap_) return false;
        q_.push_back(std::move(item));
        cv_.notify_one();
        return true;
    }

    std::optional<T> pop() {
        std::unique_lock<std::mutex> lk(m_);
        cv_.wait(lk, [&] { return stop_ || !q_.empty(); });
        if (q_.empty()) return std::nullopt;
        T item = std::move(q_.front());
        q_.pop_front();
        return item;
    }

    void stop() {
        { std::lock_guard<std::mutex> lk(m_); stop_ = true; }
        cv_.notify_all();
    }

private:
    std::mutex m_;
    std::condition_variable cv_;
    std::deque<T> q_;
    std::size_t cap_;
    bool stop_ = false;
};
''', [
 A("explicit BlockingQueue(std::size_t capacity)", "File bornée", "La capacité est fixée : la mémoire ne peut pas grossir sans fin si le consommateur est lent (backpressure). explicit empêche une conversion implicite depuis un entier."),
 A("bool push(T item)", "Paramètre par valeur", "On prend item par valeur puis on le déplace : l’appelant choisit de copier ou de déplacer (std::move)."),
 A("std::lock_guard<std::mutex> lk(m_);\n        if (stop_", "Section critique", "lock_guard verrouille m_ jusqu’à la fin de la fonction. Tout accès à q_ et stop_ se fait sous ce verrou."),
 A("if (stop_ || q_.size() >= cap_) return false;", "Politique quand c’est plein", "Ici, on REJETTE le nouvel élément et on le signale (false). Autres choix possibles : bloquer, écraser le plus ancien, coalescer par clé."),
 A("cv_.notify_one();", "Réveiller un consommateur", "Un élément est disponible : on réveille un thread qui attend dans pop()."),
 A("std::optional<T> pop()", "Retour optionnel", "nullopt signale « plus rien et arrêt demandé » sans exception."),
 A("std::unique_lock<std::mutex> lk(m_);", "unique_lock", "Nécessaire pour wait, qui doit relâcher le verrou pendant l’attente puis le reprendre."),
 A("cv_.wait(lk, [&]", "Attente avec prédicat", "Le thread dort jusqu’à ce que stop_ soit vrai ou que la file ne soit pas vide. Le prédicat est revérifié à chaque réveil (réveils intempestifs)."),
 A("if (q_.empty()) return std::nullopt;", "Arrêt propre", "Réveillé par stop() avec une file vide : on sort sans élément. S’il reste des éléments, on continue à les vider."),
 A("T item = std::move(q_.front());", "Déplacer hors de la file", "On déplace l’élément puis on retire la case : pas de copie inutile.", span=2),
 A("{ std::lock_guard<std::mutex> lk(m_); stop_ = true; }", "Modifier sous verrou", "stop_ est lu sous verrou par pop : on l’écrit sous verrou aussi. Les accolades libèrent le verrou AVANT de notifier."),
 A("cv_.notify_all();", "Réveiller tout le monde", "Tous les consommateurs doivent voir l’arrêt."),
])

decode("dec-ws-client", "web-async", "Un client WebSocket en TypeScript", "ts",
 "La base d’une bibliothèque cliente : connexion, abonnements par topic, validation des messages, reconnexion.",
 r'''
type Handler = (data: unknown) => void;

export class GatewayClient {
  private ws?: WebSocket;
  private handlers = new Map<string, Set<Handler>>();
  private retryMs = 500;

  constructor(private readonly url: string) {}

  connect(): void {
    this.ws = new WebSocket(this.url);
    this.ws.onopen = () => {
      this.retryMs = 500;
      for (const topic of this.handlers.keys()) this.send({ op: "subscribe", topic });
    };
    this.ws.onmessage = (ev) => {
      let msg: unknown;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (!isUpdate(msg)) return;
      this.handlers.get(msg.topic)?.forEach((h) => h(msg.data));
    };
    this.ws.onclose = () => {
      setTimeout(() => this.connect(), this.retryMs);
      this.retryMs = Math.min(this.retryMs * 2, 10_000);
    };
  }

  subscribe(topic: string, h: Handler): () => void {
    if (!this.handlers.has(topic)) {
      this.handlers.set(topic, new Set());
      this.send({ op: "subscribe", topic });
    }
    this.handlers.get(topic)!.add(h);
    return () => this.handlers.get(topic)?.delete(h);
  }

  private send(obj: object): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(obj));
  }
}

function isUpdate(m: unknown): m is { topic: string; data: unknown } {
  return typeof m === "object" && m !== null && typeof (m as any).topic === "string";
}
''', [
 A("type Handler = (data: unknown) => void;", "Type de callback", "Une fonction qui reçoit une donnée de type inconnu (unknown oblige à vérifier avant d’utiliser, contrairement à any)."),
 A("private handlers = new Map<string, Set<Handler>>();", "Abonnements", "Pour chaque topic, l’ensemble des fonctions à appeler. Set évite les doublons."),
 A("constructor(private readonly url: string) {}", "Propriété de paramètre", "TypeScript crée automatiquement le champ this.url à partir du paramètre."),
 A("this.ws = new WebSocket(this.url);", "Ouvrir la connexion", "Non bloquant : la connexion s’établit en arrière-plan ; on réagit par événements."),
 A("this.ws.onopen = () =>", "À l’ouverture", "Fonction fléchée : this désigne toujours l’instance du client. On remet le délai de reconnexion à zéro et on RÉ-ABONNE tous les topics (le serveur a oublié l’ancienne connexion)."),
 A("try { msg = JSON.parse(ev.data); } catch { return; }", "Message illisible", "JSON.parse lance une exception si le texte n’est pas du JSON : on ignore le message au lieu de planter."),
 A("if (!isUpdate(msg)) return;", "Validation à l’exécution", "Les types TypeScript n’existent plus à l’exécution : on vérifie la forme réelle du message."),
 A("this.handlers.get(msg.topic)?.forEach", "Diffusion aux abonnés", "?. : si personne n’est abonné à ce topic, rien ne se passe (pas d’erreur)."),
 A("this.ws.onclose = () =>", "Reconnexion avec attente exponentielle", "On réessaie après retryMs, puis on double le délai (plafonné à 10 s) pour ne pas saturer le serveur pendant une panne.", span=4),
 A("subscribe(topic: string, h: Handler): () => void", "Renvoyer une fonction de désabonnement", "L’appelant garde la fonction renvoyée et l’appelle pour se désabonner : pas besoin de garder une référence au handler."),
 A("this.handlers.get(topic)!.add(h);", "Assertion non nulle", "! dit au compilateur « je sais que ce n’est pas undefined » (on vient de le créer). À utiliser avec parcimonie."),
 A("if (this.ws?.readyState === WebSocket.OPEN)", "N’envoyer que si ouvert", "send() sur une connexion pas encore ouverte lèverait une erreur."),
 A("function isUpdate(m: unknown): m is", "Garde de type", "« m is … » : si la fonction renvoie true, TypeScript considère ensuite m comme ayant ce type."),
])

decode("dec-raii", "cpp-move", "Une classe RAII en règle de 5", "cpp",
 "Une enveloppe autour d’un FILE* : non copiable, déplaçable.",
 r'''
class FileHandle {
public:
    explicit FileHandle(const std::string& path)
        : f_(std::fopen(path.c_str(), "a"))
    {
        if (!f_) throw std::runtime_error("ouverture impossible : " + path);
    }

    ~FileHandle() { if (f_) std::fclose(f_); }

    FileHandle(const FileHandle&) = delete;
    FileHandle& operator=(const FileHandle&) = delete;

    FileHandle(FileHandle&& o) noexcept : f_(o.f_) { o.f_ = nullptr; }

    FileHandle& operator=(FileHandle&& o) noexcept {
        if (this != &o) {
            if (f_) std::fclose(f_);
            f_ = o.f_;
            o.f_ = nullptr;
        }
        return *this;
    }

    void write(const std::string& line) { std::fputs((line + "\n").c_str(), f_); }

private:
    std::FILE* f_ = nullptr;
};
''', [
 A("explicit FileHandle(const std::string& path)", "Constructeur explicite", "explicit empêche FileHandle h = \"log.txt\"; (conversion implicite qui ouvrirait un fichier en cachette)."),
 A(": f_(std::fopen(path.c_str(), \"a\"))", "Acquisition", "La ressource est acquise dans la liste d’initialisation. c_str() donne la chaîne C attendue par fopen."),
 A("if (!f_) throw", "Échec = pas d’objet", "Si l’ouverture échoue, on lance : l’objet n’existe jamais à moitié construit."),
 A("~FileHandle() { if (f_) std::fclose(f_); }", "Libération", "Appelé automatiquement en fin de portée ou pendant une exception. Le test protège les objets déplacés (f_ == nullptr)."),
 A("FileHandle(const FileHandle&) = delete;", "Copie interdite", "Un fichier ouvert est une ressource unique : deux objets ne doivent pas le fermer chacun.", span=2),
 A("FileHandle(FileHandle&& o) noexcept", "Constructeur de déplacement", "On vole le pointeur, puis on vide la source. noexcept permet à std::vector<FileHandle> de déplacer lors d’une réallocation."),
 A("FileHandle& operator=(FileHandle&& o) noexcept", "Affectation par déplacement", "L’objet existe déjà : on ferme SA ressource avant de prendre celle de o. Le test this != &o protège contre h = std::move(h)."),
 A("return *this;", "Renvoyer une référence", "Permet d’enchaîner a = b = std::move(c) comme pour les types de base."),
])

# ------------------------------------------------------------------ DÉBOGUER
def B(match, explain): return {"match": match, "explain": explain}

debug("dbg-callback-dangling", "conc-race", "Le compteur qui plante au hasard", "cpp",
 "Le programme compte les messages reçus. Il plante parfois quelques secondes après le démarrage. Touche la ou les lignes fautives.",
 r'''
class Stats {
public:
    void attacher(Bus& bus) {
        int recus = 0;
        bus.onMessage([&](const Message& m) {
            ++recus;
            if (m.urgent) ++urgents_;
            if (recus % 100 == 0)
                std::cout << recus << " messages\n";
        });
    }
    int urgents() const { return urgents_; }

private:
    int urgents_ = 0;
};

int main() {
    Bus bus;
    Stats stats;
    stats.attacher(bus);
    bus.demarrer();          // appelle les callbacks depuis son thread réseau
    while (true) {
        std::this_thread::sleep_for(std::chrono::seconds(1));
        std::cout << "urgents : " << stats.urgents() << "\n";
    }
}
''', [B("int recus = 0;", "recus est une variable LOCALE de attacher() : elle est détruite au retour de la fonction."),
      B("bus.onMessage([&](const Message& m) {", "[&] capture recus PAR RÉFÉRENCE. Le callback est appelé bien après le retour d’attacher() : la référence est pendante (comportement indéfini)."),
      B("if (m.urgent) ++urgents_;", "Deuxième problème : urgents_ est incrémenté par le thread réseau et lu par main sans synchronisation : data race.")],
 ["Quand le callback est-il exécuté, par rapport au retour de attacher() ?", "Que devient une variable locale quand la fonction se termine ? Que capture [&] ?", "Combien de threads touchent urgents_ ?"],
 "Faire de recus un membre (ou capturer [recus = 0] avec mutable) ; rendre urgents_ std::atomic<int> (ou le protéger par un mutex). Règle : un callback stocké ne doit jamais capturer une locale par référence.")

debug("dbg-queue", "conc-sync", "La file qui perd des messages", "cpp",
 "Un consommateur traite les messages d’une file partagée. Sous charge, il plante ou traite une file vide. Trouve les défauts.",
 r'''
std::mutex m;
std::condition_variable cv;
std::queue<Message> q;
bool fini = false;

void producteur(const Message& msg) {
    std::lock_guard<std::mutex> lk(m);
    q.push(msg);
    cv.notify_one();
}

void consommateur() {
    while (true) {
        if (q.empty()) {
            std::unique_lock<std::mutex> lk(m);
            cv.wait(lk);
        }
        Message msg = q.front();
        q.pop();
        traiter(msg);
        if (fini) break;
    }
}
''', [B("if (q.empty()) {", "q.empty() est lu SANS verrou, alors que le producteur modifie q : data race."),
      B("cv.wait(lk);", "wait sans prédicat : un réveil intempestif, ou une notification envoyée juste avant l’attente, laisse repartir avec une file vide (ou dormir pour toujours)."),
      B("Message msg = q.front();", "front() et pop() s’exécutent HORS verrou (le unique_lock a été détruit à la fin du bloc if) : data race avec push, et front() sur une file éventuellement vide.")],
 ["Quelles lignes accèdent à q ? Lesquelles tiennent le mutex à ce moment ?", "Que se passe-t-il si le thread est réveillé sans qu’il y ait de message ?", "Jusqu’où vit le unique_lock créé dans le if ?"],
 "Prendre le verrou pour TOUT accès : unique_lock en début de boucle, cv.wait(lk, [&]{ return fini || !q.empty(); }), sortir si fini et vide, déplacer le message, relâcher le verrou, PUIS traiter (hors verrou). fini doit aussi être lu sous verrou (ou atomique).")

debug("dbg-deadlock", "conc-sync", "Le virement qui gèle tout", "cpp",
 "Deux threads font des virements dans les deux sens. Le programme se fige après quelques secondes.",
 r'''
struct Compte {
    std::mutex m;
    double solde = 0;
};

void virer(Compte& de, Compte& vers, double montant) {
    std::lock_guard<std::mutex> a(de.m);
    std::lock_guard<std::mutex> b(vers.m);
    de.solde -= montant;
    vers.solde += montant;
}

int main() {
    Compte x, y;
    std::thread t1([&] { for (int i = 0; i < 100000; ++i) virer(x, y, 1); });
    std::thread t2([&] { for (int i = 0; i < 100000; ++i) virer(y, x, 1); });
    t1.join();
    t2.join();
}
''', [B("std::lock_guard<std::mutex> a(de.m);", "t1 prend x.m puis attend y.m ; t2 prend y.m puis attend x.m : chacun attend l’autre pour toujours (deadlock)."),
      B("std::lock_guard<std::mutex> b(vers.m);", "Le second verrou est pris dans un ordre qui dépend des arguments : l’ordre d’acquisition n’est pas global.")],
 ["Dans quel ordre t1 prend-il les deux verrous ? Et t2 ?", "Que se passe-t-il si chacun a obtenu son premier verrou ?"],
 "Prendre les deux verrous en une fois : std::scoped_lock lk(de.m, vers.m); (algorithme sans interblocage), ou imposer un ordre global (ex. par adresse). Cas particulier : de == vers.")

debug("dbg-qos", "dds-qos", "Le moniteur qui ne reçoit jamais rien", "cpp",
 "Le publisher tourne, le moniteur aussi, même domaine, même topic. Le moniteur n’affiche rien. Trouve pourquoi.",
 r'''
// --- publisher.cpp ---
DataWriterQos wq = DATAWRITER_QOS_DEFAULT;
wq.reliability().kind = BEST_EFFORT_RELIABILITY_QOS;
wq.durability().kind = VOLATILE_DURABILITY_QOS;
DataWriter* w = pub->create_datawriter(topic, wq);

Status s;
s.running(true);
w->write(&s);                    // une seule fois, au démarrage

// --- monitor.cpp (lancé 10 s plus tard) ---
DataReaderQos rq = DATAREADER_QOS_DEFAULT;
rq.reliability().kind = RELIABLE_RELIABILITY_QOS;
rq.durability().kind = TRANSIENT_LOCAL_DURABILITY_QOS;
DataReader* r = sub->create_datareader(topic, rq, &listener);
''', [B("wq.reliability().kind = BEST_EFFORT_RELIABILITY_QOS;", "Le lecteur demande RELIABLE alors que le writer n’offre que BEST_EFFORT : demandé > offert, les deux ne s’associent jamais."),
      B("wq.durability().kind = VOLATILE_DURABILITY_QOS;", "Le lecteur demande TRANSIENT_LOCAL, le writer n’offre que VOLATILE : autre incompatibilité. Et même compatible, un writer VOLATILE ne rejouerait pas le statut à un moniteur arrivé 10 s après."),
      B("w->write(&s);                    // une seule fois, au démarrage", "Le statut n’est écrit qu’une fois, avant toute découverte : sans durabilité adaptée, aucun lecteur ne le recevra jamais.")],
 ["Compare les QoS demandées par le lecteur et offertes par le writer, une par une.", "Rappel : il faut demandé ≤ offert pour chaque QoS RxO.", "Quand le statut est-il écrit, et quand le moniteur arrive-t-il ?"],
 "Côté writer : RELIABLE + TRANSIENT_LOCAL + KEEP_LAST 1, pour qu’un lecteur arrivé tard reçoive l’état courant. Vérifier current_count (matched) pour diagnostiquer. Republier sur changement d’état.", DDS_NOTE)

debug("dbg-cycle", "cpp-smart", "Les sessions qui ne meurent jamais", "cpp",
 "Chaque client web qui se déconnecte devrait libérer sa session. La mémoire du serveur grossit pourtant sans arrêt.",
 r'''
struct Session;

struct Client {
    std::string nom;
    std::shared_ptr<Session> session;
};

struct Session {
    int id;
    std::shared_ptr<Client> client;
    std::vector<char> tampon = std::vector<char>(1 << 20);
};

void connexion(std::vector<std::shared_ptr<Client>>& clients, std::string nom) {
    auto c = std::make_shared<Client>();
    c->nom = std::move(nom);
    c->session = std::make_shared<Session>();
    c->session->client = c;
    clients.push_back(c);
}

void deconnexion(std::vector<std::shared_ptr<Client>>& clients, const std::string& nom) {
    std::erase_if(clients, [&](const auto& c) { return c->nom == nom; });
}
''', [B("std::shared_ptr<Client> client;", "La session POSSÈDE son client et le client possède sa session : cycle. Après erase_if, chaque compteur reste à 1 : ni le client ni la session (et son tampon de 1 Mo) ne sont détruits."),
      B("c->session->client = c;", "C’est cette ligne qui ferme le cycle.")],
 ["Qui possède qui ? Dessine les flèches de propriété.", "Après erase_if, quel est le compteur de références du Client ? de la Session ?"],
 "La session doit OBSERVER son client : std::weak_ptr<Client> client; et utiliser client.lock() avant de s’en servir.")

debug("dbg-js-async", "web-async", "L’erreur qui n’est jamais affichée", "ts",
 "Le bouton « Démarrer » envoie une commande à la passerelle. Quand la passerelle refuse, rien ne s’affiche, et une erreur « Uncaught (in promise) » apparaît dans la console.",
 r'''
async function envoyerCommande(type: string): Promise<void> {
  const rep = await fetch("/api/commande", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type }),
  });
  if (!rep.ok) throw new Error(`refusée : ${rep.status}`);
}

document.getElementById("start")!.addEventListener("click", () => {
  try {
    envoyerCommande("START");
    afficher("Commande envoyée");
  } catch (e) {
    afficherErreur(String(e));
  }
});

async function toutArreter(ids: string[]) {
  ids.forEach(async (id) => {
    await envoyerCommande("STOP " + id);
  });
  afficher("Tous arrêtés");
}
''', [B("envoyerCommande(\"START\");", "La Promise n’est pas attendue : le try se termine avant le rejet, le catch ne voit rien, et « Commande envoyée » s’affiche même en cas d’échec."),
      B("ids.forEach(async (id) => {", "forEach n’attend pas les fonctions async : « Tous arrêtés » s’affiche avant la fin, et les rejets ne sont jamais attrapés.")],
 ["Qu’est-ce que renvoie envoyerCommande ? Qu’en fait le gestionnaire de clic ?", "Un try / catch synchrone peut-il attraper un rejet qui arrive plus tard ?", "forEach attend-il le résultat de ses callbacks ?"],
 "Rendre le gestionnaire async et faire await envoyerCommande(\"START\") dans le try. Pour plusieurs commandes : await Promise.all(ids.map(id => envoyerCommande(\"STOP \" + id))) (ou une boucle for…of avec await pour un envoi séquentiel).")

debug("dbg-endian", "net-binary", "Le décodeur qui lit n’importe quoi", "cpp",
 "Le protocole (comme DIS) transmet ses entiers en big-endian. Le décodeur lit des longueurs absurdes sur un PC x86.",
 r'''
struct Entete {
    uint8_t version;
    uint8_t type;
    uint16_t longueur;
    uint32_t horodatage;
};

std::optional<Entete> lire(const std::vector<uint8_t>& buf) {
    if (buf.size() < 8) return std::nullopt;
    Entete e;
    e.version = buf[0];
    e.type = buf[1];
    e.longueur = buf[2] | (buf[3] << 8);
    std::memcpy(&e.horodatage, &buf[4], 4);
    if (e.longueur > buf.size()) return std::nullopt;
    return e;
}
''', [B("e.longueur = buf[2] | (buf[3] << 8);", "Cette formule lit en little-endian : buf[2] est pris comme octet de poids faible. En big-endian, c’est l’inverse : (buf[2] << 8) | buf[3]."),
      B("std::memcpy(&e.horodatage, &buf[4], 4);", "memcpy recopie les octets dans l’ordre natif de la machine (little-endian sur x86) : la valeur est inversée. Il faut convertir (ntohl) ou assembler octet par octet.")],
 ["Dans quel ordre sont les octets sur le réseau ? Et en mémoire sur x86 ?", "Avec les octets 0x00 0x10, quelle longueur attend-on ? Que calcule le code ?"],
 "longueur = (buf[2] << 8) | buf[3]; horodatage = (uint32_t(buf[4]) << 24) | (buf[5] << 16) | (buf[6] << 8) | buf[7]; (ou memcpy puis ntohl). Garder la vérification de taille avant de lire.")

debug("dbg-perf", "algo-bigo", "La passerelle qui rame à 20 000 entités", "cpp",
 "À chaque mise à jour reçue, la passerelle met à jour la position dans sa liste. Au-delà de 20 000 entités, le CPU sature. Trouve le goulot d’étranglement.",
 r'''
struct Etat { uint32_t id; double x, y; };

class Registre {
public:
    void mettreAJour(const Etat& nouv) {
        for (auto& e : etats_) {
            if (e.id == nouv.id) { e = nouv; return; }
        }
        etats_.push_back(nouv);
    }

    std::vector<Etat> instantane() const { return etats_; }

private:
    std::vector<Etat> etats_;
};
// appelé 50 000 fois par seconde
''', [B("for (auto& e : etats_) {", "Recherche linéaire O(n) à CHAQUE mise à jour : 20 000 entités × 50 000 mises à jour/s = jusqu’à un milliard de comparaisons par seconde."),
      B("std::vector<Etat> instantane() const { return etats_; }", "Copie complète du vecteur à chaque instantané : O(n) en temps et en mémoire. À surveiller selon sa fréquence d’appel.")],
 ["Combien de comparaisons coûte une mise à jour quand il y a n entités ?", "Quelle structure permet de retrouver un id en O(1) en moyenne ?"],
 "Indexer par id : std::unordered_map<uint32_t, Etat> (insert_or_assign en O(1) moyen). Pour les instantanés, n’envoyer que les changements, ou réutiliser un tampon.")

debug("dbg-iter", "algo-bigo", "La purge qui plante", "cpp",
 "On retire les entités inactives d’un vecteur. Le programme plante (ou saute des éléments) de façon aléatoire.",
 r'''
void purger(std::vector<Entite>& v) {
    for (auto it = v.begin(); it != v.end(); ++it) {
        if (!it->active)
            v.erase(it);
    }
}
''', [B("v.erase(it);", "erase invalide it (et les itérateurs suivants) ; le ++it suivant utilise un itérateur invalide : comportement indéfini. Et même sans plantage, l’élément qui suit est sauté.")],
 ["Que devient un itérateur après erase sur un vector ?", "Que renvoie erase ?"],
 "it = v.erase(it); dans le if, et ++it seulement sinon. Ou plus simple en C++20 : std::erase_if(v, [](const Entite& e) { return !e.active; }); (une seule passe, O(n)).")

debug("dbg-move", "cpp-move", "Le journal qui ferme deux fois", "cpp",
 "Une classe de journal est rangée dans un std::vector. Le programme plante parfois à la fermeture.",
 r'''
class Journal {
public:
    explicit Journal(const char* chemin) : f_(std::fopen(chemin, "a")) {}
    ~Journal() { std::fclose(f_); }

    Journal(Journal&& o) noexcept : f_(o.f_) {}

    void ecrire(const char* s) { std::fputs(s, f_); }

private:
    std::FILE* f_;
};

int main() {
    std::vector<Journal> journaux;
    journaux.emplace_back("a.log");
    journaux.emplace_back("b.log");   // réallocation : les éléments sont déplacés
}
''', [B("Journal(Journal&& o) noexcept : f_(o.f_) {}", "Le déplacement copie le pointeur sans vider la source : deux objets possèdent le même FILE*. À la réallocation, l’ancien objet est détruit et ferme le fichier que le nouveau utilise encore."),
      B("~Journal() { std::fclose(f_); }", "Pas de test : fclose sur un pointeur nul (objet déplacé, ou fopen qui a échoué) est un comportement indéfini."),
      B("explicit Journal(const char* chemin) : f_(std::fopen(chemin, \"a\")) {}", "L’échec de fopen n’est pas traité : l’objet existe avec f_ nul.")],
 ["Après le déplacement, combien d’objets pointent vers le même FILE* ?", "Que se passe-t-il quand le vector détruit les anciens éléments après réallocation ?"],
 "Déplacement : f_(o.f_) { o.f_ = nullptr; } ; destructeur : if (f_) std::fclose(f_); ; constructeur : lancer une exception si fopen échoue ; supprimer la copie (= delete) et écrire l’affectation par déplacement (règle de 5). Ou envelopper le FILE* dans un unique_ptr avec suppresseur.")

def build():
    for it in ITEMS:
        lines = it["code"].split("\n")
        def find(match):
            first = match.split("\n")[0]
            for n, l in enumerate(lines):
                if first in l: return n
            raise SystemExit(f"[{it['id']}] introuvable : {match!r}")
        for a in it.get("notes", []): a["line"] = find(a["match"])
        for b in it.get("bugs", []): b["line"] = find(b["match"])
    json.dump({"schemaVersion": 1, "items": ITEMS}, open(ROOT / "dist" / "code.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"{sum(i['kind']=='decode' for i in ITEMS)} codes à décrypter, {sum(i['kind']=='debug' for i in ITEMS)} codes à déboguer")

if __name__ == "__main__":
    build()
