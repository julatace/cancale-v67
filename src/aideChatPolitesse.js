// ═══════════════════════════════════════════════════════════════════════════
// LE CHAT D'AIDE — LE FILTRE DE POLITESSE (18 déc. 2026, lot chat-aide)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (18 déc.) : « mets un truc qui empêche les personnes de s'insulter ».
// Une LISTE DE MOTS LOCALE (fr, en, es, it, de), sans IA ni service externe :
// un message qui contient une insulte n'est PAS envoyé ; le vendeur lit une
// phrase calme (« Reste courtois, s'il te plaît ») et garde son texte pour le
// reformuler. La répétition (3 messages bloqués en une heure) suspend l'envoi
// une heure — c'est le SERVEUR qui compte (api/_lib/aide-chat.js), jamais
// l'appareil.
//
// Ce qui est ramené à la forme de la liste avant de comparer :
//   · minuscules, accents retirés (« enculé » = « encule ») ;
//   · l33t simple : 0→o 1→i 3→e 4→a 5→s 7→t 8→b @→a $→s € →e ! →i | →i ;
//   · lettres répétées tassées (« connnnard » = « connard », la liste aussi) ;
//   · lettres séparées recollées (« c.o.n.n.a.r.d », « c o n n a r d ») ;
//   · une étoile vaut une lettre (« f*ck », « enc*lé »).
// On juge des MOTS entiers (et quelques expressions), jamais un morceau de mot :
// « consulter » ne contient pas « con », « Scunthorpe » ne contient rien.
// Les jurons d'agacement (« merde », « putain », « mierda », « cazzo ») NE
// SONT PAS des insultes : un vendeur fâché contre un bug a le droit de le dire.
//
// Module PUR, partagé par l'app et le serveur. Aucune lecture, aucune écriture.
// ═══════════════════════════════════════════════════════════════════════════

// Les mots (déjà écrits sans accent ; la forme tassée est calculée plus bas).
const MOTS = {
  fr: ['connard', 'connards', 'connasse', 'connasses', 'salope', 'salopes', 'salaud', 'salauds', 'encule', 'encules', 'enculee', 'enculer',
    'batard', 'batards', 'pute', 'putes', 'enfoire', 'enfoires', 'abruti', 'abrutis', 'abrutie', 'debile', 'debiles', 'cretin', 'cretins',
    'imbecile', 'imbeciles', 'fdp', 'ntm', 'tg', 'pd', 'pede', 'pedes', 'gogol', 'trouduc', 'pouffiasse', 'grognasse',
    'raclure', 'bouffon', 'bouffons', 'negro', 'bougnoule', 'youpin'],
  en: ['asshole', 'assholes', 'bitch', 'bitches', 'bastard', 'bastards', 'cunt', 'cunts', 'dickhead', 'dickheads', 'motherfucker',
    'motherfuckers', 'fucker', 'fuckers', 'fuckface', 'retard', 'retarded', 'whore', 'whores', 'slut', 'sluts', 'moron', 'morons',
    'jackass', 'douchebag', 'wanker', 'wankers', 'twat', 'stfu', 'faggot', 'nigger', 'nigga'],
  es: ['gilipollas', 'cabron', 'cabrones', 'pendejo', 'pendejos', 'pendeja', 'imbecil', 'imbeciles', 'estupido', 'estupida', 'idiota',
    'idiotas', 'maricon', 'zorra', 'zorras', 'puta', 'putas', 'capullo', 'subnormal', 'cabrona', 'malparido', 'huevon'],
  it: ['stronzo', 'stronza', 'stronzi', 'vaffanculo', 'fanculo', 'coglione', 'coglioni', 'cretino', 'cretina', 'puttana', 'puttane',
    'bastardo', 'bastarda', 'troia', 'troie', 'frocio', 'deficiente', 'imbecille', 'minchione', 'cornuto'],
  de: ['arschloch', 'arschlocher', 'wichser', 'hurensohn', 'hurensohne', 'fotze', 'schlampe', 'schlampen', 'missgeburt', 'vollidiot',
    'idiot', 'idioten', 'spast', 'spasti', 'drecksau', 'mistkerl', 'penner', 'hure', 'huren', 'schwuchtel', 'bastard'],
};
// Les expressions (mots séparés par une espace, même forme).
const EXPRESSIONS = {
  fr: ['nique ta mere', 'ta gueule', 'ferme ta gueule', 'fils de pute', 'va te faire foutre', 'va te faire enculer', 'trou du cul', 'sale chien', 'sale con', 'pauvre con', 'gros con', 'espece de con'],
  en: ['fuck you', 'fuck off', 'fuck u', 'son of a bitch', 'piece of shit', 'shut up bitch', 'go to hell', 'kill yourself', 'kys'],
  es: ['hijo de puta', 'hija de puta', 'vete a la mierda', 'que te jodan', 'me cago en tu', 'tu puta madre'],
  it: ['figlio di puttana', 'testa di cazzo', 'pezzo di merda', 'va a fanculo', 'vai a cagare'],
  de: ['fick dich', 'leck mich', 'halt die fresse', 'halts maul', 'du opfer', 'hurensohn'],
};

