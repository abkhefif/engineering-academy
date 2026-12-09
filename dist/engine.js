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
