// Audit « AIDE · ÉCRIRE À VRM » (23 déc., lancement — un bouton « Aide » sur chaque écran : l'aide de l'écran, puis
// « Écrire à VRM » avec, SUR SON ACCORD, une capture faite dans le navigateur et un diagnostic SANS donnée sensible).
// Exécute le VRAI api/_lib/demande-aide.js et src/demandeAide.js sur une base simulée (aucun envoi réel) :
//   D1 le diagnostic : état de l'extension, langue, offre — listes fermées ; rien d'autre ne passe (jeton, e-mail…) ;
//   D2 la capture : rangée À PART (`aide_capture_…`) seulement si l'image est là et valable ; « jointe » posé par le serveur,
//      jamais sur le seul mot du corps ; une image trop grosse ou d'un autre type n'est pas rangée ;
//   D3 10 demandes par jour et par compte (comme « Signaler ») : la 11e est refusée, rien n'est écrit ;
//   D4 une demande d'AVANT (sans diagnostic) garde son sceau : elle reste montrée au propriétaire ;
//   D5 l'e-mail au propriétaire : à SON adresse, le texte déjà masqué, aucun montant, aucune adresse du vendeur, jamais l'image ;
//   D6 la capture se relit par le PROPRIÉTAIRE seul (403 sinon) ;
//   D7 l'app : la capture ne part QUE si elle est fournie (case cochée) et valable.
// `--prouve` : rejoue des mutations (chacune doit rendre du rouge).
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0, silencieux = false;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!silencieux) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };

const V = '22222222-2222-4222-8222-222222222222', P = '99999999-9999-4999-8999-999999999999', X = '33333333-3333-4333-8333-333333333333';
const env = { SUPABASE_SERVICE_KEY: 'sb_secret_banc', SUPABASE_URL: 'https://base.exemple.test', VRM_OWNER_UID: P };
// Une petite image JPEG valable (forme seulement : l'audit juge la règle, pas le dessin).
const IMG = 'data:image/jpeg;base64,' + Buffer.alloc(300, 7).toString('base64');

