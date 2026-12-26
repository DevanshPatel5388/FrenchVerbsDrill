/** @file Verb data and conjugation rules. */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pickOne=a=>a[Math.random()*a.length|0];

/* ---------- verbs ---------- */
const DATA={
er:"parler=to speak, to talk|aimer=to like, to love|habiter=to live (in a place)|travailler=to work|regarder=to watch, to look at|écouter=to listen to|chanter=to sing|danser=to dance|jouer=to play|étudier=to study|donner=to give|trouver=to find|chercher=to look for|demander=to ask|penser=to think|marcher=to walk|fermer=to close|cuisiner=to cook|déjeuner=to have lunch|dîner=to have dinner|visiter=to visit (a place)|oublier=to forget|porter=to wear, to carry|apporter=to bring|aider=to help|adorer=to adore|détester=to hate|préparer=to prepare|laver=to wash|montrer=to show|expliquer=to explain|raconter=to tell (a story)|décider=to decide|inviter=to invite|gagner=to win, to earn|dépenser=to spend (money)|économiser=to save (money)|louer=to rent|réserver=to book|utiliser=to use|quitter=to leave|rencontrer=to meet|sauter=to jump|pleurer=to cry|rêver=to dream|pousser=to push|tirer=to pull|couper=to cut|casser=to break|compter=to count|conseiller=to advise|refuser=to refuse|accepter=to accept|continuer=to continue|améliorer=to improve|augmenter=to increase|annuler=to cancel|allumer=to turn on|réparer=to repair|imprimer=to print|emprunter=to borrow|prêter=to lend|remercier=to thank|terminer=to finish, to end|arriver=to arrive|entrer=to enter|rester=to stay|tomber=to fall|manger=to eat|nager=to swim|voyager=to travel|changer=to change|partager=to share|ranger=to tidy up|télécharger=to download|commencer=to start|avancer=to move forward|lancer=to throw, to launch|placer=to place",
ir:"finir=to finish|choisir=to choose|réussir=to succeed|remplir=to fill|grandir=to grow up|grossir=to gain weight|maigrir=to lose weight|rougir=to blush|réfléchir=to think over|obéir=to obey|désobéir=to disobey|punir=to punish|bâtir=to build|établir=to establish|agir=to act|réagir=to react|avertir=to warn|guérir=to heal, to recover|nourrir=to feed|saisir=to grab|applaudir=to applaud|ralentir=to slow down|vieillir=to grow old|atterrir=to land|franchir=to cross, to get over|fournir=to provide|garantir=to guarantee|investir=to invest|salir=to make dirty|rafraîchir=to refresh, to cool|accomplir=to accomplish|définir=to define|démolir=to demolish|unir=to unite",
re:"attendre=to wait for|vendre=to sell|entendre=to hear|perdre=to lose|répondre=to answer|rendre=to give back|défendre=to defend, to forbid|mordre=to bite|tondre=to mow, to shear|fondre=to melt|pendre=to hang|dépendre=to depend|tendre=to stretch, to hold out|étendre=to spread out|prétendre=to claim|suspendre=to suspend, to hang up|confondre=to confuse, to mix up|correspondre=to correspond|répandre=to spill, to spread|fendre=to split|tordre=to twist|revendre=to resell",
rf:"se laver=to wash oneself|se coucher=to go to bed|se réveiller=to wake up|s’habiller=to get dressed|se reposer=to rest|se dépêcher=to hurry|s’amuser=to have fun|se brosser=to brush oneself|se préparer=to get ready|se raser=to shave|se maquiller=to put on makeup|se cacher=to hide|se fâcher=to get angry|s’arrêter=to stop|se marier=to get married|se doucher=to take a shower|s’installer=to settle in|se tromper=to make a mistake|se blesser=to get hurt|s’excuser=to apologize|se concentrer=to concentrate|se disputer=to argue|s’occuper=to take care of (things)|se peigner=to comb one’s hair|se détendre=to relax|se perdre=to get lost|s’entendre=to get along|se réunir=to get together"
};
const TYPES={er:"-er verbs",ir:"-ir verbs",re:"-re verbs",rf:"Reflexive"};
const TENSES={pr:"Présent",pc:"Passé composé",im:"Imparfait",fu:"Futur simple",co:"Conditionnel"};
const ETRE_VERBS=["arriver","entrer","rester","tomber"];
const VERBS=Object.entries(DATA).flatMap(([t,s])=>s.split("|").map(x=>{const[v,en]=x.split("=");return{v,en,t}}));

