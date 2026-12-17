import type { Express } from 'express';
import { ELEMENTS, ELEMENT_BY_NUMBER } from './src/data/elements.ts';
import {encode} from './encoder.ts';

const topics = {
  yellow: ['Why is gold yellow?', 'What gives gold its golden color?'],
  liquid: ['Why is mercury liquid at room temperature?'],
  noble: ["Why don't noble gases react?",'Why are noble gases so stable and inert?'],
  heavy: ['How are elements heavier than iron formed?', 'How are heavy elements made in stars?'],
  bonding: ['What is hydrogen bonding?', 'Explain hydrogen bonds in water'],
  hybrid: ['Explain carbon hybridization','What are sp sp2 and sp3 orbitals in carbon?'],
  ionic: ['What is the difference between ionic and covalent bonds?'],
  isotopes: ['What are isotopes?'],
  number: ['What is the atomic number?', 'How many protons does it have?'],
  symbol: ['What is its chemical symbol?', 'How is it abbreviated?'],
  mass: ['How heavy is an atom?', 'What is its atomic weight or mass?'],
  melt: ['When does it melt?', 'What is the melting point?'],
  boil: ['What is its boiling point?', 'When does it turn to vapor?'],
  density: ['How dense is it? What is the density?'],
  discovery: ['Who discovered it and when?', 'Tell me the history of its discovery'],
  origin: ['How did the universe create this element?', 'Where does it come from in space?'],
  uses: ['Where do we encounter this element in everyday life?', 'What is it used for?', 'Give practical applications'],
  electrons: ['What is its electron configuration?', 'How many electrons in its shells?'],
  group: ['Where is it on the periodic table?', 'What group and period is it in?'],
  phase: ['Is it a solid liquid or gas?'],
  summary: ['What makes this element chemically distinctive?', 'Tell me about this element', 'What are its properties?'],
};
type Topic = keyof typeof topics;
const facts: Partial<Record<Topic,string>> = {
 yellow:'Gold absorbs some of the blue part of visible light. Relativistic effects on its electrons shift the energy of an electronic transition into the visible range, so the reflected light looks yellow.',
 liquid:'Mercury atoms bind weakly to one another because their outer 6s electrons are tightly held. Its melting point is about −39 °C, so it is liquid at room temperature. Mercury vapor is toxic.',
 noble:'Noble gases have filled outer electron shells. Losing or gaining electrons usually costs too much energy, though heavier noble gases such as xenon can form compounds.',
 heavy:'Many nuclei heavier than iron form by capturing neutrons. Slow capture occurs in aging stars, while rapid capture can occur in neutron star mergers. Subsequent radioactive decays create new elements.',
 bonding:'A hydrogen bond is an attraction between a partially positive hydrogen bonded to an electronegative atom and an electron-rich site nearby. In water, a hydrogen on one molecule attracts the oxygen on another.',
 hybrid:'Carbon can mix its valence orbitals to form sp³, sp² or sp hybrids. These give tetrahedral, trigonal planar or linear arrangements, as in methane, ethene and ethyne respectively.',
 ionic:'Ionic bonding is the attraction between oppositely charged ions, as in sodium chloride. Covalent bonding involves shared electron pairs, as in a hydrogen molecule.',
 isotopes:'Isotopes have the same number of protons but different numbers of neutrons. Carbon-12 and carbon-14 both have six protons, with six and eight neutrons respectively.',
};
const index = (async()=>{
  const rows:{topic:Topic,vector:Float32Array}[]=[];
  for(const topic of Object.keys(topics) as Topic[]) {
    for(const prompt of topics[topic]) rows.push({topic,vector:await encode(prompt)});
  }
  return rows;
})();
const names = new Map(ELEMENTS.map(e=>[e.name.toLowerCase(),e]));
for(const [alt,num] of [['aluminum',13],['sulphur',16],['cesium',55]] as const) names.set(alt,ELEMENT_BY_NUMBER[num]);
function findElement(text:string) {
  const words = text.match(/[a-z]+/gi) ?? [];
  for(const word of words) if(names.has(word.toLowerCase())) return names.get(word.toLowerCase());
  return ELEMENTS.find(e=>words.some(w=>w===e.symbol && !['I','In','As','At','Be','He','No','Am'].includes(w)));
}
const fallback = 'Try selecting an element and asking about its discovery, uses, mass or electrons. I can also explain topics like noble gases and hydrogen bonding.';
export async function answer(q:string, element:number, previous:string, lang:string) {
  const el = findElement(q) ?? ELEMENT_BY_NUMBER[element] ?? findElement(previous);
  const input = await encode(q);
  let best = -1;
  let topic:Topic='summary';
  for(const row of await index) {
    const score = input.reduce((s,x,i)=>s+x*row.vector[i],0);
    if(score>best) { best=score; topic=row.topic; }
  }
  if(/atomic number|protons|परमाणु क्रमांक|పరమాణు సంఖ్య/i.test(q)) topic='number';
  else if(/symbol|प्रतीक|సంకేతం/i.test(q)) topic='symbol';
  else if(/atomic (mass|weight)|परमाणु द्रव्यमान|పరమాణు ద్రవ్యరాశి/i.test(q)) topic='mass';
  else if(/what makes .*chemically distinctive/i.test(q)) topic='summary';
  else if(/how did the universe create/i.test(q)) topic='origin';
  else if(/where do we encounter/i.test(q)) topic='uses';
  else if(facts[topic] && best>0.61 && (!el || !findElement(q) ||
    ({yellow:79,liquid:80,bonding:1,hybrid:6,heavy:26} as Partial<Record<Topic,number>>)[topic]===el.atomicNumber || topic==='noble' && el.category==='noble-gas')) return facts[topic];
  else if(best<0.32 || facts[topic]) topic='summary';
  if(!el) return fallback;
  const n = el.name+' ('+el.symbol+')';
  const value = (label:string,v:number|null,unit:string)=>v==null ? n+': '+label+' is unavailable.' : n+': '+label+' is '+v+' '+unit+'.';
  const words = lang==='hi' ? ['प्रतीक','परमाणु क्रमांक','परमाणु द्रव्यमान'] : lang==='te' ? ['సంకేతం','పరమాణు సంఖ్య','పరమాణు ద్రవ్యరాశి'] : ['Symbol','Atomic number','Atomic mass'];
  switch(topic) {
    case 'number': return n+' · '+words[1]+': '+el.atomicNumber;
    case 'symbol': return el.name+' · '+words[0]+': '+el.symbol;
    case 'mass': return n+' · '+words[2]+': '+(el.atomicMass==null?'—':el.atomicMass+' u');
    case 'melt': return value(el.sublimates?'sublimation temperature':'melting point',el.meltingPointK,'K');
    case 'boil': return value('boiling point',el.boilingPointK,'K');
    case 'density': return value('density',el.densityGcm3,'g/cm³');
    case 'uses': return n+' — '+(el.whereYouMeetIt.slice(0,2).map(w=>w.place+': '+w.detail).join(' ')||el.summary);
    case 'discovery': return n+' — '+el.discoverer+' ('+el.discoveryYearLabel+'). '+el.discoveryStory;
    case 'origin': return n+' — main origin in the table: '+el.cosmicOrigin.replaceAll('-',' ')+'.';
    case 'electrons': return n+' — '+el.electronConfiguration+'. Electrons per shell: '+el.shells.join(', ')+'.';
    case 'phase': return n+' — phase at standard temperature and pressure: '+el.phaseSTP+'.';
    case 'group': return n+' — period '+el.period+(el.group?', group '+el.group:'')+', '+el.block+' block.';
    default: return n+' — '+el.summary+' Atomic number: '+el.atomicNumber+'.';
  }
}

export function registerGuide(app:Express) {
 const counts=new Map<string,number>();
 let minute=0, active=0;
 app.post('/api/ask',async(req,res)=>{
   res.set('Cache-Control','no-store');
   const {question,history,element,language}=req.body??{};
   if(typeof question!=='string'||!question.trim()||question.length>400) {
     res.status(400).json({error:'Enter a question of up to 400 characters.'}); return;
   }
   const now=Math.floor(Date.now()/60000);
   if(now!==minute){counts.clear(); minute=now;}
   const ip=req.ip||'unknown', count=counts.get(ip)||0;
   if(active>=3||count>=10){res.status(429).json({error:'Please retry shortly.'});return;}
   counts.set(ip,count+1);
   active++;
   try {
     const previous=Array.isArray(history)?history.slice(-4).reverse().filter(h=>h?.role==='user'&&typeof h.text==='string').map(h=>h.text.slice(0,400)).join(' '):'';
     res.json({answer:await answer(question.trim(),Number.isInteger(element)?element:0,previous,language)});
   } catch {res.status(503).json({error:'The guide is temporarily unavailable.'});}
   finally {active--;}
 });
}

