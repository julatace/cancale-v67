// ═══════════════════════════════════════════════════════════════════════════
// COMPTA JUSTE (2) — LES ÉCRANS (24 déc. 2026, propositions 151, 157, 160, 162, 164, 165 validées par Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Aucune règle ici : chaque chiffre vient de son module pur (src/sortieSansVente.js, src/abattementCharges.js,
// src/journalPrixAchat.js, src/coutRetours.js, src/douaneAchat.js, src/ventePersonnelle.js). Chaque écriture part de SON
// toucher, par le geste annulable de l'app (`d.geste` = `gesteVrm` : relit la clé, n'y pose que SA sous-valeur, une lecture
// ratée n'écrit rien). Les dépendances de l'app arrivent par `d` (aucun import d'App.jsx : pas de cycle).
// « pas su » = « — » ; un total partiel = « au moins » avec le manque nommé ; une phrase visible courte, le reste sous « Pourquoi ? ».
import React from 'react';
import { tr, monnaie, date as dateLangue } from '../i18n/index.js';
import { Groupe, Rangee, Bouton, Pourquoi } from '../natif/index.js';
import { CLE_SORTIES_SANS_VENTE, MOTIFS_SORTIE, opSortie, opAnnulerSortie, sortiSansVente, pertesSorties } from '../sortieSansVente.js';
import { CLE_JOURNAL_PRIX, historiquePrix, opsRevenir } from '../journalPrixAchat.js';
import { douaneDe, patchDouane } from '../douaneAchat.js';
import { CLE_VENTES_PERSO, identiteVente, opVentePerso } from '../ventePersonnelle.js';
import { ABATTEMENT_VENTE } from '../abattementCharges.js';

const eurC = (c) => (c == null ? '—' : monnaie(c / 100));
const eurT = (t) => { const n = Number(String(t == null ? '' : t).replace(',', '.')); return String(t == null ? '' : t).trim() !== '' && Number.isFinite(n) ? eurC(Math.round(n * 100)) : tr('cj2.journal.vide'); };
const jour = (iso) => { const t = Date.parse(String(iso || '')); return Number.isFinite(t) ? dateLangue(new Date(t), { day: '2-digit', month: '2-digit', year: '2-digit' }) : '—'; };

