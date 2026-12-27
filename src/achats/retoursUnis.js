// ════════════════════════════════════════════════════════════════════════════
//  « RETOURS ET LITIGES » D'ACHATS : UNE LIGNE PAR COMMANDE (27 déc. 2026) — module PUR (scripts/audit-v18-achats-iphone.cjs).
//  Julien : « les litiges et à retourner, c'est la même chose », « le manteau est affiché deux fois », « ça me met aucun litige alors que
//  j'ai clairement un retour initié ». Quatre sources disaient chacune leur morceau, dans quatre dessins : la carte de retour (bordereau, date
//  limite), le litige de la commande ou de SON e-mail, l'achat lui-même (« Retour initié » dans la liste), le colis reparti chez le vendeur.
//  ICI elles se rejoignent PAR IDENTITÉ — le n° de transaction, la conversation, l'e-mail de l'avis — jamais un titre. L'état de la liste des
//  commandes suffit (`tuiles` : la case « retours » de src/achats/troisEtats.js). Le nombre de l'onglet = la longueur de cette liste.
//  Le plus pressé d'abord : à déposer (date limite la plus proche), litige, en route, reparti, puis ce qui est fini.
// ════════════════════════════════════════════════════════════════════════════
const str = (v) => String(v == null ? '' : v).trim();
const conv = (v) => str(v).toLowerCase();

// tuiles : [{ cle, site, titre, photo, prix, compte, t, ligne }] · cartes : src/retoursAchat.js · perimes : les avis sans nouvelles (mêmes cartes) ·
// fiches : src/litiges/litigesSite.js (sens « achat ») · repartis : [{ tx, o, etat, sorte }] (src/annulesRetours.js).
// Rend [{ cle, tx, etape, limiteIso, limiteTexte, presse, depassee, titre, photo, montant, tuile, carte, fiche, reparti, perime }].
export function retoursUnis({ tuiles = [], cartes = [], perimes = [], fiches = [], repartis = [] } = {}) {
  const L = [], parId = new Map();
  const trouver = (ids) => { for (const k of ids) if (k && parId.has(k)) return parId.get(k); return null; };
  const poser = (ids, x) => { const e = trouver(ids) || (L.push({ cle: '', tx: '' }), L[L.length - 1]); for (const k of ids) if (k && !parId.has(k)) parId.set(k, e);
    for (const k of Object.keys(x)) if (e[k] == null || e[k] === '' || e[k] === false) e[k] = x[k]; return e; };
  const idsCarte = (c) => [str(c.tx) && 'tx:' + str(c.tx), conv(c.conv) && 'conv:' + conv(c.conv), c.avis && str(c.avis.id) && 'mail:' + str(c.avis.id), /^d:/.test(str(c.cle)) && 'mail:' + str(c.cle).slice(2)];
  for (const t of tuiles || []) { if (!t) continue; const o = t.ligne && t.ligne.o;
    poser([(t.ligne || !t.site || t.site === 'vinted') ? 'tx:' + str(t.cle) : 'site:' + str(t.cle), o && conv(o.conversation_id) && 'conv:' + conv(o.conversation_id)], { cle: str(t.cle), tx: t.ligne ? str(t.cle) : '', tuile: t, titre: str(t.titre), photo: str(t.photo) }); }
  const carteDe = (c, plus) => { const m = c.rembourse && c.rembourse.montant != null ? Number(c.rembourse.montant) : Number(c.montantPaye);
    poser(idsCarte(c), { cle: str(c.cle), tx: str(c.tx), carte: c, titre: str(c.titre), photo: str(c.photo), montant: Number.isFinite(m) && m > 0 ? m : null, limiteIso: str(c.limiteIso), limiteTexte: str(c.limiteTexte), presse: !!c.presse, depassee: !!c.depassee, ...plus }); };
  for (const c of cartes || []) if (c) carteDe(c, {});
  for (const c of perimes || []) if (c) carteDe(c, { perime: true });
  for (const f of fiches || []) { if (!f) continue; const c = f.carte || {}, i = f.identite || {};
    const ids = [i.sorte && i.sorte === 'transaction' ? 'tx:' + i.valeur : '', str(c.tx) && 'tx:' + str(c.tx), conv(c.conv) && 'conv:' + conv(c.conv), i.sorte === 'conversation' ? 'conv:' + conv(i.valeur) : '', i.sorte === 'email' ? 'mail:' + i.valeur : '', /^e:/.test(str(c.cle)) && 'mail:' + str(c.cle).slice(2), ...idsCarte(c)];
    if (!ids.some(Boolean)) ids.push('cle:' + str(f.cle));
    poser(ids, { cle: str(f.cle), tx: i.sorte === 'transaction' ? str(i.valeur) : '', fiche: f, titre: str(f.titre), photo: str(f.photo), montant: f.montant && f.montant.valeur != null ? Number(f.montant.valeur) : null, limiteIso: f.limite ? f.limite.iso : '', limiteTexte: f.limite ? f.limite.texte : '', presse: !!f.presse, depassee: !!f.depassee }); }
  for (const r of repartis || []) if (r && str(r.tx)) poser(['tx:' + str(r.tx)], { cle: str(r.tx), tx: str(r.tx), reparti: r, titre: str(r.o && r.o.title), montant: r.montantC != null ? r.montantC / 100 : null });
  for (const e of L) e.etape = etapeRetour(e);
  const rang = { 'a-deposer': 0, litige: 1, suspendue: 2, annulation: 1, retour: 1, depose: 2, revient: 2, 'en-route': 2, 'relais-vendeur': 2, 'recu-vendeur': 3, reparti: 4, perime: 5, rembourse: 6 };
  const lim = (e) => { const t = Date.parse(e.limiteIso || ''); return Number.isFinite(t) ? t : Infinity; };
  return L.map((e, i) => ({ e, i })).sort((a, b) => (rang[a.e.etape] ?? 3) - (rang[b.e.etape] ?? 3) || (lim(a.e) === lim(b.e) ? 0 : lim(a.e) - lim(b.e)) || a.i - b.i).map((x) => x.e);
}

