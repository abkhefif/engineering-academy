import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validatePack,mergeExercises,progress,orderExercises,decode16,bitResult,confidenceCase,errorNotebook,errorExercises,seededPick,isError} from '../dist/engine.js';
const pack=JSON.parse(fs.readFileSync(new URL('../dist/exercises.json',import.meta.url)));
test('all shipped exercises validate',()=>assert.equal(validatePack(pack).exercises.length,pack.exercises.length));
test('invalid answer and duplicate ids rejected',()=>{const q=pack.exercises.find(q=>q.type==='mcq');assert.throws(()=>validatePack({schemaVersion:1,exercises:[{...q,answer:99}]}));assert.throws(()=>validatePack({schemaVersion:1,exercises:[q,q]}));});
test('content upgrades preserve stable ids and ignore downgrades',()=>{const q=pack.exercises[0];const up=q.version+1;assert.equal(mergeExercises([q],[{...q,version:up}])[0].version,up);assert.equal(mergeExercises([{...q,version:up}],[q])[0].version,up);});
test('spaced reviews reset after assisted or failed attempt',()=>{const a={skill:'x',date:'2026-12-09T12:00:00Z',score:10,assisted:false,exerciseId:'a',kind:'code'};let p=progress([a], 'x');assert.equal(p.due-Date.parse(a.date),86400000);p=progress([a,a],'x');assert.equal(p.due-Date.parse(a.date),3*86400000);assert.equal(progress([a,{...a,assisted:true}],'x').streak,0);assert.equal(progress([a,{...a,score:2}],'x').status,'Compréhension partielle');assert.notEqual(progress(Array(20).fill(a),'x').status,'Maîtrise vérifiée');});
test('overdue skills precede new skills',()=>{const a={skill:'old',date:'2020-01-01',score:0,assisted:false};assert.equal(orderExercises([{id:'b',skill:'new'},{id:'a',skill:'old'}],[a])[0].id,'a');});
test('binary arithmetic and byte ordering',()=>{assert.equal(decode16(18,52),4660);assert.equal(decode16(18,52,true),13330);assert.equal(bitResult(255,1,'<<'),254);assert.equal(bitResult(0,0,'NOT'),255);assert.equal(bitResult(170,15,'AND'),10);});
test('every starter exercise supports recognition and recall',()=>{
 for(const q of pack.exercises){
  assert.ok(q.options.length>=3, q.id);
  assert.ok(q.answer>=0 && q.answer<q.options.length, q.id);
 }
});
test('oral recall remains self-assessed understanding',()=>{
 const attempt={skill:'x',date:'2026-12-09',score:10,assisted:false,exerciseId:'a',kind:'recall'};
 assert.equal(progress([attempt],'x').status,'Compréhension correcte');
 const q=pack.exercises.find(q=>q.type==='code');
 assert.throws(()=>validatePack({schemaVersion:1,exercises:[{...q,answer:99}]}));
});

test('confidence cases cross correctness and declared confidence',()=>{
 const base={assessment:'QCM automatique',lucky:false};
 assert.equal(confidenceCase({...base,score:10,confidence:3}),'Juste et sûr');
 assert.equal(confidenceCase({...base,score:10,confidence:1}),'Juste mais hésitant');
 assert.equal(confidenceCase({...base,score:0,confidence:3}),'Erreur avec assurance');
 assert.equal(confidenceCase({...base,score:0,confidence:0}),'Erreur reconnue');
 assert.equal(confidenceCase({...base,score:10,confidence:3,lucky:true}),'Erreur avec assurance');
 assert.equal(confidenceCase({score:0,confidence:3,assessment:'À auto-évaluer'}),null);
 assert.equal(confidenceCase({...base,score:10}),null);
});
test('lucky answers never count toward the independent streak',()=>{
 const a={skill:'s',date:'2026-12-09T10:00:00Z',score:10,assisted:false,exerciseId:'e',kind:'mcq'};
 assert.equal(progress([a,a],'s').streak,2);
 assert.equal(progress([a,{...a,lucky:true}],'s').streak,0);
});
test('error notebook puts confident errors first and ignores pending self-assessments',()=>{
 const t=(id,score,confidence,date,assessment='QCM automatique')=>({id,exerciseId:id,skill:'s',title:id,response:'r',reference:'c',date,score,confidence,assessment,error:'x'});
 const nb=errorNotebook([t('ok',10,3,'2026-12-01'),t('unsure',0,0,'2026-12-03'),t('sure',0,3,'2026-12-02'),t('pending',0,3,'2026-12-04','À auto-évaluer')],[{id:'m',date:'2026-12-05',skill:'s',title:'m',response:'r',reference:'c',confidence:1}]);
 assert.deepEqual(nb.map(e=>e.id),['sure','m','unsure']);
});
test('only exercises whose last settled attempt failed are proposed again',()=>{
 const ex=[{id:'a'},{id:'b'},{id:'c'}];
 const at=[{exerciseId:'a',score:0,assessment:'QCM automatique'},{exerciseId:'a',score:10,assessment:'QCM automatique'},{exerciseId:'b',score:3,assessment:'Examen'},{exerciseId:'c',score:0,assessment:'À auto-évaluer'}];
 assert.deepEqual(errorExercises(ex,at).map(q=>q.id),['b']);
});
test('seeded pick is reproducible, bounded and a permutation subset',()=>{
 const items=Array.from({length:20},(_,i)=>i);
 assert.deepEqual(seededPick(items,5,42),seededPick(items,5,42));
 assert.notDeepEqual(seededPick(items,20,1),seededPick(items,20,2));
 assert.equal(seededPick(items,50,3).length,20);
 assert.equal(new Set(seededPick(items,20,7)).size,20);
});
test('every shipped MCQ has balanced option lengths',()=>{
 // Réponses courtes (valeurs numériques, ordres d’affichage) exemptées ; sinon la bonne réponse ne doit pas se deviner à la longueur.
 for(const q of pack.exercises){const L=q.options.map(o=>o.length);if(Math.max(...L)<=16)continue;assert.ok(Math.max(...L)<=2*Math.min(...L),q.id+' '+L);}
});
const courses=JSON.parse(fs.readFileSync(new URL('../dist/courses.json',import.meta.url)));
test('every course unit references existing quiz questions and has valid checks',()=>{
 const ids=new Set(pack.exercises.map(q=>q.id));
 for(const c of courses.courses)for(const u of c.units){
  assert.ok(u.quiz.length>=3,u.id);for(const id of u.quiz)assert.ok(ids.has(id),id);
  for(const card of u.cards){assert.ok(['text','widget','check'].includes(card.type),u.id);if(card.type==='check')assert.ok(card.answer>=0&&card.answer<card.options.length,u.id);}
 }
});