// Relire quand une des clés change (la sauvegarde de l'app émet `vrm:save`).
function useCles(cles) {
  const [, setT] = React.useState(0);
  React.useEffect(() => {
    const f = (e) => { const k = e && e.detail && e.detail.k; if (cles.includes(k)) setT((x) => x + 1); };
    window.addEventListener('vrm:save', f);
    return () => window.removeEventListener('vrm:save', f);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
const lire = (d, k, defaut) => { try { return d.load(k, defaut); } catch (_) { return undefined; } };

// ── LA FICHE D'UN ARTICLE : sortie sans vente (151), douane (164), journal du prix d'achat (160) ───────────────────────
// numero : SON N° ; idFiche : l'id de SA fiche (l'annonce) ; d = { load, geste, askChoix, askConfirm, askText, toast, cleNum,
// prixAchat(num) → euros|null, vendu(num) → true|false|null }.
export function ComptaArticle({ numero, idFiche = '', d }) {
  useCles([CLE_SORTIES_SANS_VENTE, CLE_JOURNAL_PRIX, 'vinted_annonce_numeros', 'vinted_buyprice_by_num']);
  if (!numero || !d) return null;
  const sorties = lire(d, CLE_SORTIES_SANS_VENTE, null);
  const sortie = sortiSansVente(sorties, numero, d.cleNum);
  const prix = d.prixAchat ? d.prixAchat(numero) : null;
  const prixC = prix == null ? null : Math.round(Number(prix) * 100);
  const fiches = lire(d, 'vinted_annonce_numeros', {}) || {};
  const fiche = idFiche && fiches ? fiches[String(idFiche)] : null;
  const dou = fiche ? douaneDe(fiche) : null;
  const journal = lire(d, CLE_JOURNAL_PRIX, []);
  const histo = historiquePrix(journal, { ids: idFiche ? [String(idFiche)] : [], num: numero, cle: d.cleNum }) || [];

  const sortir = async () => {
    const motif = await d.askChoix({ title: tr('cj2.sortie.question'), desc: tr('cj2.sortie.desc'), options: MOTIFS_SORTIE.map((m) => [m, tr('cj2.motif.' + m)]), cancel: tr('cj2.annuler') });
    if (!motif) return;
    const op = opSortie({ carte: lire(d, CLE_SORTIES_SANS_VENTE, {}), num: numero, motif, vendu: d.vendu ? d.vendu(numero) : null, cle: d.cleNum });
    if (!op) { d.toast(tr(d.vendu && d.vendu(numero) === true ? 'cj2.sortie.vendu' : 'cj2.sortie.pasSu'), 'err'); return; }
    d.geste(tr('cj2.sortie.fait', { num: numero, motif: tr('cj2.motif.' + motif) }), [op], {}, null, '');
  };
  const annulerSortie = () => {
    const op = opAnnulerSortie({ carte: lire(d, CLE_SORTIES_SANS_VENTE, null), num: numero, cle: d.cleNum });
    if (op) d.geste(tr('cj2.sortie.annule', { num: numero }), [op], {}, null, '');
  };
  const saisirDouane = async () => {
    if (!fiche) return;
    const droits = await d.askText({ title: tr('cj2.douane.droits'), value: String(fiche.douaneDroits || ''), inputMode: 'decimal' });
    if (droits == null) return;
    const tva = await d.askText({ title: tr('cj2.douane.tva'), value: String(fiche.douaneTva || ''), inputMode: 'decimal' });
    if (tva == null) return;
    const patch = patchDouane({ droits, tva });
    if (!patch) { d.toast(tr('cj2.douane.illisible'), 'err'); return; }
    d.geste(tr('cj2.douane.fait', { num: numero }), [{ k: 'vinted_annonce_numeros', type: 'champs', id: String(idFiche), apres: patch, avant: { douaneDroits: fiche.douaneDroits, douaneTva: fiche.douaneTva } }], {}, null, 'prix.achat');
  };
  const revenir = (l) => {
    const ops = opsRevenir(l, { fiches: lire(d, 'vinted_annonce_numeros', {}), ventes: lire(d, 'vinted_sale_overrides', {}), parNum: lire(d, 'vinted_buyprice_by_num', {}) });
    if (!ops) return;
    d.geste(tr('cj2.journal.revenu', { prix: eurT(l.de) }), ops, {}, null, 'prix.achat');
  };

  return (
    <Groupe titre={tr('cj2.art.titre')} attrs={{ 'data-compta-article': numero }}>
      {sortie ? (
        <Rangee titre={tr('cj2.sortie.etat', { motif: tr('cj2.motif.' + sortie.motif), date: jour(sortie.at) })}
          sousTitre={prixC == null ? tr('cj2.sortie.pertePasSu') : tr('cj2.sortie.perte', { montant: eurC(prixC) })}
          attrs={{ 'data-sortie-sans-vente': sortie.motif, 'data-sortie-perte': prixC == null ? '' : String(prixC) }}
          pied={<Bouton variante="texte" taille="compact" onClick={annulerSortie} attrs={{ 'data-sortie-annuler': '' }}>{tr('cj2.sortie.annuler')}</Bouton>}/>
      ) : (
        <Rangee titre={tr('cj2.sortie.bouton')} onClick={sortir} attrs={{ 'data-sortie-ouvrir': '' }}/>
      )}
      {fiche ? (
        <Rangee titre={dou && dou.saisie ? tr('cj2.douane.etat', { montant: dou.valide ? eurC(dou.centimes) : '—' }) : tr('cj2.douane.bouton')} onClick={saisirDouane}
          attrs={{ 'data-douane': dou && dou.saisie ? (dou.valide ? String(dou.centimes) : 'illisible') : '' }}/>
      ) : null}
      {histo.length ? (
        <Rangee titre={tr('cj2.journal.titre')} attrs={{ 'data-journal-prix': String(histo.length) }}
          pied={<div className="vrm-cj2-journal">{histo.slice(0, 5).map((l, i) => (
            <div key={`${l.at}:${l.de}:${l.vers}:${l.src}`} className="vrm-cj2-journal-ligne" data-journal-ligne={l.src}>
              <span>{jour(l.at)} · {tr('cj2.journal.ligne', { de: eurT(l.de), vers: eurT(l.vers) })} · {tr(l.src === 'recu' ? 'cj2.journal.recu' : 'cj2.journal.tape')}{l.ap ? ' · ' + l.ap : ''}</span>
              {String(l.de || '').trim() ? <Bouton variante="texte" taille="compact" onClick={() => revenir(l)} attrs={{ 'data-journal-revenir': '' }}>{tr('cj2.journal.revenir', { prix: eurT(l.de) })}</Bouton> : null}
            </div>))}</div>}/>
      ) : null}
      <Pourquoi>{tr('cj2.art.aide')}</Pourquoi>
    </Groupe>
  );
}

// ── UNE VENTE « AFFAIRE PERSONNELLE » (165) — dans la fiche ouverte depuis CETTE vente ───────────────────────────────
// depuis : la ligne de la fiche ({ contexte: 'vente', site, tx }) ; d = { load, geste, askConfirm }.
export function VentePerso({ depuis, d }) {
  useCles([CLE_VENTES_PERSO]);
  const id = depuis && depuis.contexte === 'vente' ? identiteVente(depuis.site, depuis.tx) : '';
  if (!id || !d) return null;
  const carte = lire(d, CLE_VENTES_PERSO, null);
  if (carte === undefined) return null;
  const est = !!(carte && carte[id]);
  const basculer = async () => {
    if (!est && !(await d.askConfirm({ title: tr('cj2.perso.question'), desc: tr('cj2.perso.desc'), ok: tr('cj2.perso.oui'), cancel: tr('cj2.annuler') }))) return;
    const op = opVentePerso({ carte: lire(d, CLE_VENTES_PERSO, {}), id, perso: !est });
    if (op) d.geste(tr(est ? 'cj2.perso.retire' : 'cj2.perso.fait'), [op], {}, null, '');
  };
  return (
    <div className="vrm-cj2-perso" data-vente-perso={est ? '1' : '0'} data-vente-perso-id={id}>
      {est ? <p className="vrm-cj2-note">{tr('cj2.perso.etat')}</p> : null}
      <Bouton variante="texte" taille="compact" onClick={basculer} attrs={{ 'data-vente-perso-basculer': '' }}>{tr(est ? 'cj2.perso.remettre' : 'cj2.perso.bouton')}</Bouton>
    </div>
  );
}
// La phrase qui le DIT dans Déclarer : « 2 ventes personnelles hors de ton CA. »
export function NoteVentesPerso({ d }) {
  useCles([CLE_VENTES_PERSO]);
  const carte = d ? lire(d, CLE_VENTES_PERSO, null) : null;
  const n = carte && typeof carte === 'object' ? Object.keys(carte).filter((k) => carte[k]).length : 0;
  if (!n) return null;
  return <p className="vrm-ac-couv" data-ventes-perso-n={n}>{tr('cj2.perso.note', { n })}</p>;
}

// ── LES PERTES DE L'ANNÉE : SORTIES SANS VENTE (151, 24 déc. compta-restes) ────────────────────────────────────────
// La règle `pertesSorties` (src/sortieSansVente.js) sur l'année civile `annee` (la date de SA sortie) : au prix d'achat SAISI, lu au
// calcul (`d.prixAchat`) ; un article sans prix ⇒ « au moins », le manque nommé. Carte pas lue ⇒ « — ». Aucune sortie ⇒ rien.
// d = { load, prixAchat(num) → euros|null }.
export function PertesSortiesCarte({ d, annee = new Date().getFullYear() }) {
  useCles([CLE_SORTIES_SANS_VENTE, 'vinted_buyprice_by_num', 'vinted_annonce_numeros']);
  if (!d) return null;
  const carte = lire(d, CLE_SORTIES_SANS_VENTE, null);
  const P = pertesSorties(carte, { prixDe: (n) => (d.prixAchat ? d.prixAchat(n) : null), dans: (at) => String(at || '').slice(0, 4) === String(annee) });
  if (P && !P.n) return null;
  if (!P) return carte === null ? null : <Groupe titre={tr('cj2.pertes.titre', { annee: String(annee) })} attrs={{ 'data-pertes-sorties': 'passu' }}><Rangee titre={tr('cj2.pertes.pasSu')} indisponible/></Groupe>;
  const valeur = P.sansPrix === P.n ? '—' : (P.auMoins ? tr('cj2.ab.auMoins') + ' ' : '') + eurC(P.centimes);
  return (
    <Groupe titre={tr('cj2.pertes.titre', { annee: String(annee) })} attrs={{ 'data-pertes-sorties': String(P.centimes), 'data-pertes-n': String(P.n), 'data-pertes-sans-prix': String(P.sansPrix) }}>
      <Rangee titre={tr(P.n === 1 ? 'cj2.pertes.n1' : 'cj2.pertes.n', { n: P.n })} sousTitre={P.sansPrix ? tr('cj2.pertes.sansPrix', { n: P.sansPrix }) : ''} valeur={valeur}/>
      {MOTIFS_SORTIE.filter((m) => P.parMotif[m]).map((m) => { const g = P.parMotif[m]; return (
        <Rangee key={m} titre={tr('cj2.motif.' + m) + ' · ' + g.n} valeur={g.sansPrix === g.n ? '—' : (g.sansPrix ? tr('cj2.ab.auMoins') + ' ' : '') + eurC(g.centimes)} attrs={{ 'data-pertes-motif': m }}/>); })}
      <Pourquoi>{tr('cj2.pertes.aide')}</Pourquoi>
    </Groupe>
  );
}

// ── TES CHARGES FACE AUX 71 % (157) ───────────────────────────────────────────────────────────────────────────────
// R : `chargesFaceAbattement` (null ⇒ rien à montrer).
export function AbattementCarte({ R }) {
  if (!R) return null;
  return (
    <Groupe titre={tr('cj2.ab.titre', { annee: String(R.annee) })} attrs={{ 'data-abattement': R.verdict, 'data-abattement-pct': String(R.pct), 'data-abattement-partiel': R.partiel ? '1' : '0' }}>
      <Rangee titre={(R.partiel ? tr('cj2.ab.auMoins') + ' ' : '') + tr('cj2.ab.pct', { pct: R.pct + '\u00a0%', abattement: ABATTEMENT_VENTE + '\u00a0%' })}
        sousTitre={tr('cj2.ab.' + R.verdict)} note={R.verdict === 'depasse' ? tr('cj2.ab.comptable') : ''}/>
      <Rangee titre={tr('cj2.ab.couverture', { n: R.n, sans: R.sansAchat })} sousTitre={R.fixes == null ? tr('cj2.ab.fraisPasLus') : ''}/>
      <Pourquoi>{tr('cj2.ab.aide')}</Pourquoi>
    </Groupe>
  );
}

// ── CE QUE LES RETOURS ONT COÛTÉ (162) ─────────────────────────────────────────────────────────────────────────────
// R : `coutRetoursMois` (undefined en cours · null pas su · objet) ; mois : le libellé du mois.
export function CoutRetoursCarte({ R, mois = '' }) {
  if (R === undefined) return null;
  if (R === null) return <Groupe titre={tr('cj2.ret.titre', { mois })}><Rangee titre={tr('cj2.ret.pasSu')} indisponible/></Groupe>;
  const rien = !R.rembourse.n && !R.remis.n && !R.nonRevenus.n && !R.enCours.n && !R.sansDate;
  if (rien) return null;
  return (
    <Groupe titre={tr('cj2.ret.titre', { mois })} attrs={{ 'data-cout-retours': String(R.perte), 'data-cout-retours-aumoins': R.auMoins ? '1' : '0' }}>
      <Rangee titre={(R.auMoins ? tr('cj2.ab.auMoins') + ' ' : '') + tr('cj2.ret.perte', { montant: eurC(R.perte) })}
        sousTitre={[R.nonRevenus.n ? tr('cj2.ret.nonRevenus', { n: R.nonRevenus.n, montant: eurC(R.nonRevenus.centimes) }) : '', R.nonRevenus.sansPrix ? tr('cj2.ret.sansPrix', { n: R.nonRevenus.sansPrix }) : ''].filter(Boolean).join(' · ')}/>
      {R.remis.n ? <Rangee titre={tr('cj2.ret.remis', { n: R.remis.n })}/> : null}
      {R.rembourse.n ? <Rangee titre={tr('cj2.ret.rembourse', { montant: eurC(R.rembourse.centimes) })} sousTitre={R.rembourse.illisibles ? tr('cj2.ret.illisibles', { n: R.rembourse.illisibles }) : ''}/> : null}
      <Rangee titre={R.fraisLus ? tr('cj2.ret.frais', { montant: eurC(R.frais.centimes) }) : tr('cj2.ret.fraisPasLus')}/>
      {R.enCours.n || R.sansDate ? <Rangee titre={[R.enCours.n ? tr('cj2.ret.enCours', { n: R.enCours.n }) : '', R.sansDate ? tr('cj2.ret.sansDate', { n: R.sansDate }) : ''].filter(Boolean).join(' · ')}/> : null}
      <Pourquoi>{tr('cj2.ret.aide')}</Pourquoi>
    </Groupe>
  );
}