async function controles(racine) {
  const D = await import('file://' + path.join(racine, 'api', '_lib', 'demande-aide.js') + '?v=' + Math.random());
  const R = await import('file://' + path.join(racine, 'src', 'demandeAide.js') + '?v=' + Math.random());
  const base = new Map();   // `${owner}|${id}` → data
  const ecritures = [];
  const fetcher = async (url, o = {}) => {
    const u = new URL(String(url));
    if (u.pathname.startsWith('/auth/v1/admin/users/')) { const id = u.pathname.split('/').pop(); return new Response(JSON.stringify({ email: id === P ? 'julien@exemple.test' : 'vendeur@exemple.test' }), { status: 200 }); }
    if (u.pathname === '/rest/v1/app_data') {
      if (o.method === 'POST') {
        const rows = JSON.parse(o.body); const pris = [];
        for (const r of rows) { const k = `${r.owner}|${r.id}`; ecritures.push(r.id); if (base.has(k) && /ignore-duplicates/.test(o.headers.Prefer || '')) continue; base.set(k, r.data); pris.push(r); }
        return new Response(JSON.stringify(pris), { status: 201 });
      }
      const q = u.searchParams, own = (q.get('owner') || '').replace(/^eq\./, ''), idq = q.get('id') || '';
      let rows = [...base.entries()].map(([k, data]) => ({ owner: k.split('|')[0], id: k.split('|')[1], data }));
      if (own) rows = rows.filter((r) => r.owner === own);
      if (idq.startsWith('like.')) { const pre = idq.slice(5).replace(/\*$/, ''); rows = rows.filter((r) => r.id.startsWith(pre)); }
      if (idq.startsWith('eq.')) rows = rows.filter((r) => r.id === idq.slice(3));
      const sel = q.get('select') || 'id';
      const out = rows.map((r) => { const o2 = {}; for (const part of sel.split(',')) { const [al, src] = part.includes(':') ? part.split(':') : [part, part]; o2[al] = src === 'id' ? r.id : src === 'owner' ? r.owner : src === 'data' ? r.data : src.startsWith('data->>') ? (r.data[src.slice(7)] == null ? null : String(r.data[src.slice(7)])) : null; } return o2; });
      return new Response(JSON.stringify(out), { status: 200 });
    }
    return new Response('[]', { status: 200 });
  };
  const mails = [];
  const mailer = async (m) => { mails.push(m); return true; };
  const envoyer = (corps, maintenant = Date.UTC(2026, 11, 23, 10, 5)) => D.envoyerDemandeAide({ utilisateur: { id: V }, corps, env, fetcher, mailer, maintenant });
  const CORPS = { texte: 'Mon bordereau à 45,00 € ne sort pas, écris-moi à moi@exemple.test, jeton eyJhbGciOiJIUzI1NiJ9.abc.def', version: '23 décembre à 10:00', extension: '5.762.0', ecran: 'colis', navigateur: 'Chrome', depuis: 'question',
    extEtat: 'a-jour', langue: 'it', plan: 'extension', token: 'secret', email: 'x@y.z', acheteur: 'bob' };

  // D1
  const n = R.normaliserDemandeAide({ ...CORPS, extEtat: 'pirate', langue: 'xx', plan: 'tout' });
  dit(n && n.extEtat === '' && n.langue === '' && n.plan === '' && !('token' in n) && !('email' in n) && !('acheteur' in n), 'D1 diagnostic en listes fermées ; aucun autre champ ne passe', JSON.stringify(n));
  const n2 = R.normaliserDemandeAide(CORPS);
  dit(n2.extEtat === 'a-jour' && n2.langue === 'it' && n2.plan === 'extension' && !/45,00|moi@exemple|eyJ/.test(n2.texte), 'D1 l’état de l’extension, la langue, l’offre passent ; montant, e-mail, jeton masqués dans le texte', n2.texte);

  // D2
  let r = await envoyer({ ...CORPS, capture: IMG });
  const id1 = r.corps.id;
  const ligne1 = base.get(`${V}|${id1}`), cap1 = base.get(`${V}|aide_capture_${String(id1).slice('demande_aide_'.length)}`);
  dit(r.code === 200 && ligne1 && ligne1.capture === 'oui' && !('image' in ligne1) && !JSON.stringify(ligne1).includes('base64'), 'D2 la demande dit « capture jointe » sans porter l’image', JSON.stringify(ligne1 || r.corps).slice(0, 200));
  dit(!!cap1 && cap1.image === IMG && r.corps.capture === true, 'D2 l’image est rangée À PART, chez lui (aide_capture_…)', JSON.stringify(r.corps));
  r = await envoyer({ ...CORPS, capture: 'oui' }, Date.UTC(2026, 11, 23, 11, 5));
  const l2 = base.get(`${V}|${r.corps.id}`);
  dit(r.code === 200 && l2 && l2.capture === '' && !base.has(`${V}|aide_capture_${String(r.corps.id).slice(13)}`), 'D2 « capture: oui » sans image : rien de joint (le serveur ne croit pas le corps)', JSON.stringify(l2));
  r = await envoyer({ ...CORPS, capture: 'data:image/svg+xml;base64,PHN2Zz4=' }, Date.UTC(2026, 11, 23, 12, 5));
  const l3 = base.get(`${V}|${r.corps.id}`);
  dit(l3 && l3.capture === '' && r.corps.capture === null, 'D2 une image SVG (ou trop grosse) n’est pas rangée', JSON.stringify(r.corps));
  dit(!R.estCaptureValable('data:image/jpeg;base64,' + 'A'.repeat(R.CAPTURE_MAX)), 'D2 plus de 700 Ko : refusée');

  // D3
  for (let h = 13; h < 20; h++) await envoyer({ ...CORPS }, Date.UTC(2026, 11, 23, h, 5));
  const avant = ecritures.length;
  r = await envoyer({ ...CORPS }, Date.UTC(2026, 11, 23, 21, 5));
  dit(r.code === 429 && r.corps.raison === 'jour' && ecritures.length === avant, 'D3 la 11e demande du jour : refusée (« 10 par jour »), rien écrit', `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
  r = await envoyer({ ...CORPS }, Date.UTC(2026, 11, 24, 0, 5));
  dit(r.code === 200, 'D3 le lendemain : de nouveau permis', `HTTP ${r.code}`);
  dit(R.phraseRefusAide({ raison: 'jour' }).includes('10'), 'D3 la phrase dit la limite');

  // D4 : une ligne d'avant, scellée par l'ancienne règle (les 6 champs seulement).
  const crypto = require('crypto');
  const b64 = (x) => x.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const vieux = { texte: 'Ancienne question', version: '1 décembre à 13:45', extension: null, ecran: 'ventes', navigateur: 'Chrome', depuis: 'reglages', at: '2026-12-01T12:00:00.000Z' };
  const cle = crypto.createHmac('sha256', env.SUPABASE_SERVICE_KEY).update('vrm-demande-aide-v1').digest();
  const idV = 'demande_aide_2026120112_1';
  vieux.sceau = b64(crypto.createHmac('sha256', cle).update([X, idV, vieux.at, ...['texte', 'version', 'extension', 'ecran', 'navigateur', 'depuis'].map((c) => (vieux[c] == null ? '' : String(vieux[c])))].join('\u0001')).digest()).slice(0, 32);
  base.set(`${X}|${idV}`, vieux);
  const liste = await D.listerDemandesAide({ utilisateur: { id: P }, env, fetcher, adresseDe: async () => null });
  const ids = (liste.corps.demandes || []).map((d) => d.id);
  dit(liste.code === 200 && ids.includes(idV) && ids.includes(id1) && liste.corps.ecartees === 0, 'D4 une demande d’avant ET une nouvelle : toutes deux montrées (sceaux valables)', JSON.stringify({ c: liste.code, ids: ids.length, e: liste.corps.ecartees }));
  const nouvelle = (liste.corps.demandes || []).find((d) => d.id === id1);
  dit(nouvelle && nouvelle.extEtat === 'a-jour' && nouvelle.plan === 'extension' && nouvelle.capture === 'oui', 'D4 le propriétaire lit le diagnostic', JSON.stringify(nouvelle || {}).slice(0, 200));
  // Un diagnostic retouché à la main dans la ligne : écartée.
  base.set(`${V}|${id1}`, { ...ligne1, plan: 'illimite' });
  const liste2 = await D.listerDemandesAide({ utilisateur: { id: P }, env, fetcher, adresseDe: async () => null });
  dit(liste2.corps.ecartees >= 1 && !(liste2.corps.demandes || []).some((d) => d.id === id1), 'D4 une ligne au diagnostic retouché : écartée (sceau)');
  base.set(`${V}|${id1}`, ligne1);

  // D5
  const m = mails[0];
  dit(!!m && m.a === 'julien@exemple.test', 'D5 l’e-mail part à l’adresse du PROPRIÉTAIRE', JSON.stringify(m && m.a));
  dit(!!m && !/45,00|€|moi@exemple|vendeur@exemple|base64|data:image|eyJ/.test(m.texte + m.sujet) && /colis/.test(m.sujet) && /5\.762\.0/.test(m.texte), 'D5 l’e-mail : texte masqué, diagnostic, ni montant, ni adresse du vendeur, ni image', m ? m.texte.slice(0, 260) : 'aucun');
  dit(D.mailerSmtp({ SUPABASE_SERVICE_KEY: 'x' }) === null, 'D5 sans envoi configuré : aucun e-mail (rien de faux)');

  // D6
  let c6 = await D.lireCaptureAide({ utilisateur: { id: V }, cle: `${V}:${id1}`, env, fetcher });
  dit(c6.code === 403 && !JSON.stringify(c6.corps).includes('base64'), 'D6 le vendeur (ou un autre compte) ne relit pas les captures : 403', `HTTP ${c6.code}`);
  c6 = await D.lireCaptureAide({ utilisateur: { id: P }, cle: `${V}:${id1}`, env, fetcher });
  dit(c6.code === 200 && c6.corps.image === IMG, 'D6 le propriétaire relit la capture', `HTTP ${c6.code}`);
  c6 = await D.lireCaptureAide({ utilisateur: { id: P }, cle: `${V}:demande_aide_2026122300_9`, env, fetcher });
  dit(c6.code === 404 || c6.code === 400, 'D6 une capture absente : dite absente', `HTTP ${c6.code}`);

  // D7
  const corpsEnvoyes = [];
  const f7 = async (u, o) => { corpsEnvoyes.push(JSON.parse(o.body)); return new Response(JSON.stringify({ ok: true, id: 'demande_aide_2026122310_1' }), { status: 200 }); };
  const dem = R.normaliserDemandeAide(CORPS);
  await R.posterDemandeAide(dem, { fetcher: f7, capture: null });
  await R.posterDemandeAide(dem, { fetcher: f7, capture: IMG });
  await R.posterDemandeAide(dem, { fetcher: f7, capture: 'https://ailleurs.test/x.png' });
  dit(!('capture' in corpsEnvoyes[0]) || corpsEnvoyes[0].capture === '', 'D7 case décochée : aucune image ne part', JSON.stringify(corpsEnvoyes[0]).slice(0, 120));
  dit(corpsEnvoyes[1].capture === IMG, 'D7 case cochée : l’image part avec la demande');
  dit(corpsEnvoyes[2].capture !== 'https://ailleurs.test/x.png', 'D7 jamais une adresse externe à la place d’une image');
  // La capture se fait dans le navigateur, sans bibliothèque ni service tiers.
  const capt = fs.readFileSync(path.join(racine, 'src', 'captureEcran.js'), 'utf8').replace(/\/\/.*$/gm, '');
  dit(!/\bimport\b(?![^;]*demandeAide)/.test(capt) && !/fetch\(|https?:\/\//.test(capt.replace(/http:\/\/www\.w3\.org\/[^'"`]+/g, '')), 'D7 la capture : aucune bibliothèque, aucun service tiers (src/captureEcran.js)');
}

