/** @file Verb data and conjugation rules. */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pickOne=a=>a[Math.random()*a.length|0];

/* ---------- verbs ---------- */
const DATA={
er:"parler=to speak, to talk|aimer=to like, to love|habiter=to live (in a place)|travailler=to work|regarder=to watch, to look at|écouter=to listen to|chanter=to sing|danser=to dance|jouer=to play|étudier=to study|donner=to give|trouver=to find|chercher=to look for|demander=to ask|penser=to think|marcher=to walk|fermer=to close|cuisiner=to cook|déjeuner=to have lunch|dîner=to have dinner|visiter=to visit (a place)|oublier=to forget|porter=to wear, to carry|apporter=to bring|aider=to help|adorer=to adore|détester=to hate|préparer=to prepare|laver=to wash|montrer=to show|expliquer=to explain|raconter=to tell (a story)|décider=to decide|inviter=to invite|gagner=to win, to earn|dépenser=to spend (money)|économiser=to save (money)|louer=to rent|réserver=to book|utiliser=to use|quitter=to leave|rencontrer=to meet|sauter=to jump|pleurer=to cry|rêver=to dream|pousser=to push|tirer=to pull|couper=to cut|casser=to break|compter=to count|conseiller=to advise|refuser=to refuse|accepter=to accept|continuer=to continue|améliorer=to improve|augmenter=to increase|annuler=to cancel|allumer=to turn on|réparer=to repair|imprimer=to print|emprunter=to borrow|prêter=to lend|remercier=to thank|terminer=to finish, to end|arriver=to arrive|entrer=to enter|rester=to stay|tomber=to fall|manger=to eat|nager=to swim|voyager=to travel|changer=to change|partager=to share|ranger=to tidy up|télécharger=to download|commencer=to start|avancer=to move forward|lancer=to throw, to launch|placer=to place|accompagner=to accompany|actualiser=to bring up to date|afficher=to post, to display|apprécier=to appreciate, to value|bavarder=to chat|cesser=to stop|cliquer=to click|coller=to paste, to stick|copier=to copy|créer=to create|déboguer=to debug|déposer=to drop off|désirer=to desire, to want|dessiner=to draw|discuter=to discuss|éditer=to edit|emporter=to take away, to carry off|enseigner=to teach|exporter=to export|fonder=to found|formater=to format|frapper=to strike, to hit|garder=to keep|glisser=to slip, to slide, to swipe|hésiter=to hesitate|importer=to import|installer=to install|laisser=to leave, to let|monter=to go up|naviguer=to surf the web, to navigate|organiser=to organize|passer=to pass, to spend (time)|photocopier=to photocopy|pratiquer=to practise|présenter=to present|rentrer=to return, to go back|retourner=to return, to go back|retrouver=to meet (by appointment)|rouler=to move, to travel (vehicle)|saluer=to greet|sauvegarder=to save (a file)|supporter=to bear, to stand|supprimer=to delete, to cancel|surfer=to surf the web|téléphoner=to phone|texter=to text|tourner=to turn|traverser=to cross|tweeter=to tweet|voler=to fly",
ir:"finir=to finish|choisir=to choose|réussir=to succeed|remplir=to fill|grandir=to grow up|grossir=to gain weight|maigrir=to lose weight|rougir=to blush|réfléchir=to think over|obéir=to obey|désobéir=to disobey|punir=to punish|bâtir=to build|établir=to establish|agir=to act|réagir=to react|avertir=to warn|guérir=to heal, to recover|nourrir=to feed|saisir=to grab|applaudir=to applaud|ralentir=to slow down|vieillir=to grow old|atterrir=to land|franchir=to cross, to get over|fournir=to provide|garantir=to guarantee|investir=to invest|salir=to make dirty|rafraîchir=to refresh, to cool|accomplir=to accomplish|définir=to define|démolir=to demolish|unir=to unite|gémir=to moan|mincir=to get thin, to slim down|périr=to perish|réunir=to bring together, to gather",
re:"attendre=to wait for|vendre=to sell|entendre=to hear|perdre=to lose|répondre=to answer|rendre=to give back|défendre=to defend, to forbid|mordre=to bite|tondre=to mow, to shear|fondre=to melt|pendre=to hang|dépendre=to depend|tendre=to stretch, to hold out|étendre=to spread out|prétendre=to claim|suspendre=to suspend, to hang up|confondre=to confuse, to mix up|correspondre=to correspond|répandre=to spill, to spread|fendre=to split|tordre=to twist|revendre=to resell|descendre=to go down|interrompre=to interrupt|rompre=to break, to break off",
rf:"se laver=to wash oneself|se coucher=to go to bed|se réveiller=to wake up|s’habiller=to get dressed|se reposer=to rest|se dépêcher=to hurry|s’amuser=to have fun|se brosser=to brush oneself|se préparer=to get ready|se raser=to shave|se maquiller=to put on makeup|se cacher=to hide|se fâcher=to get angry|s’arrêter=to stop|se marier=to get married|se doucher=to take a shower|s’installer=to settle in|se tromper=to make a mistake|se blesser=to get hurt|s’excuser=to apologize|se concentrer=to concentrate|se disputer=to argue|s’occuper=to take care of (things)|se peigner=to comb one’s hair|se détendre=to relax|se perdre=to get lost|s’entendre=to get along|se réunir=to get together"
};
const TYPES={er:"-er verbs",ir:"-ir verbs",re:"-re verbs",rf:"Reflexive",irr:"Irregular",sc:"Spelling change"};
const TENSES={pr:"Présent",pc:"Passé composé",im:"Imparfait",fu:"Futur simple",co:"Conditionnel"};
const ETRE_VERBS=["arriver","entrer","rester","tomber","aller","venir","revenir","devenir","partir","sortir","mourir","naître","monter","descendre","rentrer","retourner"];
/* être when they show movement, avoir when an object follows: both are accepted */
const EITHER_AUX=["monter","descendre","rentrer","retourner","passer"];
const VERBS=[
  /* -ger, -cer and rompre verbs follow the regular endings but change spelling, so they are filed under sc */
  ...Object.entries(DATA).flatMap(([t,s])=>s.split("|").map(x=>{const[v,en]=x.split("=");return{v,en,t:(t==="er"&&/[gc]er$/.test(v))||(t==="re"&&v.endsWith("rompre"))?"sc":t}})),
  ...TABLE.map(([v,en,t,p,i,f,k])=>({v,en,t,p:p.split(" "),i,f,k:k.split(" ")}))
];

