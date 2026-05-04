import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

const schema = `
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_sw TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  scenario_count INTEGER DEFAULT 0,
  description TEXT
);

CREATE TABLE IF NOT EXISTS scenarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  title_sw TEXT NOT NULL,
  description TEXT NOT NULL,
  description_sw TEXT NOT NULL,
  keywords TEXT NOT NULL,
  urgency_level TEXT NOT NULL CHECK(urgency_level IN ('low','medium','high','critical')),
  is_critical INTEGER DEFAULT 0,
  step_count INTEGER DEFAULT 0,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE IF NOT EXISTS steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scenario_id INTEGER NOT NULL,
  step_number INTEGER NOT NULL,
  instruction TEXT NOT NULL,
  instruction_sw TEXT NOT NULL,
  duration_seconds INTEGER,
  duration_label TEXT,
  urgency_level TEXT,
  FOREIGN KEY (scenario_id) REFERENCES scenarios(id)
);

CREATE TABLE IF NOT EXISTS improvised_resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scenario_id INTEGER NOT NULL,
  item TEXT NOT NULL,
  alternative TEXT NOT NULL,
  notes TEXT,
  FOREIGN KEY (scenario_id) REFERENCES scenarios(id)
);

CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scenario_id INTEGER,
  query_text TEXT,
  response_type TEXT NOT NULL CHECK(response_type IN ('offline','ai','training')),
  ai_analysis TEXT,
  started_at TEXT NOT NULL,
  completed_at TEXT,
  is_bookmarked INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS user_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

// ---------------------------------------------------------------------------
// Seed data — 11 categories from AidField + merged scenarios
// ---------------------------------------------------------------------------
const seedCategories = [
  { name: 'Cardiac & Breathing',   name_sw: 'Moyo na Kupumua',         icon: 'heart',        color: '#C0392B', description: 'Heart attacks, cardiac arrest, CPR' },
  { name: 'Bleeding & Wounds',     name_sw: 'Kuvuja Damu na Vidonda',   icon: 'water-outline',color: '#D32F2F', description: 'Severe bleeding, cuts, punctures' },
  { name: 'Burns & Scalds',        name_sw: 'Kuungua na Moto',          icon: 'flame',        color: '#FF6F00', description: 'Fire burns, hot liquid scalds, chemical burns' },
  { name: 'Choking',               name_sw: 'Kupaliwa',                 icon: 'alert-circle', color: '#C0392B', description: 'Airway obstruction in adults and children' },
  { name: 'Fractures & Sprains',   name_sw: 'Mifupa na Kuteguka',       icon: 'bandage',      color: '#795548', description: 'Broken bones, dislocations, sprains' },
  { name: 'Poisoning',             name_sw: 'Sumu',                     icon: 'skull',        color: '#7B1FA2', description: 'Ingested, inhaled or absorbed poisons' },
  { name: 'Snake & Animal Bites',  name_sw: 'Kung\'atwa na Wanyama',    icon: 'bug',          color: '#C0392B', description: 'Snake bites, scorpion stings, dog bites' },
  { name: 'Seizures',              name_sw: 'Kifafa na Degedege',       icon: 'flash',        color: '#4527A0', description: 'Epileptic fits, febrile convulsions' },
  { name: 'Allergic Reactions',    name_sw: 'Mzio',                     icon: 'warning',      color: '#00695C', description: 'Mild allergies and anaphylaxis' },
  { name: 'Environmental',         name_sw: 'Mazingira',                icon: 'thermometer',  color: '#F9A825', description: 'Heatstroke, hypothermia, drowning' },
  { name: 'Head & Neurological',   name_sw: 'Kichwa na Neva',           icon: 'medical',      color: '#C62828', description: 'Head injury, concussion, stroke' },
];

const seedScenarios = [
  // Cat 1 — Cardiac & Breathing
  {
    category: 'Cardiac & Breathing', title: 'Cardiac Arrest / CPR', title_sw: 'Moyo Kusimama / CPR',
    description: 'Person collapsed, not breathing', description_sw: 'Mtu ameanguka, hapumui',
    keywords: 'cpr,cardiac,arrest,unconscious,not breathing,heart attack,collapse,stopped breathing,no pulse',
    urgency_level: 'critical', is_critical: 1, step_count: 6,
  },
  // Cat 2 — Bleeding & Wounds
  {
    category: 'Bleeding & Wounds', title: 'Severe Bleeding', title_sw: 'Kuvuja Damu Sana',
    description: 'Heavy blood loss, deep wounds', description_sw: 'Kupoteza damu nyingi, kidonda kikubwa',
    keywords: 'bleeding,blood,cut,wound,severe bleeding,hemorrhage,gushing',
    urgency_level: 'critical', is_critical: 1, step_count: 6,
  },
  // Cat 3 — Burns
  {
    category: 'Burns & Scalds', title: 'Burns & Scalds', title_sw: 'Kuungua na Moto',
    description: 'Fire burns, hot liquid scalds, blisters', description_sw: 'Kuungua kwa moto, maji ya moto, malengelenge',
    keywords: 'burn,scald,fire,hot water,flame,chemical,blister,skin',
    urgency_level: 'high', is_critical: 0, step_count: 5,
  },
  // Cat 4 — Choking
  {
    category: 'Choking', title: 'Choking — Adult', title_sw: 'Kupaliwa — Mtu Mzima',
    description: 'Airway blocked, cannot breathe or speak', description_sw: 'Njia ya hewa imezibwa, hawezi kupumua wala kuongea',
    keywords: 'choking,cannot breathe,throat,swallowed,airway blocked,food stuck',
    urgency_level: 'critical', is_critical: 1, step_count: 6,
  },
  // Cat 5 — Fractures
  {
    category: 'Fractures & Sprains', title: 'Broken Bone / Fracture', title_sw: 'Mfupa Uliovunjika',
    description: 'Bone broken, pain, deformity', description_sw: 'Mfupa umevunjika, maumivu, ulemavu',
    keywords: 'fracture,broken,bone,arm,leg,pain,snap,sprain,dislocation',
    urgency_level: 'medium', is_critical: 0, step_count: 3,
  },
  // Cat 6 — Poisoning
  {
    category: 'Poisoning', title: 'Poisoning', title_sw: 'Sumu',
    description: 'Ingested toxic substance', description_sw: 'Kumeza kitu chenye sumu',
    keywords: 'poisoning,toxic,ingested,swallowed,chemical,overdose,poison',
    urgency_level: 'high', is_critical: 0, step_count: 4,
  },
  // Cat 7 — Snake Bites
  {
    category: 'Snake & Animal Bites', title: 'Snake Bite', title_sw: 'Kung\'atwa na Nyoka',
    description: 'Bitten by venomous snake', description_sw: 'Kung\'atwa na nyoka mwenye sumu',
    keywords: 'snake,bite,venom,poison,fang,reptile',
    urgency_level: 'high', is_critical: 0, step_count: 6,
  },
  // Cat 8 — Seizures
  {
    category: 'Seizures', title: 'Seizure / Epileptic Fit', title_sw: 'Kifafa/Degedege',
    description: 'Convulsions, loss of consciousness', description_sw: 'Mshtuko, kupoteza fahamu',
    keywords: 'seizure,epilepsy,convulsion,fit,shaking,unconscious,febrile',
    urgency_level: 'high', is_critical: 0, step_count: 5,
  },
  // Cat 9 — Allergic
  {
    category: 'Allergic Reactions', title: 'Anaphylaxis / Severe Allergy', title_sw: 'Mzio Mkali',
    description: 'Severe allergic reaction, throat swelling', description_sw: 'Mzio mkali, kuvimba kwa koo',
    keywords: 'allergy,anaphylaxis,allergic,reaction,swelling,hives,epinephrine',
    urgency_level: 'critical', is_critical: 1, step_count: 5,
  },
  // Cat 10 — Environmental
  {
    category: 'Environmental', title: 'Heatstroke', title_sw: 'Jua Kali / Heatstroke',
    description: 'Overheating, high body temperature', description_sw: 'Joto jingi mwilini, uchovu wa jua',
    keywords: 'heatstroke,heat,exhaustion,sunstroke,hot,temperature,overheating',
    urgency_level: 'high', is_critical: 0, step_count: 5,
  },
  // Cat 11 — Head
  {
    category: 'Head & Neurological', title: 'Head Injury / Concussion', title_sw: 'Jeraha la Kichwa',
    description: 'Head trauma, concussion, confusion', description_sw: 'Kiwewe cha kichwa, msongo, kuchanganyikiwa',
    keywords: 'head,injury,concussion,trauma,unconscious,confusion,fall',
    urgency_level: 'high', is_critical: 0, step_count: 5,
  },
];

// Steps keyed by scenario title
const seedSteps: Record<string, any[]> = {
  'Cardiac Arrest / CPR': [
    { n: 1, en: 'Tap shoulders firmly and shout "Are you okay?" Check scene is safe.', sw: 'Piga mabega kwa nguvu na piga kelele "Uko sawa?" Hakikisha eneo ni salama.', dur: null, dl: null, ul: 'critical' },
    { n: 2, en: 'Call 999 or 112 immediately, or ask a bystander to call.', sw: 'Piga simu 999 au 112 mara moja, au omba mshuhudiaji apige simu.', dur: null, dl: null, ul: 'critical' },
    { n: 3, en: 'Place heel of hand on centre of chest. Other hand on top, interlock fingers.', sw: 'Weka kisigino cha mkono katikati ya kifua. Mkono mwingine juu, funga vidole.', dur: null, dl: null, ul: null },
    { n: 4, en: 'Push down hard and fast — at least 5 cm deep, 100–120 times per minute. Let chest fully rise between compressions.', sw: 'Sukuma chini kwa nguvu na haraka — angalau sm 5, mara 100–120 kwa dakika. Acha kifua kipande.', dur: 60, dl: 'Ongoing', ul: 'critical' },
    { n: 5, en: 'After 30 compressions, give 2 rescue breaths if trained. If not, continue compressions only.', sw: 'Baada ya misukumo 30, toa pumzi 2 ukijua jinsi. Ikiwa la, endelea misukumo tu.', dur: null, dl: null, ul: null },
    { n: 6, en: 'Continue until person breathes, emergency services arrive, or you are too exhausted.', sw: 'Endelea hadi mtu apumue, huduma za dharura zifike, au uchoke mno.', dur: null, dl: 'Ongoing', ul: null },
  ],
  'Severe Bleeding': [
    { n: 1, en: 'Wear gloves if available. Use a plastic bag or ask victim to apply pressure themselves.', sw: 'Vaa glavu ikiwa zinapatikana. Tumia mfuko wa plastiki au mwambie mtu ashinikize mwenyewe.', dur: null, dl: null, ul: 'critical' },
    { n: 2, en: 'Apply firm, direct pressure to the wound with a clean cloth or bandage.', sw: 'Shinikiza moja kwa moja kwenye jeraha kwa nguo safi au bandeji.', dur: 30, dl: '30s', ul: 'critical' },
    { n: 3, en: 'If blood soaks through, add MORE material on top. Do NOT remove the first layer.', sw: 'Ikiwa damu inapita, ongeza nyenzo zaidi juu. USIONDOE safu ya kwanza.', dur: null, dl: 'Ongoing', ul: 'critical' },
    { n: 4, en: 'For limb wounds, raise the injured limb above heart level while maintaining pressure.', sw: 'Kwa majeraha ya miguu/mikono, inua kiungo juu ya moyo ukiendelea kushikilia.', dur: 10, dl: '10s', ul: null },
    { n: 5, en: 'If bleeding is life-threatening from a limb, apply a tourniquet 5–7 cm above the wound.', sw: 'Ikiwa damu ni hatari kwa maisha kutoka kiungo, weka kizibo sm 5–7 juu ya jeraha.', dur: null, dl: null, ul: 'critical' },
    { n: 6, en: 'Note the time and call 999 or 112. Keep the person warm and calm.', sw: 'Angalia wakati na piga simu 999 au 112. Mwache mtu awe na joto na utulivu.', dur: null, dl: null, ul: null },
  ],
  'Burns & Scalds': [
    { n: 1, en: 'Remove the person from the heat source. Remove jewellery and clothing near the burn unless stuck to skin.', sw: 'Ondoa mtu kutoka chanzo cha joto. Ondoa vito na nguo karibu na mchomo isipokuwa zimeungana na ngozi.', dur: null, dl: null, ul: 'high' },
    { n: 2, en: 'Cool the burn under cool (NOT cold/ice) running water for at least 20 minutes.', sw: 'Poza mchomo chini ya maji baridi (SI barafu) yanayotiririka kwa angalau dakika 20.', dur: 1200, dl: '20m', ul: 'critical' },
    { n: 3, en: 'Do NOT apply toothpaste, butter, oil, or ice. These make burns worse.', sw: 'USITUMIE dawa ya meno, siagi, mafuta, au barafu. Hizi hufanya michomo kuwa mbaya zaidi.', dur: null, dl: null, ul: null },
    { n: 4, en: 'Cover the burn loosely with clean non-fluffy material — cling film or a clean plastic bag works well.', sw: 'Funika mchomo kwa upole na nyenzo safi — plastiki ya chakula au mfuko safi wa plastiki.', dur: null, dl: null, ul: null },
    { n: 5, en: 'For large, deep, or facial burns — call 999 or 112. Do not burst blisters.', sw: 'Kwa michomo mikubwa, ya kina, au ya uso — piga simu 999 au 112. Usipasue malengelenge.', dur: null, dl: null, ul: 'high' },
  ],
  'Choking — Adult': [
    { n: 1, en: 'Ask "Are you choking?" If they cannot speak, cough, or breathe — act immediately.', sw: 'Uliza "Je, unasongwa?" Ikiwa hawawezi kusema, kukohoa, au kupumua — tenda mara moja.', dur: null, dl: null, ul: 'critical' },
    { n: 2, en: 'Stand behind the person. Give up to 5 firm back blows between the shoulder blades with your heel.', sw: 'Simama nyuma ya mtu. Piga hadi mapigo 5 ya nguvu nyuma kati ya mabega.', dur: 10, dl: '10s', ul: 'high' },
    { n: 3, en: 'If back blows fail, perform abdominal thrusts (Heimlich): wrap arms around their waist from behind.', sw: 'Ikiwa mapigo ya nyuma hayafanyi kazi, fanya msukumo wa tumbo: zungusha mikono kiunoni mwao kutoka nyuma.', dur: null, dl: null, ul: null },
    { n: 4, en: 'Make a fist. Place thumb-side against abdomen, just above navel and below ribcage.', sw: 'Fanya ngumi. Weka kidole gumba upande wa tumbo, juu ya kitovu na chini ya mbavu.', dur: null, dl: null, ul: null },
    { n: 5, en: 'Grasp fist with other hand. Pull sharply inward and upward up to 5 times.', sw: 'Shika ngumi kwa mkono mwingine. Vuta kwa nguvu ndani na juu hadi mara 5.', dur: 15, dl: '15s', ul: 'critical' },
    { n: 6, en: 'Alternate 5 back blows and 5 thrusts until the object dislodges or person loses consciousness.', sw: 'Badilisha mapigo 5 ya nyuma na misukumo 5 hadi kitu kitoke au mtu apoteze fahamu.', dur: null, dl: null, ul: null },
  ],
  'Broken Bone / Fracture': [
    { n: 1, en: 'Keep the injured area still. Do NOT try to straighten or realign the bone.', sw: 'Shikilia eneo lililoomia lisogee. USIJARIBU kunyoosha mfupa.', dur: null, dl: null, ul: null },
    { n: 2, en: 'Support the limb with a sling made from cloth. Apply a cold pack wrapped in cloth to reduce swelling.', sw: 'Tegemeza kiungo kwa kombeo ya kitambaa. Weka pakiti ya baridi iliyofunikwa kupunguza uvimbe.', dur: null, dl: null, ul: 'medium' },
    { n: 3, en: 'Seek medical care. Call 999 if the broken bone is through the skin, or if there is heavy blood loss.', sw: 'Tafuta matibabu. Piga simu 999 ikiwa mfupa umepasuka nje ya ngozi, au ikiwa kuna kupoteza damu nyingi.', dur: null, dl: null, ul: null },
  ],
  'Poisoning': [
    { n: 1, en: 'Call Poison Control (0800721210) or 999. Tell them what was taken, when, and how much.', sw: 'Piga simu Udhibiti wa Sumu (0800721210) au 999. Waambie kilichomezwa, wakati, na kiasi.', dur: null, dl: null, ul: 'critical' },
    { n: 2, en: 'Do NOT induce vomiting unless specifically told to by Poison Control.', sw: 'USISABABISHE kutapika isipokuwa Udhibiti wa Sumu wakuambie.', dur: null, dl: null, ul: 'critical' },
    { n: 3, en: 'If unconscious but breathing, place in recovery position on their side.', sw: 'Ikiwa amepoteza fahamu lakini anapumua, weka nafsi ya kupona — muelekeze pembeni.', dur: null, dl: null, ul: null },
    { n: 4, en: 'Keep the container or packaging to show medical staff what was ingested.', sw: 'Weka chombo au ufungashaji uonyeshe wafanyakazi wa afya kilichomezwa.', dur: null, dl: null, ul: null },
  ],
  'Snake Bite': [
    { n: 1, en: 'Move the person away from the snake. Do NOT attempt to catch or kill the snake.', sw: 'Ondoa mtu mbali na nyoka. USIJARIBU kukamata au kuua nyoka.', dur: null, dl: null, ul: 'high' },
    { n: 2, en: 'Keep the person calm and as still as possible. Movement speeds up venom spread.', sw: 'Mwache mtu awe na utulivu na asimame iwezekanavyo. Harakati huharakisha kuenea kwa sumu.', dur: null, dl: null, ul: null },
    { n: 3, en: 'Remove watches, rings, and tight clothing near the bite before swelling begins.', sw: 'Ondoa saa, pete, na nguo ngumu karibu na meno kabla ya kuvimba kuanza.', dur: null, dl: null, ul: null },
    { n: 4, en: 'Immobilise the bitten limb below heart level using a splint or sling.', sw: 'Simamisha kiungo kilichoumwa chini ya kiwango cha moyo ukitumia gogo au kamba ya nguo.', dur: null, dl: null, ul: null },
    { n: 5, en: 'Do NOT cut the wound, suck the venom, apply a tourniquet, or apply ice.', sw: 'USIKATE jeraha, usifyonze sumu, usiweke kizibo, au usiweke barafu.', dur: null, dl: null, ul: 'critical' },
    { n: 6, en: 'Get to hospital immediately. If safe, photograph the snake for identification.', sw: 'Nenda hospitalini mara moja. Ikiwa salama, piga picha nyoka kwa utambuzi.', dur: null, dl: null, ul: null },
  ],
  'Seizure / Epileptic Fit': [
    { n: 1, en: 'Stay calm. Time the seizure. Do NOT restrain the person.', sw: 'Tulia. Angalia muda wa mshtuko. USIMZUIE mtu.', dur: null, dl: null, ul: null },
    { n: 2, en: 'Clear the area of hard or sharp objects. Place something soft under their head.', sw: 'Ondoa vitu vikali au vyenye ncha karibu. Weka kitu laini chini ya kichwa chao.', dur: null, dl: null, ul: null },
    { n: 3, en: 'Do NOT put anything in their mouth. They cannot swallow their tongue.', sw: 'USIWEKE kitu chochote kinywani mwao. Hawawezi kumeza ulimi wao.', dur: null, dl: null, ul: 'critical' },
    { n: 4, en: 'When the seizure stops, roll them gently on their side (recovery position).', sw: 'Baada ya mshtuko kukoma, vigeuze polepole upande (nafsi ya kupona).', dur: null, dl: null, ul: null },
    { n: 5, en: 'Call 999 if the seizure lasts more than 5 minutes, or if another seizure follows.', sw: 'Piga simu 999 ikiwa mshtuko unaendelea zaidi ya dakika 5, au ikiwa mshtuko mwingine unafuata.', dur: null, dl: null, ul: 'high' },
  ],
  'Anaphylaxis / Severe Allergy': [
    { n: 1, en: 'Call 999 immediately. Anaphylaxis is life-threatening.', sw: 'Piga simu 999 mara moja. Anaphylaxis ni hatari kwa maisha.', dur: null, dl: null, ul: 'critical' },
    { n: 2, en: 'If an epinephrine auto-injector (EpiPen) is available, use it on the outer thigh immediately.', sw: 'Ikiwa sindano ya epinephrine (EpiPen) inapatikana, itumie kwenye paja la nje mara moja.', dur: null, dl: null, ul: 'critical' },
    { n: 3, en: 'Help them sit up if breathing is difficult, or lie down with legs raised if dizzy/faint.', sw: 'Msaidie kukaa ikiwa anapata ugumu kupumua, au alale na miguu iliyoinuliwa ikiwa ana kizunguzungu.', dur: null, dl: null, ul: null },
    { n: 4, en: 'If unconscious and not breathing, begin CPR.', sw: 'Ikiwa amepoteza fahamu na hapumui, anza CPR.', dur: null, dl: null, ul: 'critical' },
    { n: 5, en: 'Do NOT give antihistamines as the only treatment — they are too slow for anaphylaxis.', sw: 'USITOE antihistamines peke yake kama matibabu — ni polepole sana kwa anaphylaxis.', dur: null, dl: null, ul: null },
  ],
  'Heatstroke': [
    { n: 1, en: 'Move the person to a cool, shaded area immediately.', sw: 'Mwondoe mtu mahali pa baridi na kivuli mara moja.', dur: null, dl: null, ul: 'high' },
    { n: 2, en: 'Remove excess clothing. Fan them and apply cool damp cloths to neck, armpits, and groin.', sw: 'Ondoa nguo za ziada. Wapiga upepo na weka vitambaa vya baridi shingoni, makwapani, na kinunduni.', dur: 10, dl: '10m', ul: null },
    { n: 3, en: 'Give cool water to drink if they are conscious and able to swallow.', sw: 'Mpe maji baridi ya kunywa ikiwa ana fahamu na anaweza kumeza.', dur: null, dl: null, ul: null },
    { n: 4, en: 'Do NOT give fluids if unconscious or having seizures.', sw: 'USIPE maji akiwa amepoteza fahamu au ana mshtuko.', dur: null, dl: null, ul: 'critical' },
    { n: 5, en: 'Call 999 if temperature remains high, they lose consciousness, or stop sweating despite heat.', sw: 'Piga simu 999 ikiwa joto linabaki juu, wanapoteza fahamu, au wanaacha kutoka jasho.', dur: null, dl: null, ul: 'high' },
  ],
  'Head Injury / Concussion': [
    { n: 1, en: 'Keep the person still. Do NOT move them unless they are in immediate danger.', sw: 'Mwache mtu asimame. USIMSOGEZE isipokuwa yupo katika hatari ya moja kwa moja.', dur: null, dl: null, ul: 'high' },
    { n: 2, en: 'If they are unconscious but breathing, place in recovery position. Support the head and neck.', sw: 'Ikiwa amepoteza fahamu lakini anapumua, weka nafsi ya kupona. Unga mkono wa kichwa na shingo.', dur: null, dl: null, ul: null },
    { n: 3, en: 'Apply gentle pressure to any scalp wound with a clean cloth. Do NOT remove objects embedded in the skull.', sw: 'Shinikiza kwa upole kidonda chochote cha kichwa na nguo safi. USIONDOE vitu vilivyoingia fuani.', dur: null, dl: null, ul: null },
    { n: 4, en: 'Watch for: loss of consciousness, vomiting, confusion, unequal pupils, weakness. These are danger signs.', sw: 'Angalia: kupoteza fahamu, kutapika, kuchanganyikiwa, wanafunzi wa macho tofauti, udhaifu. Hizi ni ishara za hatari.', dur: null, dl: null, ul: null },
    { n: 5, en: 'Call 999 for any significant head injury. Never leave a concussed person alone.', sw: 'Piga simu 999 kwa jeraha lolote kubwa la kichwa. Usimwacha peke yake mtu aliyepigwa kichwani.', dur: null, dl: null, ul: 'high' },
  ],
};

const seedResources: Record<string, any[]> = {
  'Cardiac Arrest / CPR': [
    { item: 'AED Defibrillator', alt: 'Not substitutable — use CPR only if unavailable. Found in airports, malls, large offices.', notes: 'Get AED as soon as possible — dramatically improves survival' },
    { item: 'CPR Face Shield', alt: 'Cloth with a small hole, or skip rescue breaths and do compressions only', notes: 'Compression-only CPR is still effective' },
  ],
  'Severe Bleeding': [
    { item: 'Sterile bandage', alt: 'Clean cloth, shirt, sanitary pad, necktie', notes: 'Pressure matters more than sterility in an emergency' },
    { item: 'Tourniquet', alt: 'Belt, necktie, or strip of cloth tied tightly — insert a stick and twist to tighten', notes: 'Mark time of application on skin if possible' },
    { item: 'Medical gloves', alt: 'Plastic bags over hands, or ask victim to self-apply pressure', notes: 'Protect yourself from bloodborne infection' },
  ],
  'Burns & Scalds': [
    { item: 'Sterile burn dressing', alt: 'Clean plastic bag, cling film, or damp cool cloth', notes: 'Never use fluffy or adhesive materials on burns' },
    { item: 'Cool running water', alt: 'Bottled water poured slowly over burn for 20+ minutes', notes: 'Do not use ice or ice-cold water' },
  ],
  'Choking — Adult': [
    { item: 'Clear space to stand behind victim', alt: 'Wall or chair back — position victim leaning forward', notes: 'Do not perform abdominal thrusts on pregnant women or infants' },
  ],
  'Broken Bone / Fracture': [
    { item: 'Medical sling', alt: 'Triangular bandage or tied shirt sleeves', notes: null },
    { item: 'Splint', alt: 'Rolled up newspaper, umbrella, or stiff cardboard bound with cloth', notes: null },
  ],
  'Snake Bite': [
    { item: 'Splint', alt: 'Straight stick, rolled newspaper, or magazine bound with cloth strips', notes: 'Keep limb immobile and below heart level' },
    { item: 'Sling', alt: 'Strip of clothing, scarf, or belt to support the arm', notes: 'Antivenom only available at hospital — get there fast' },
  ],
};

// ---------------------------------------------------------------------------
// Init & seed
// ---------------------------------------------------------------------------
export async function initDB() {
  if (db) return;
  db = await SQLite.openDatabaseAsync('aidfield_merged.db');
  await db.execAsync(schema);

  const result = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM categories');
  if (result && result.count > 0) return;

  await db.withTransactionAsync(async () => {
    // Insert categories
    for (const cat of seedCategories) {
      await db!.runAsync(
        'INSERT INTO categories (name, name_sw, icon, color, scenario_count, description) VALUES (?, ?, ?, ?, ?, ?)',
        [cat.name, cat.name_sw, cat.icon, cat.color, 0, cat.description]
      );
    }

    // Insert scenarios
    for (const sc of seedScenarios) {
      const cat = await db!.getFirstAsync<{ id: number }>('SELECT id FROM categories WHERE name = ?', [sc.category]);
      if (!cat) continue;
      await db!.runAsync(
        'INSERT INTO scenarios (category_id, title, title_sw, description, description_sw, keywords, urgency_level, is_critical, step_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [cat.id, sc.title, sc.title_sw, sc.description, sc.description_sw, sc.keywords, sc.urgency_level, sc.is_critical, sc.step_count]
      );

      const inserted = await db!.getFirstAsync<{ id: number }>('SELECT id FROM scenarios WHERE title = ?', [sc.title]);
      if (!inserted) continue;

      const steps = seedSteps[sc.title] || [];
      for (const st of steps) {
        await db!.runAsync(
          'INSERT INTO steps (scenario_id, step_number, instruction, instruction_sw, duration_seconds, duration_label, urgency_level) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [inserted.id, st.n, st.en, st.sw, st.dur, st.dl, st.ul]
        );
      }

      const resources = seedResources[sc.title] || [];
      for (const res of resources) {
        await db!.runAsync(
          'INSERT INTO improvised_resources (scenario_id, item, alternative, notes) VALUES (?, ?, ?, ?)',
          [inserted.id, res.item, res.alt, res.notes ?? null]
        );
      }

      // Update scenario step count
      await db!.runAsync('UPDATE scenarios SET step_count = ? WHERE id = ?', [steps.length, inserted.id]);
    }

    // Seed settings
    await db!.runAsync("INSERT OR IGNORE INTO user_settings (key, value) VALUES ('language', 'en')");
    await db!.runAsync("INSERT OR IGNORE INTO user_settings (key, value) VALUES ('tts_speed', '0.85')");
    await db!.runAsync("INSERT OR IGNORE INTO user_settings (key, value) VALUES ('ai_enabled', '1')");
    await db!.runAsync("INSERT OR IGNORE INTO user_settings (key, value) VALUES ('emergency_numbers', '999,112')");
    await db!.runAsync("INSERT OR IGNORE INTO user_settings (key, value) VALUES ('offline_only_mode', '0')");
  });
}

// ---------------------------------------------------------------------------
// Query helpers
// ---------------------------------------------------------------------------
import { Category, Scenario, Step, ImprovisedResource, HistoryEntry, ScenarioResult } from '../types';

function getDb() {
  if (!db) throw new Error('DB not initialised — call initDB() first');
  return db;
}

export async function getCategories(): Promise<Category[]> {
  return getDb().getAllAsync<Category>('SELECT * FROM categories ORDER BY id');
}

export async function getScenariosByCategory(categoryId: number): Promise<Scenario[]> {
  return getDb().getAllAsync<Scenario>(
    'SELECT * FROM scenarios WHERE category_id = ? ORDER BY title',
    [categoryId]
  );
}

export async function getCriticalScenarios(): Promise<Scenario[]> {
  return getDb().getAllAsync<Scenario>('SELECT * FROM scenarios WHERE is_critical = 1');
}

export async function getAllScenarios(): Promise<Scenario[]> {
  return getDb().getAllAsync<Scenario>('SELECT * FROM scenarios');
}

export async function getFullScenario(scenarioId: number): Promise<ScenarioResult | null> {
  const scenario = await getDb().getFirstAsync<Scenario>('SELECT * FROM scenarios WHERE id = ?', [scenarioId]);
  if (!scenario) return null;
  const steps = await getDb().getAllAsync<Step>(
    'SELECT * FROM steps WHERE scenario_id = ? ORDER BY step_number',
    [scenarioId]
  );
  const resources = await getDb().getAllAsync<ImprovisedResource>(
    'SELECT * FROM improvised_resources WHERE scenario_id = ?',
    [scenarioId]
  );
  return { scenario, steps, resources };
}

export async function searchScenarios(query: string): Promise<(Scenario & { category_name: string })[]> {
  const term = `%${query.toLowerCase()}%`;
  return getDb().getAllAsync<Scenario & { category_name: string }>(
    `SELECT s.*, c.name AS category_name
     FROM scenarios s
     JOIN categories c ON s.category_id = c.id
     WHERE LOWER(s.title) LIKE ?
        OR LOWER(s.keywords) LIKE ?
        OR LOWER(s.description) LIKE ?
     ORDER BY s.is_critical DESC, s.urgency_level ASC`,
    [term, term, term]
  );
}

export async function saveHistory(entry: Omit<HistoryEntry, 'id'>): Promise<void> {
  await getDb().runAsync(
    'INSERT INTO history (scenario_id, query_text, response_type, ai_analysis, started_at, completed_at, is_bookmarked) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [entry.scenario_id, entry.query_text, entry.response_type, entry.ai_analysis, entry.started_at, entry.completed_at, entry.is_bookmarked ? 1 : 0]
  );
}

export async function getHistory(): Promise<HistoryEntry[]> {
  return getDb().getAllAsync<HistoryEntry>('SELECT * FROM history ORDER BY id DESC LIMIT 50');
}

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await getDb().getAllAsync<{ key: string; value: string }>('SELECT * FROM user_settings');
  const settings: Record<string, string> = {};
  rows.forEach(r => { settings[r.key] = r.value; });
  return settings;
}