const L33T = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '€': 'e', '!': 'i', '|': 'i' };
const sansAccent = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[œ]/g, 'oe').replace(/[æ]/g, 'ae');
const tasser = (s) => s.replace(/(.)\1+/g, '$1');

// Un mot de l'utilisateur ⇒ sa forme jugée (ou une forme avec « ? » pour une étoile).
function formeMot(brut) {
  let m = sansAccent(String(brut).toLowerCase()).replace(/^[!|.…]+|[!|.…]+$/g, '');
  // l33t : seulement dans un mot qui contient au moins une lettre (« 2024 », « 45 » restent des nombres).
  if (/[a-z]/.test(m)) m = m.replace(/[0134578@$€!|]/g, (c) => L33T[c] || c);
  m = m.replace(/\*/g, '?').replace(/[^a-z?]/g, '');
  return tasser(m);
}

const DICO = new Set(Object.values(MOTS).flat().map((w) => tasser(w)));
const EXPR = Object.values(EXPRESSIONS).flat().map((e) => e.split(' ').map((w) => tasser(w)).join(' '));
const ETOILES = [...DICO];
const EXPR_MOTS = EXPR.map((e) => e.split(' '));

// Le texte ⇒ la suite de mots jugés. Les lettres isolées qui se suivent sont recollées
// (« c o n n a r d », « c.o.n.n.a.r.d », « c-o-n-n-a-r-d ») : une lettre seule n'est pas un mot.
export function motsJuges(texte) {
  const bruts = String(texte == null ? '' : texte).split(/[\s,;:'"’«»()\[\]{}<>/\\?¿¡]+/).filter(Boolean);
  const out = [];
  for (const b of bruts) {
    // « c.o.n.n.a.r.d » / « c-o-n-n-a-r-d » / « c_o_n » : un seul mot, ses lettres collées.
    const morceaux = /^([^.\-_~+=]{1})([.\-_~+=][^.\-_~+=]{1})+$/.test(b) ? [b.replace(/[.\-_~+=]/g, '')] : b.split(/[.\-_~+=]+/);
    for (const x of morceaux) { const f = formeMot(x); if (f) out.push(f); }
  }
  // Lettres isolées consécutives (≥ 3) : recollées en un mot (en plus des lettres elles-mêmes).
  const recolles = [];
  let run = [];
  const vider = () => { if (run.length >= 3) recolles.push(tasser(run.join(''))); run = []; };
  for (const w of out) { if (w.length === 1) run.push(w); else vider(); }
  vider();
  return { mots: out, recolles };
}

const egalEtoile = (motif, w) => motif.length === w.length && [...motif].every((c, i) => c === '?' || c === w[i]);

// LA règle : { insultant: boolean, trouve: string|null } — `trouve` sert aux audits, jamais affiché.
export function jugerPolitesse(texte) {
  const { mots, recolles } = motsJuges(texte);
  for (const w of [...mots, ...recolles]) {
    if (DICO.has(w)) return { insultant: true, trouve: w };
    if (w.includes('?') && w.replace(/\?/g, '').length >= 2 && ETOILES.some((d) => egalEtoile(w, d))) return { insultant: true, trouve: w };
  }
  // Les expressions, mot à mot (une étoile vaut une lettre là aussi : « f*ck you »).
  const memeMot = (m, w) => m === w || (w.includes('?') && egalEtoile(w, m));
  for (const e of EXPR_MOTS) {
    for (let i = 0; i + e.length <= mots.length; i++) if (e.every((m, k) => memeMot(m, mots[i + k]))) return { insultant: true, trouve: e.join(' ') };
  }
  return { insultant: false, trouve: null };
}
export const estInsultant = (texte) => jugerPolitesse(texte).insultant;

// La répétition : N messages bloqués dans l'heure ⇒ l'envoi est suspendu une heure (à partir du dernier).
export const BLOQUES_AVANT_PAUSE = 3;
export const PAUSE_MS = 60 * 60 * 1000;
// `recents` : les dates ISO des messages bloqués. Rend la fin de la pause (ms) ou 0.
export function finDePause(recents, maintenant = Date.now()) {
  const dans = (Array.isArray(recents) ? recents : []).map((x) => Date.parse(x)).filter((t) => Number.isFinite(t) && t > maintenant - PAUSE_MS && t <= maintenant + 60e3).sort((a, b) => a - b);
  if (dans.length < BLOQUES_AVANT_PAUSE) return 0;
  const fin = dans[dans.length - 1] + PAUSE_MS;
  return fin > maintenant ? fin : 0;
}
export const LANGUES_POLITESSE = Object.keys(MOTS);