/* ---------- conjugation ---------- */
const SUBJ=["je","tu","il","elle","nous","vous","ils","elles"];
const PERSON=[0,1,2,2,3,4,5,5];
const PRES={er:["e","es","e","ons","ez","ent"],ir:["is","is","it","issons","issez","issent"],re:["s","s","","ons","ez","ent"]};
const IMP=["ais","ais","ait","ions","iez","aient"],FUT=["ai","as","a","ons","ez","ont"];
const AVOIR=["ai","as","a","avons","avez","ont"],ETRE=["suis","es","est","sommes","êtes","sont"];
const PRON=["me","te","se","nous","vous","se"];
const vowel=w=>/^[aeiouhàâéèêëîïôûù]/i.test(w);
/* participle to accept with être, by subject: 0 m.sg, 1 m.pl, 2 f.sg, 3 f.pl */
const AGREE=[[0,2],[0,2],[0],[2],[1,3],[1,3,0,2],[1],[3]];
/** @brief Stem, participle and auxiliary facts about a verb. */
function parts(x){
  const base=x.v.replace(/^(se |s’)/,""),kind=base.slice(-2),stem=base.slice(0,-2),refl=base!==x.v;
  const pp=x.k?x.k[0]:stem+{er:"é",ir:"i",re:"u"}[kind];
  return{base,kind,stem,refl,pp,ger:base.endsWith("ger"),cer:base.endsWith("cer"),etre:refl||ETRE_VERBS.includes(x.v),
    k:x.k||[pp,pp+"s",pp+"e",pp+"es"],fut:x.f||(kind==="re"?base.slice(0,-1):base)};
}
/** @brief Second accepted spelling of a form (paie/paye, préfèrerai, connait), or the form itself. */
function variant(q,tense,f){
  if(q.base.endsWith("ayer")){
    if(tense==="pr")return f.replace(/ay(?=(e|es|ent)$)/,"ai");
    if(tense==="fu"||tense==="co")return f.replace("ayer","aier");
  }
  if((tense==="fu"||tense==="co")&&/é[^aeiouàâéèêëîïôûù]+er$/.test(q.base))return f.replace(/é(?=[^aeiouàâéèêëîïôûù]+er[aio])/,"è");
  return f.replace(/([ao])î(?=t)/,"$1i");
}
/* all accepted forms for one subject; the first one is the one shown */
function forms(x,tense,s){
  const q=parts(x),p=PERSON[s];
  const soft=(root,end)=>{
    if(q.ger&&/^[ao]/.test(end))return root+"e"+end;
    if(q.cer&&/^[ao]/.test(end))return root.slice(0,-1)+"ç"+end;
    return root+end;
  };
  let list;
  /* rompre and interrompre add t: il rompt */
  if(tense==="pr")list=[x.p?x.p[p]:soft(q.stem,PRES[q.kind][p])+(p===2&&q.base.endsWith("rompre")?"t":"")];
  else if(tense==="im"){
    if(x.i)list=[(IMP[p][0]==="i"?x.i.replace(/ge$/,"g"):x.i)+IMP[p]];
    else list=[soft(q.stem+(q.kind==="ir"?"iss":""),IMP[p])];
  }
  else if(tense==="fu")list=[q.fut+FUT[p]];
  else if(tense==="co")list=[q.fut+IMP[p]];
  else{
    const aux=q.etre?ETRE[p]:AVOIR[p];
    list=(q.etre?AGREE[s]:[0]).map(n=>aux+" "+q.k[n]);
    if(EITHER_AUX.includes(x.v))list.push(...(q.etre?[0]:AGREE[s]).map(n=>(q.etre?AVOIR:ETRE)[p]+" "+q.k[n]));
  }
  if(tense!=="pc")list=[...new Set([list[0],variant(q,tense,list[0])])];
  if(q.refl){
    const pro=PRON[p];
    list=list.map(f=>(pro.length===2&&vowel(f))?pro[0]+"’"+f:pro+" "+f);
  }
  return list;
}
const subjectFor=(s,form)=>s===0&&vowel(form)?"j’":SUBJ[s];
const full=(s,form)=>{const j=subjectFor(s,form);return j+(j.endsWith("’")?"":" ")+form};
/** @brief Hint for verbs whose forms come from the table. */
function explainTable(x,q,tense,s){
  const out=[],nous=q.refl?"nous nous "+x.p[3]:"nous "+x.p[3];
  if(tense==="pr"){
    if(x.t==="sc"){
      out.push(q.base.endsWith("yer")?"In -yer verbs, y can become i before a silent e.":/(eler|eter)$/.test(q.base)&&/(ll|tt)e$/.test(x.p[0])?"Double the consonant before a silent ending.":"The stem vowel takes è before a silent ending.");
      out.push("Nous and vous keep the normal stem.");
    }else{
      const other=PERSON[s]===3?"ils "+x.p[5]:nous;
      out.push(`Irregular present. A related form: ${other}.`);
    }
  }
  if(tense==="im")out.push(x.v==="être"?"Être is the one exception: its stem is ét-. Add ais, ais, ait, ions, iez, aient.":`Take the present nous form (${nous}), drop -ons, then add ais, ais, ait, ions, iez, aient.`);
  if(tense==="fu")out.push(`Future stem: ${x.f}-. Add ai, as, a, ons, ez, ont.`);
  if(tense==="co")out.push(`Future stem ${x.f}- plus the imparfait endings: ais, ais, ait, ions, iez, aient.`);
  if(tense==="pc"){
    out.push(`Present of ${q.etre?"être":"avoir"} plus the past participle ${q.pp}.`);
    if(q.etre)out.push("With être, the participle agrees: add e for feminine, s for plural.");
  }
  if(q.refl)out.push("Reflexive: put me, te, se, nous, vous, se before the verb"+(tense==="pc"?" être.":"."));
  return out.join(" ");
}
function explain(x,tense,s){
  const q=parts(x),out=[];
  if(x.p)return explainTable(x,q,tense,s);
  if(tense==="pr")out.push(`Drop -${q.kind} (stem: ${q.stem}-). Add ${q.kind==="er"?"e, es, e, ons, ez, ent":q.kind==="ir"?"is, is, it, issons, issez, issent":"s, s, (nothing), ons, ez, ent"}.`);
  if(tense==="im")out.push(`Take the present nous stem (${q.stem}${q.kind==="ir"?"iss":""}-). Add ais, ais, ait, ions, iez, aient.`);
  if(tense==="fu")out.push(`Future stem: ${q.fut}- (the infinitive${q.kind==="re"?" without the final e":""}). Add ai, as, a, ons, ez, ont.`);
  if(tense==="co")out.push(`Future stem ${q.fut}- plus the imparfait endings: ais, ais, ait, ions, iez, aient.`);
  if(tense==="pc"){
    out.push(`Present of ${q.etre?"être":"avoir"} plus the past participle ${q.pp}.`);
    if(q.etre)out.push("With être, the participle agrees: add e for feminine, s for plural.");
  }
  if(q.refl)out.push("Reflexive: put me, te, se, nous, vous, se before the verb"+(tense==="pc"?" être.":"."));
  if(tense==="pr"&&q.base.endsWith("rompre"))out.push("Rompre verbs add t for il and elle: il rompt.");
  if(tense==="pc"&&EITHER_AUX.includes(x.v))out.push("Movement takes être. With an object it takes avoir. Both are accepted.");
  if((q.ger||q.cer)&&(tense==="pr"||tense==="im"))out.push(q.ger?"-ger verbs keep an e before a and o.":"-cer verbs change c to ç before a and o.");
  return out.join(" ");
}

