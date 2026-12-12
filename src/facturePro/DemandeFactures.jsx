// ════════════════════════════════════════════════════════════════════════════
//  « ENVOYER LA FACTURE À L'ACHETEUR ? » — LE POP-UP DES COMPTES PRO (11 déc., lot factures-pro-11dec)
// ════════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : « quand on fait une vente sur un compte pro, la personne doit demander, si ce n'est pas mis en
// automatique, l'envoi des factures ». Le dialogue v4 (src/natif/V4Dialogue.jsx) avec le robot partagé (src/robot/Robot.jsx) :
//   · UNE vente ⇒ « Envoyer la facture à l'acheteur ? », l'article, le montant, le canal (« par e-mail à … ») ;
//   · plusieurs ⇒ UN pop-up groupé « 3 factures à envoyer », la liste cochable (§2.10 : jamais trois pop-ups) ;
//   · boutons : Envoyer (plein) · Pas maintenant · « Toujours envoyer seul » (bascule le réglage de CES comptes) ; « Voir la
//     facture » sur chaque vente (la feuille d'envoi d'avant : destinataire prouvé, aperçu) ;
//   · « Ma facture » incomplète ⇒ rien ne part : ce qui manque, et « Compléter ma facture » (jamais une facture fausse) ;
//   · échec ⇒ « La facture n'est pas partie. Elle est gardée, numéro FA-… » + « Réessayer » ; « envoyée » seulement sur la
//     réponse du serveur d'envoi.
// QUOI demander : `aDemander` (src/facturePro/modeEnvoi.js) — ventes Pro PROUVÉES (jamais une conversation), compte en « Me
// demander » (ou repli d'un compte automatique), de moins de 14 jours, jamais déjà demandées (registre synchronisé
// `vrm_facture_demandes` : UNE fois, sur tous ses appareils ; une lecture ratée ⇒ on ne demande pas, plutôt que deux fois).
// App fermée ⇒ demandé à la réouverture. Jamais par-dessus une autre feuille, jamais avant que l'app soit posée.
import React from 'react';
import { tr } from '../i18n/index.js';
import { V4Dialogue } from '../natif/V4Dialogue.jsx';
// (12 déc., notifs-iphone) plus de robot : l'icône de VRM (celle de l'écran d'accueil) en tête du dialogue.
const IconeVrm = () => <img src="/vrm-icon-v5-96.png" alt="" width="40" height="40" style={{ display: 'block', borderRadius: 10 }} aria-hidden="true" draggable="false"/>;
import { useFactures, useEtatEnvoi, useFicheFacturation, listeVentesPro, commandesDeCoque, routeFacture, FeuilleFP, FeuilleFactureVente, FicheFacturation, relireFactures, relireEtatEnvoi, bloqueEnvoi, ecrireChampsFiche } from '../FacturePro.jsx';
import { aDemander, ID_DEMANDES, canalVente, avecModeCompte } from './modeEnvoi.js';
import { champsManquantsFacture } from './envoiAcheteur.js';
import { euros, jourParis } from './regle.js';

const DELAI_MS = 2500;
const autreFeuille = () => { try { return !!document.querySelector('.n-feuille-couche[data-n-etat="ouverte"], .n-feuille-couche[data-n-etat="entree"], [data-conseil-bulle], .vrm-fs[open], [role="alertdialog"]'); } catch (_) { return false; } };
const demandesDe = (brut) => { const o = {}; for (const [k, v] of Object.entries(brut && typeof brut === 'object' ? brut : {})) if (/^\d{4,20}$/.test(k) && v && typeof v === 'object') o[k] = v; return o; };

// Émettre (si besoin) puis envoyer UNE facture — les MÊMES appels que la feuille d'envoi (le serveur relit la preuve et la
// fiche, numérote par comparer-et-échanger, pose « en cours » avant d'envoyer). Rend { ok, numero, raison }.
export async function envoyerUneFacture(deps, it) {
  let numero = it.emise ? String(it.numero || '') : '';
  if (!it.emise) {
    const r = await routeFacture(deps, { action: 'emettre', confirme: true, tx: it.tx, compte: it.compte || '' });
    if (r.code !== 200) return { ok: false, numero: '', raison: r.j.manquants ? tr('fd.ilManque', { quoi: r.j.manquants.map((m) => m.l).join(', ') }) : String(r.j.message || tr('fd.pasEmise')) };
    numero = String((r.j.facture && r.j.facture.numero) || '');
  }
  const r2 = await routeFacture(deps, { action: 'envoyer', confirme: true, tx: it.tx });
  if (r2.j && r2.j.issue === 'envoye') return { ok: true, numero };
  return { ok: false, numero: String((r2.j && r2.j.facture && r2.j.facture.numero) || numero), incertain: r2.j && r2.j.issue === 'incertain', raison: String((r2.j && r2.j.envoi && r2.j.envoi.message) || (r2.j && r2.j.message) || tr('fd.pasEnvoyee')) };
}

