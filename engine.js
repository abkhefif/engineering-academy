export const intervals = [1,3,7,14,30];
export function validatePack(pack) {
  if (pack.schemaVersion !== 1 || !Array.isArray(pack.exercises) || !pack.exercises.length) throw Error('Format attendu : schemaVersion 1 et exercises non vide.');
  const ids = new Set();
  for (const q of pack.exercises) {
    for (const key of ['id','module','skill','title','prompt','reference','hypothesis']) if(typeof q[key] !== 'string' || !q[key].trim()) throw Error(`Champ ${key} manquant.`);
    if(ids.has(q.id) || !Number.isInteger(q.version) || q.version < 1 || !['mcq','free','code','architecture'].includes(q.type) || ![1,2,3].includes(q.level) || !Array.isArray(q.expected) || !q.expected.length || q.expected.some(x=>typeof x!=='string')) throw Error('Identifiant, version, niveau ou type invalide.');
    if((q.type==='mcq' || q.options !== undefined) && (!Array.isArray(q.options) || q.options.length<2 || q.options.some(x=>typeof x!=='string') || !Number.isInteger(q.answer) || q.answer<0 || q.answer>=q.options.length)) throw Error('QCM invalide.');
    if(q.code !== undefined && typeof q.code !== 'string') throw Error('Code invalide.');
    if(q.source && (typeof q.source !== 'string' || !/^https:\/\//.test(q.source))) throw Error('Source HTTPS attendue.');
    ids.add(q.id);
  }
  return pack;
}
export function mergeExercises(current, added) {
 const map = new Map(current.map(q=>[q.id,q]));
 for(const q of added) { const old=map.get(q.id); if(!old || q.version>old.version) map.set(q.id,q); }
 return [...map.values()];
}
export function progress(attempts, skill, now=Date.now()) {
 const rows=attempts.filter(a=>a.skill===skill); if(!rows.length) return {status:'Non étudiée',due:0,streak:0};
 let streak=0; for(const a of rows) streak=a.score>=8&&!a.assisted&&!a.lucky?streak+1:0;
 const last=rows.at(-1), independent=rows.filter(a=>a.score>=8&&!a.assisted&&!a.lucky);
 const contexts=new Set(independent.map(a=>a.exerciseId));
 const days=new Set(independent.map(a=>a.date.slice(0,10)));
 let status=last.score<5?'Compréhension partielle':last.score<8?'Compréhension correcte':last.assisted?'Application avec assistance':'Application autonome';
 if(['mcq','recall'].includes(last.kind) && last.score>=8) status='Compréhension correcte';
 // A human assessment is required for verified mastery, never inferred from clicks.
 const due=Date.parse(last.date)+intervals[Math.min(Math.max(streak-1,0),4)]*86400000;
 return {status,due,streak,contexts:contexts.size,days:days.size};
}
export function orderExercises(exercises, attempts, now=Date.now()) {
 return [...exercises].sort((a,b)=>{
 const rank=q=>{const p=progress(attempts,q.skill,now);return p.due===0?1:p.due<=now?0:2;};
 return rank(a)-rank(b) || attempts.filter(x=>x.exerciseId===a.id).length-attempts.filter(x=>x.exerciseId===b.id).length;
 });
}
export function decode16(a,b,little=false){return little?b*256+a:a*256+b;}
export function bitResult(a,b,op){return ({AND:()=>a&b,OR:()=>a|b,XOR:()=>a^b,NOT:()=>~a,'<<':()=>a<<b,'>>':()=>a>>>b}[op]())&255;}

// --- Métacognition, carnet d'erreurs, examen (V2, tranche 1) ---
export const CONFIDENCE=['Je ne sais pas','Je pense connaître la réponse','Je suis assez sûr','Je suis certain'];
// Une tentative « réglée » a un score définitif (QCM corrigé ou auto-évaluation enregistrée).
export function isSettled(a){return a.assessment!=='À auto-évaluer';}
export function isError(a){return isSettled(a)&&(a.score<8||!!a.lucky);}
// Croise justesse et confiance déclarée. null si la confiance n'a pas été donnée.
export function confidenceCase(a){
 if(!Number.isInteger(a.confidence)||!isSettled(a)) return null;
 const ok=a.score>=8&&!a.lucky, high=a.confidence>=2;
 return ok?(high?'Juste et sûr':'Juste mais hésitant'):(high?'Erreur avec assurance':'Erreur reconnue');
}
// Carnet : erreurs des tentatives + erreurs ajoutées à la main. Les erreurs commises avec assurance d'abord.
export function errorNotebook(attempts, manual=[]){
 const auto=attempts.filter(isError).map(a=>({id:a.id,date:a.date,origin:'Academy',exerciseId:a.exerciseId,skill:a.skill,title:a.title,response:a.response,reference:a.reference,confidence:a.confidence,lucky:!!a.lucky,error:a.error}));
 const man=manual.map(m=>({...m,origin:m.origin||'Manuel'}));
 const weight=e=>Number.isInteger(e.confidence)&&e.confidence>=2?0:1;
 return [...auto,...man].sort((x,y)=>weight(x)-weight(y)||Date.parse(y.date)-Date.parse(x.date));
}
// Exercices à refaire : ceux dont la DERNIÈRE tentative est encore une erreur.
export function errorExercises(exercises, attempts){
 const last=new Map(); for(const a of attempts) if(isSettled(a)) last.set(a.exerciseId,a);
 return exercises.filter(q=>{const a=last.get(q.id);return a&&isError(a);});
}
// Tirage reproductible (graine) pour le mode examen.
export function seededPick(items, n, seed){
 let t=seed>>>0; const rnd=()=>{t+=0x6D2B79F5;let r=Math.imul(t^t>>>15,1|t);r^=r+Math.imul(r^r>>>7,61|r);return((r^r>>>14)>>>0)/4294967296;};
 const a=[...items]; for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
 return a.slice(0,Math.min(n,a.length));
}

// --- Cartes à collectionner (règles) ---
// Une carte par terme du glossaire. On la gagne en réussissant son défi SANS aide ; la rareté monte
// avec des réussites espacées dans le temps (révision espacée) et la réussite du quiz de la notion.
// La rareté ne redescend jamais (c'est une collection) ; une carte peut en revanche être « à réviser ».
export const RARITIES = ['common', 'rare', 'epic', 'legendary'];
export const RARITY_LABEL = {none: 'Non obtenue', common: 'Commune', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire'};
const DAY = 86400000;
export function cardId(term) {
  return term.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
// Défi : retrouver la bonne définition parmi celles d'autres termes du même domaine.
export function cardChallenge(card, cards, seed) {
  const same = cards.filter(c => c.id !== card.id && c.set === card.set);
  const pool = same.length >= 2 ? same : cards.filter(c => c.id !== card.id);
  const distractors = seededPick(pool, 2, seed).map(c => c.short);
  const options = seededPick([card.short, ...distractors].map((t, k) => ({t, k})), 3, seed + 1);
  return {prompt: `Quelle est la bonne définition de « ${card.term} » ?`, options: options.map(o => o.t), answer: options.findIndex(o => o.k === 0)};
}
// Rareté obtenue à partir du journal des défis de cette carte et du score du quiz de sa notion (0..1).
export function cardRarity(log, unitScore = 0) {
  const ok = log.filter(e => e.ok && !e.assisted).map(e => Date.parse(e.date)).sort((a, b) => a - b);
  if (!ok.length) return 'none';
  const span = (ok.at(-1) - ok[0]) / DAY;
  const days = new Set(ok.map(t => new Date(t).toISOString().slice(0, 10))).size;
  if (ok.length >= 4 && days >= 3 && span >= 14 && unitScore >= 0.8) return 'legendary';
  if (ok.length >= 3 && days >= 3 && span >= 7 && unitScore >= 0.6) return 'epic';
  if (ok.length >= 2 && days >= 2 && span >= 3) return 'rare';
  return 'common';
}
// Ce qu'il manque pour la rareté suivante (texte pour l'interface).
export function cardNext(log, unitScore = 0) {
  const r = cardRarity(log, unitScore);
  const ok = log.filter(e => e.ok && !e.assisted).map(e => Date.parse(e.date)).sort((a, b) => a - b);
  const span = ok.length ? Math.floor((ok.at(-1) - ok[0]) / DAY) : 0;
  if (r === 'none') return 'Réussis son défi sans aide.';
  if (r === 'common') return `Réussis-le de nouveau au moins 3 jours après la première fois (écart actuel : ${span} j).`;
  if (r === 'rare') return `3 réussites sur 3 jours différents, étalées sur 7 jours, et 60 % du quiz de la notion (écart : ${span} j).`;
  if (r === 'epic') return `4 réussites sur 14 jours et 80 % du quiz de la notion (écart : ${span} j).`;
  return 'Rareté maximale.';
}
// À réviser : dernier défi raté, ou dernière réussite trop ancienne pour sa rareté.
export function cardDue(log, now = Date.now()) {
  if (!log.length) return false;
  const last = log.at(-1);
  if (!last.ok) return true;
  const wait = {common: 3, rare: 7, epic: 14, legendary: 30}[cardRarity(log, 1)] || 3;
  return now - Date.parse(last.date) >= wait * DAY;
}