(async () => {
  console.log('── Aide · Écrire à VRM');
  await controles(RACINE);
  if (PROUVE) {
    console.log('── Mutations (chacune doit être rouge)');
    const MUT = [
      ['api/_lib/demande-aide.js', 'pas de limite du jour', (s) => s.replace('if (duJour.length >= DEMANDES_PAR_JOUR)', 'if (false)')],
      ['api/_lib/demande-aide.js', '« jointe » cru sur le corps', (s) => s.replace("d.capture = image ? 'oui' : '';", '')],
      ['api/_lib/demande-aide.js', 'sceau sur tous les champs (les demandes d’avant écartées)', (s) => s.replace("...CHAMPS_AIDE_V1.map((c) => (d[c] == null ? '' : String(d[c]))), ...diag]", "...CHAMPS_AIDE.map((c) => (d[c] == null ? '' : String(d[c])))]")],
      ['api/_lib/demande-aide.js', 'l’image dans l’e-mail', (s) => s.replace("mail = a ? await mailer(mailDemandeAide(d, id, a)) : null;", "mail = a ? await mailer({ ...mailDemandeAide(d, id, a), texte: mailDemandeAide(d, id, a).texte + (image || '') }) : null;")],
      ['api/_lib/demande-aide.js', 'capture relue par tout compte', (s) => s.replace("export async function lireCaptureAide({ utilisateur, cle, env = process.env, fetcher = fetchAvecDelai }) {\n  const p = await exigerProprio({ utilisateur, env, fetcher });\n  if (!p.proprio) return p;", "export async function lireCaptureAide({ utilisateur, cle, env = process.env, fetcher = fetchAvecDelai }) {")],
      ['src/demandeAide.js', 'l’offre sans liste fermée', (s) => s.replace("plan: PLANS_AIDE.includes(c.plan) ? c.plan : '',", "plan: String(c.plan || ''),")],
      ['src/demandeAide.js', 'image envoyée case décochée', (s) => s.replace("...(estCaptureValable(capture) ? { capture } : {})", "capture: capture || demande.capture")],
    ];
    for (const [f, nom, mut] of MUT) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aide-vrm-mut-'));
      fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'src'));
      for (const e of fs.readdirSync(path.join(RACINE, 'src'))) { if (e === 'demandeAide.js' || e === 'captureEcran.js') fs.copyFileSync(path.join(RACINE, 'src', e), path.join(tmp, 'src', e)); else fs.symlinkSync(path.join(RACINE, 'src', e), path.join(tmp, 'src', e)); }
      for (const d of ['public', 'node_modules', 'package.json']) { try { fs.symlinkSync(path.join(RACINE, d), path.join(tmp, d)); } catch (_) {} }
      const src = fs.readFileSync(path.join(tmp, f), 'utf8'), m = mut(src);
      if (m === src) { dit(false, `mutation « ${nom} » applicable`, 'texte visé introuvable'); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
      fs.writeFileSync(path.join(tmp, f), m);
      const avant = ko; silencieux = true;
      try { await controles(tmp); } catch (_) { ko++; }
      silencieux = false;
      const rouges = ko - avant; ko = avant;
      dit(rouges > 0, `mutation « ${nom} » ⇒ rouge`, `${rouges} rouge(s)`);
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-aide-vrm : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