export default function DemandeFactures({ deps, pret = true, silence = false }) {
  const d = useFactures(deps);
  const cfg = useFicheFacturation(deps);
  const etat = useEtatEnvoi(deps);
  const coque = deps.useVentesCoque ? deps.useVentesCoque() : { ventes: undefined };
  const commandesParTx = React.useMemo(() => commandesDeCoque(coque.ventes), [coque.ventes]);
  const [demandes, setDemandes] = React.useState(undefined);   // undefined en cours · null pas su · objet
  const [vue, setVue] = React.useState(null);                    // null · { items } (ouvert)
  const [coches, setCoches] = React.useState(new Set());
  const [enCours, setEnCours] = React.useState(null);            // { i, n }
  const [resultats, setResultats] = React.useState(null);        // [{ it, ok, numero, raison }]
  const [voir, setVoir] = React.useState(null);
  const [fiche, setFiche] = React.useState(null);
  // Ce qui a déjà été montré pendant CETTE visite : jamais rouvert, même si le registre n'a pas pu être écrit (§2.10).
  const montres = React.useRef(new Set());
  React.useEffect(() => { let m = false; Promise.resolve(deps.lireReglage(ID_DEMANDES)).then((x) => { if (!m) setDemandes(x === null || x === undefined ? null : demandesDe(x)); }).catch(() => { if (!m) setDemandes(null); }); return () => { m = true; }; }, [deps]);
  const repli = React.useMemo(() => new Set(((etat && etat.auto && etat.auto.essais) || []).filter((e) => e && e.repli && !e.avoir).map((e) => String(e.tx))), [etat]);
  const items = React.useMemo(() => {
    if (!d || !cfg || !demandes || commandesParTx === undefined) return null;
    return aDemander(listeVentesPro(d, commandesParTx, deps), { cfg, demandes, repli }).filter((x) => !montres.current.has(String(x.tx)));
  }, [d, cfg, demandes, commandesParTx, deps, repli]);
  // UNE fois : l'app posée, rien d'ouvert par-dessus ; toutes les ventes du moment dans le même pop-up.
  React.useEffect(() => {
    if (!pret || silence || vue || !items || !items.length) return undefined;
    const t = setTimeout(() => { if (autreFeuille()) return; items.forEach((x) => montres.current.add(String(x.tx))); setCoches(new Set(items.map((x) => String(x.tx)))); setResultats(null); setVue({ items }); }, DELAI_MS);
    return () => clearTimeout(t);
  }, [pret, silence, vue, items]);

  const noter = async (txs, reponse) => {
    // Le registre synchronisé : relu juste avant, seules CES ventes posées (comparer-et-échanger de `ecrireReglage`).
    try {
      const frais = await deps.lireReglage(ID_DEMANDES);
      if (frais === null || frais === undefined) return false;
      const at = new Date().toISOString();
      const nouv = {}; for (const tx of txs) nouv[String(tx)] = { at, reponse };
      const ok = await deps.ecrireReglage(ID_DEMANDES, { ...frais, ...nouv }, frais);
      if (ok) setDemandes((x) => ({ ...(x || {}), ...nouv }));
      return !!ok;
    } catch (_) { return false; }
  };
  const fermer = async (reponse = 'plus-tard') => {
    const v = vue; setVue(null);
    if (v && !resultats) await noter(v.items.map((x) => x.tx), reponse);
    setResultats(null);
  };
  // « Voir la facture » / « Compléter ma facture » : la feuille SEULE (le pop-up revient quand elle se ferme).
  if (voir) return <FeuilleFactureVente vente={{ tx: voir.tx, titre: voir.designation, venteLe: voir.venteLe, compte: voir.compte, commandes: (commandesParTx && commandesParTx.get(String(voir.tx))) || [] }} preuve={voir.preuve} facture={(d && d.factures.get(String(voir.tx))) || null} avoir={null} deps={deps} fermer={() => { setVoir(null); relireFactures(deps); }}/>;
  if (fiche) return <FeuilleFP titre={tr('fd.maFacture')} fermer={() => { setFiche(null); relireEtatEnvoi(deps); }} deps={deps} large data={{ 'data-fp-feuille-fiche': '' }}><FicheFacturation deps={deps} focus={fiche} surPrete={() => setFiche(null)}/></FeuilleFP>;
  if (!vue) return null;

  const liste = vue.items;
  const champs = champsManquantsFacture(cfg);
  const bloque = champs.length ? null : bloqueEnvoi(cfg, etat);
  const choisies = liste.filter((x) => coches.has(String(x.tx)));
  const un = liste.length === 1 ? liste[0] : null;

  const envoyer = async (toujours = false, quoi = choisies) => {
    if (toujours) {
      const uids = [...new Set(liste.map((x) => String(x.uid || '')).filter(Boolean))];
      if (uids.length) await ecrireChampsFiche(deps, (frais) => ({ envoiComptes: uids.reduce((m, u) => avecModeCompte({ envoiComptes: m }, 'vinted', u, 'auto'), (frais && frais.envoiComptes) || {}) }));
    }
    const res = [];
    for (let i = 0; i < quoi.length; i++) {
      setEnCours({ i: i + 1, n: quoi.length });
      const r = await envoyerUneFacture(deps, quoi[i]);
      // Numérotée mais pas partie : « Réessayer » renvoie la MÊME pièce (jamais réémise).
      res.push({ it: r.numero ? { ...quoi[i], emise: true, numero: r.numero } : quoi[i], ...r });
      if (!r.ok && /réseau|base|plafond/i.test(r.raison || '')) { for (const x of quoi.slice(i + 1)) res.push({ it: x, ok: false, numero: '', raison: tr('fd.serieArretee') }); break; }
    }
    setEnCours(null);
    await noter(quoi.map((x) => x.tx), toujours ? 'auto' : 'envoyee');
    const restees = liste.filter((x) => !quoi.includes(x));
    if (restees.length) await noter(restees.map((x) => x.tx), 'plus-tard');
    relireFactures(deps); relireEtatEnvoi(deps);
    const ko = res.filter((r) => !r.ok);
    if (!ko.length) { setVue(null); try { deps.toast(res.length === 1 ? tr('fd.ok1', { a: canalVente(res[0].it).a }) : tr('fd.okN', { n: res.length })); } catch (_) {} return; }
    setResultats(res);
  };

  // ── ÉCHEC : l'état RÉEL, la phrase qui rassure, « Réessayer » ──────────────
  if (resultats) {
    const ko = resultats.filter((r) => !r.ok); const ok = resultats.length - ko.length;
    return (
      <V4Dialogue ouverte onFermer={() => { setVue(null); setResultats(null); }} icone={<IconeVrm/>}
        titre={ko.length > 1 ? tr('fd.echec.titreN', { n: ko.length }) : tr('fd.echec.titre')}
        texte={ok ? tr('fd.echec.partielles', { n: ok }) : ''}
        principal={{ libelle: enCours ? tr('fd.envoi', enCours) : tr('fd.reessayer'), onClick: enCours ? null : () => envoyer(false, ko.map((r) => r.it)), attrs: { 'data-fd-reessayer': ko.length } }}
        secondaire={{ libelle: tr('fd.fermer'), onClick: () => { setVue(null); setResultats(null); } }}
        attrs={{ 'data-fd-dialogue': 'echec', 'data-fd-ko': ko.length }}>
        <ul className="n-fd-liste" data-fd-echecs="">
          {ko.map((r) => (
            <li key={r.it.tx} className="n-fd-ligne" data-fd-echec={r.it.tx} data-fd-numero={r.numero || ''}>
              <span className="n-fd-ligne-titre">{r.it.designation || tr('fa.venteN', { tx: r.it.tx })}</span>
              <span className="n-fd-ligne-sous">{r.numero ? tr('fd.echec.gardee', { numero: r.numero }) : tr('fd.echec.sansNumero')}</span>
              <span className="n-fd-ligne-sous" data-fd-raison="">{r.raison}</span>
            </li>
          ))}
        </ul>
      </V4Dialogue>
    );
  }

  // ── MENTIONS INCOMPLÈTES : rien ne part, ce qui manque, le geste ───────────
  if (champs.length) {
    return (
      <>
        <V4Dialogue ouverte onFermer={() => fermer('plus-tard')} icone={<IconeVrm/>}
          titre={un ? tr('fd.titre1') : tr('fd.titreN', { n: liste.length })}
          texte={tr('fd.manque.texte', { quoi: champs.map((c) => tr('fa.champ.' + c)).join(', ') })}
          principal={{ libelle: tr('fd.completer'), onClick: () => setFiche(champs[0]), attrs: { 'data-fd-completer': champs[0] } }}
          secondaire={{ libelle: tr('fd.pasMaintenant'), onClick: () => fermer('plus-tard') }}
          attrs={{ 'data-fd-dialogue': 'manque', 'data-fd-n': liste.length, 'data-fd-manque': champs.join(' ') }}>
          <ListeVentes liste={liste} coches={null}/>
        </V4Dialogue>
      </>
    );
  }

  const canal1 = un ? canalVente(un) : null;
  const texte = bloque && bloque.texte ? bloque.texte
    : un ? (canal1 && canal1.canal ? tr('fd.texte1', { canal: tr('fd.canalEmail', { a: canal1.a }) }) : tr('fd.sansCanal'))
    : tr('fd.texteN');
  const peutEnvoyer = !bloque && choisies.length > 0 && choisies.every((x) => canalVente(x).canal);
  return (
    <>
      <V4Dialogue ouverte onFermer={() => fermer('plus-tard')} icone={<IconeVrm/>}
        titre={un ? tr('fd.titre1') : tr('fd.titreN', { n: liste.length })}
        texte={texte}
        principal={{ libelle: enCours ? tr('fd.envoi', enCours) : un ? tr('fd.envoyer') : tr('fd.envoyerN', { n: choisies.length }), onClick: peutEnvoyer && !enCours ? () => envoyer(false) : null, attrs: { 'data-fd-envoyer': choisies.length } }}
        secondaire={{ libelle: tr('fd.pasMaintenant'), onClick: enCours ? () => {} : () => fermer('plus-tard') }}
        tertiaire={peutEnvoyer && !enCours ? { libelle: tr('fd.toujours'), onClick: () => envoyer(true) } : null}
        attrs={{ 'data-fd-dialogue': un ? 'une' : 'plusieurs', 'data-fd-n': liste.length, ...(bloque ? { 'data-fd-bloque': bloque.champ || 'oui' } : {}) }}>
        <ListeVentes liste={liste} coches={un ? null : coches} basculer={(tx) => setCoches((c) => { const n = new Set(c); if (n.has(tx)) n.delete(tx); else n.add(tx); return n; })} voir={(it) => setVoir(it)}/>
      </V4Dialogue>
    </>
  );
}