/* ---------- conjugation ---------- */
const SUBJ=["je","tu","il","elle","nous","vous","ils","elles"];
const PERSON=[0,1,2,2,3,4,5,5];
const PRES={er:["e","es","e","ons","ez","ent"],ir:["is","is","it","issons","issez","issent"],re:["s","s","","ons","ez","ent"]};
const IMP=["ais","ais","ait","ions","iez","aient"],FUT=["ai","as","a","ons","ez","ont"];
const AVOIR=["ai","as","a","avons","avez","ont"],ETRE=["suis","es","est","sommes","êtes","sont"];
const PRON=["me","te","se","nous","vous","se"];
const vowel=w=>/^[aeiouhàâéèêëîïôûù]/i.test(w);
function parts(x){
  const base=x.v.replace(/^(se |s’)/,""),kind=base.slice(-2),stem=base.slice(0,-2);
  return{base,kind,stem,refl:x.t==="rf",ger:base.endsWith("ger"),cer:base.endsWith("cer"),etre:x.t==="rf"||ETRE_VERBS.includes(x.v),
    pp:stem+{er:"é",ir:"i",re:"u"}[kind],fut:kind==="re"?base.slice(0,-1):base};
}
/* all accepted forms for one subject; the first one is the one shown */
function forms(x,tense,s){
  const q=parts(x),p=PERSON[s];
  const soft=(root,end)=>{
    if(q.ger&&/^[ao]/.test(end))return root+"e"+end;
    if(q.cer&&/^[ao]/.test(end))return root.slice(0,-1)+"ç"+end;
    return root+end;
  };
  let list,after="";
  if(tense==="pr")list=[soft(q.stem,PRES[q.kind][p])];
  else if(tense==="im")list=[soft(q.stem+(q.kind==="ir"?"iss":""),IMP[p])];
  else if(tense==="fu")list=[q.fut+FUT[p]];
  else if(tense==="co")list=[q.fut+IMP[p]];
  else{
    const aux=q.etre?ETRE[p]:AVOIR[p];
    const ends=!q.etre?[""]:[["","e"],["","e"],[""],["e"],["s","es"],["s","es","","e"],["s"],["es"]][s];
    list=ends.map(e=>aux+" "+q.pp+e);
  }
  if(q.refl){
    const pro=PRON[p];
    list=list.map(f=>(pro.length===2&&vowel(f))?pro[0]+"’"+f:pro+" "+f);
  }
  return list;
}
const subjectFor=(s,form)=>s===0&&vowel(form)?"j’":SUBJ[s];
const full=(s,form)=>{const j=subjectFor(s,form);return j+(j.endsWith("’")?"":" ")+form};
function explain(x,tense,s){
  const q=parts(x),out=[];
  if(tense==="pr")out.push(`Drop -${q.kind} (stem: ${q.stem}-). Add ${q.kind==="er"?"e, es, e, ons, ez, ent":q.kind==="ir"?"is, is, it, issons, issez, issent":"s, s, (nothing), ons, ez, ent"}.`);
  if(tense==="im")out.push(`Take the present nous stem (${q.stem}${q.kind==="ir"?"iss":""}-). Add ais, ais, ait, ions, iez, aient.`);
  if(tense==="fu")out.push(`Future stem: ${q.fut}- (the infinitive${q.kind==="re"?" without the final e":""}). Add ai, as, a, ons, ez, ont.`);
  if(tense==="co")out.push(`Future stem ${q.fut}- plus the imparfait endings: ais, ais, ait, ions, iez, aient.`);
  if(tense==="pc"){
    out.push(`Present of ${q.etre?"être":"avoir"} plus the past participle ${q.pp}.`);
    if(q.etre)out.push("With être, the participle agrees: add e for feminine, s for plural.");
  }
  if(q.refl)out.push("Reflexive: put me, te, se, nous, vous, se before the verb"+(tense==="pc"?" être.":"."));
  if((q.ger||q.cer)&&(tense==="pr"||tense==="im"))out.push(q.ger?"-ger verbs keep an e before a and o.":"-cer verbs change c to ç before a and o.");
  return out.join(" ");
}