// L'étape, de la preuve la plus précise à la plus générale. « retour » = la commande dit « Retour initié », rien de plus n'est lu.
export function etapeRetour(e) {
  const c = e.carte, f = e.fiche, l = e.tuile && e.tuile.ligne;
  if (c && c.rembourse && c.rembourse.etat === 'oui') return 'rembourse';
  if (e.reparti) return e.reparti.etat === 'rembourse' ? 'rembourse' : 'reparti';
  if (e.perime) return 'perime';
  if (c && c.etape) return String(c.etape);
  // « Suspendue » seulement tant que la liste des commandes le dit : son statut change ⇒ elle en sort.
  if (f && f.cas && f.cas !== 'retour' && !(f.cas === 'suspendue' && l && l.etape && !l.etape.suspendue)) return String(f.cas);
  if (f && f.etatRetour) return String(f.etatRetour);
  if (f && f.limite) return 'a-deposer';
  if (l && l.etape && l.etape.suspendue) return 'suspendue';
  if (l && l.etape && l.etape.litige) return 'litige';
  if (l && l.statut === 'retourne') return 'reparti';
  return 'retour';
}

// Une commande suspendue : SON fil dit-il que le vendeur doit d'abord accepter le retour ? Le DERNIER message titré de Vinted décide (un ancien ne compte plus).
// `messages` pas lus ⇒ null (pas su) : l'écran dit « Suspendue », le mot de la liste.
export function attendVendeur(messages) {
  if (!Array.isArray(messages)) return null;
  for (let i = messages.length - 1; i >= 0; i--) { const x = (messages[i] && messages[i].entity) || {}, t = str(x.title) || str(x.status_title); if (!t) continue;
    return /attente\s+de\s+(?:la\s+)?r[ée]ponse\s+du\s+vendeur|awaiting\s+(?:the\s+)?seller|waiting\s+for\s+(?:the\s+)?seller/i.test(t); }
  return false;
}