// La liste des ventes du pop-up : l'article, le montant, le compte et la date, le canal ; une case 44 px quand il y en a
// plusieurs ; « Voir la facture » (la feuille d'envoi, avec l'aperçu).
function ListeVentes({ liste, coches = null, basculer = null, voir = null }) {
  return (
    <ul className="n-fd-liste" data-fd-liste={liste.length}>
      {liste.map((it) => {
        const tx = String(it.tx); const c = canalVente(it);
        const montant = it.preuve && it.preuve.centimes != null ? euros(it.preuve.centimes) : '';
        const id = 'fd-case-' + tx;
        return (
          <li key={tx} className="n-fd-ligne" data-fd-vente={tx} data-fd-canal={c.canal || 'aucun'} data-fd-mode={it.mode || ''}>
            {coches ? <input id={id} type="checkbox" className="n-fd-case" checked={coches.has(tx)} onChange={() => basculer && basculer(tx)} aria-label={tr('fd.cocher', { article: it.designation || tx })} data-fd-case={tx}/> : null}
            <label htmlFor={coches ? id : undefined} className="n-fd-ligne-corps">
              <span className="n-fd-ligne-haut"><span className="n-fd-ligne-titre">{it.designation || tr('fa.venteN', { tx })}</span>{montant ? <b className="n-fd-montant" data-fd-montant="">{montant}</b> : null}</span>
              <span className="n-fd-ligne-sous">{[it.compte, it.venteLe ? jourParis(it.venteLe) : ''].filter(Boolean).join(' · ')}</span>
              <span className="n-fd-ligne-sous" data-fd-canal-texte="">{c.canal ? tr('fd.canalEmail', { a: c.a }) : tr('fd.sansCanalCourt')}</span>
            </label>
            {voir ? <button type="button" className="sb-lien n-fd-voir" onClick={() => voir(it)} data-fd-voir={tx}>{tr('fd.voir')}</button> : null}
          </li>
        );
      })}
    </ul>
  );
}
