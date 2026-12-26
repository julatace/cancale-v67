// ════════════════════════════════════════════════════════════════════════════
//  L'ADMINISTRATION, LOT 3 — TOUT CE QUI SE PASSE DANS VRM (7 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Chargé À LA DEMANDE (React.lazy depuis src/composants/TableauProprietaire.jsx) : rien au
// démarrage. Lit `/api/compte?mode=pilotage&quoi=tableau` (api/_lib/admin-tableau.js) — la
// porte est CÔTÉ SERVEUR (propriétaire seul, 403 sinon) ; l'écran ne décide rien.
// Que des agrégats : aucun vendeur, aucun article, aucun message. Rien gardé dans le navigateur.
// Trois états partout (§5) : lecture · « — » avec la raison · la valeur.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { CadreCourbe } from './TableauProprietaire.jsx';
import { Mur, Cadre, Chiffres, Lignes, Table } from '../admin/cadres.jsx';   // (26 déc.) des cadres, des chiffres, des graphiques

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 17, fontWeight: 600, margin: '24px 0 8px', color: 'var(--vrm-ink)' },
};
const RAISONS = ['base', 'egress-illisible', 'journaux-vercel'];
const pasSu = (R, cle) => { const r = (R || {})[cle]; return tr('tp.pasSu', { raison: tr(RAISONS.includes(r) ? 'adm3.raison.' + r : 'tp.raison.pasLu') }); };
const nombre = (n) => new Intl.NumberFormat(localeCourante()).format(n);
const euros = (c) => new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', maximumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
const jourCourt = (j) => { try { return new Date(j + 'T12:00:00Z').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }).replace('.', ''); } catch (_) { return j; } };
const dateHeure = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return '—'; } };
const NOMS_COMPOSANTS = ['base', 'connexion', 'emails', 'envoi', 'notifications', 'extension'];
const composant = (c) => (NOMS_COMPOSANTS.includes(c) ? tr('tp.composant.' + c) : c);
const SITES = { ebay: 'eBay', lbc: 'Leboncoin', vc: 'Vestiaire' };

const chiffre = (cle, libelle, valeur, sous = '', plus = null) => ({ cle, libelle, valeur: valeur == null ? null : valeur, sous: sous || '', attrs: { 'data-adm3': cle, 'data-valeur': valeur == null ? '' : String(valeur), title: sous || undefined }, ...(plus || {}) });
const compte = (x) => (x == null ? null : nombre(x.total));
const jourLu = (x) => (x ? jourCourt(new Date(x).toLocaleDateString('en-CA')) : '—');
const sousRecents = (x, R, cle) => (x == null ? pasSu(R, cle) : tr('adm3.sur30', { n: nombre(x.recents) }));

export function AdminActivite({ entetes, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  useLangue();
  const [d, setD] = React.useState(undefined);
  const [raison, setRaison] = React.useState('');
  const lire = React.useCallback(async (frais = false) => {
    setD(undefined);
    try {
      const r = await fetcher('/api/compte?mode=pilotage&quoi=tableau' + (frais ? '&frais=1' : ''), { headers: entetes ? entetes() : {}, cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true) { setD(j); return; }
      setRaison(tr(r.status === 403 ? 'tp.panne.proprio' : 'tp.panne.serveur'));
    } catch (_) { setRaison(tr('tp.panne.reseau')); }
    setD(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  const tete = <h3 style={S.titre}>{tr('adm3.activite')}</h3>;
  if (d === undefined) return <div data-adm3-etat="lecture">{tete}<p style={S.muet}>{tr('tp.lecture')}</p></div>;
  if (d === null) return <div data-adm3-etat="pas-su">{tete}<p style={S.muet}>— {raison} <button type="button" className="vrm-lien-action" onClick={() => lire(true)}>{tr('tp.reessayer')}</button></p></div>;

  const R = d.raisons || {};
  const A = d.activite || {}, v = A.vinted, an = A.annonces, g = d.garde, so = d.sondes, de = d.desinscrits, su = d.support, co = d.communaute || {}, q = d.quotas || {};
  const T = v ? v.totaux : null;
  const points = (f) => (v ? v.jours.map((j) => ({ jour: j.jour, n: f(j) })) : []);
  const SORTES = ['captcha', '403', '429', 'pause', 'prudence'];
  const lu = [tr('adm3.activiteSous'), tr('tp.luLe', { quand: dateHeure(d.at) }), d.memoire ? tr('adm3.memoire') : ''].filter(Boolean);
  const argentSous = T ? [T.autresDevises ? tr('adm3.autresDevises', { n: nombre(T.autresDevises) }) : '', T.prixIllisibles ? tr('adm3.prixIllisibles', { n: nombre(T.prixIllisibles) }) : ''].filter(Boolean).join(' · ') : pasSu(R, 'activite');
  const etat = (e, a) => tr('adm3.enCoursAnnulees', { e: nombre(e), a: nombre(a) });
  return (
    <div data-adm3-etat="lu" data-adm3-at={d.at}>
      <Mur>
        <Chiffres cases={[
          chiffre('argent-ventes', tr('adm3.argentVentes'), T ? euros(T.ventes.centimes) : null, argentSous, { fort: true }),
          chiffre('ventes', tr('adm3.ventes30'), T ? nombre(T.ventes.finalisees) : null, T ? etat(T.ventes.enCours, T.ventes.annulees) : pasSu(R, 'activite')),
          chiffre('argent-achats', tr('adm3.argentAchats'), T ? euros(T.achats.centimes) : null, T ? '' : pasSu(R, 'activite')),
          chiffre('achats', tr('adm3.achats30'), T ? nombre(T.achats.finalisees) : null, T ? etat(T.achats.enCours, T.achats.annulees) : pasSu(R, 'activite')),
          chiffre('vendeurs', tr('adm3.vendeursActifs'), T ? nombre(T.vendeurs) : null, T ? '' : pasSu(R, 'activite')),
          chiffre('annonces', tr('adm3.annonces'), an ? nombre(an.total) : null, an ? [tr('adm3.annoncesComptes', { n: nombre(an.comptes) }), an.incomplets ? tr('adm3.annoncesIncompletes', { n: nombre(an.incomplets) }) : ''].filter(Boolean).join(' · ') : pasSu(R, 'annonces')),
        ]}/>
        <CadreCourbe cle="adm3-argent" aide={[tr('adm3.prixVente'), tr('adm3.prixAchat'), tr('adm3.vendeursActifsSous'), tr('adm3.fonctionsSous')]} taille="plein" forme="colonnes" titre={tr('adm3.courbeArgent')} valeur={T ? euros(T.ventes.centimes) : null} points={points((j) => j.ventes.centimes / 100)} format={(v) => euros(Math.round(v * 100))} vide={pasSu(R, 'activite')}/>
        <CadreCourbe cle="adm3-ventes" forme="colonnes" titre={tr('adm3.courbeVentes')} valeur={T ? nombre(T.ventes.finalisees) : null} points={points((j) => j.ventes.finalisees)} vide={pasSu(R, 'activite')}/>
        <CadreCourbe cle="adm3-achats" forme="colonnes" titre={tr('adm3.courbeAchats')} valeur={T ? nombre(T.achats.finalisees) : null} points={points((j) => j.achats.finalisees)} vide={pasSu(R, 'activite')}/>
        <Cadre titre={tr('adm3.autresSites')} attrs={{ 'data-adm3-sites': A.sites ? A.sites.length : '' }}>
          {!A.sites ? <p className="ad-vide">— {pasSu(R, 'sites')}</p> : <Table libelle={tr('adm3.autresSites')} tetes={[tr('adm3.site'), tr('adm3.col.vendeurs'), tr('adm3.col.ventesLues'), tr('adm3.col.annoncesLues')]}
            lignes={A.sites.map((x) => ({ cle: x.site, attrs: { 'data-adm3-site': x.site, 'data-n': x.vendeurs }, c: [SITES[x.site] || x.site, nombre(x.vendeurs), jourLu(x.ventesLues), jourLu(x.annoncesLues)] }))}/>}
        </Cadre>
        <Cadre titre={tr('adm3.garde')} attrs={{ 'data-adm3-garde': g ? g.jours.length : 'pas-su' }}>
          {!g ? <p className="ad-vide">— {pasSu(R, 'garde')}</p> : (<>
            <Chiffres cases={[
              chiffre('captchas', tr('adm3.captchas7'), nombre(g.totaux.captcha)),
              chiffre('refus', tr('adm3.refus7'), nombre(g.totaux['403'] + g.totaux['429']), tr('adm3.refusSous', { a: nombre(g.totaux['403']), b: nombre(g.totaux['429']) })),
              chiffre('pauses', tr('adm3.pauses7'), nombre(g.totaux.pause + g.totaux.prudence)),
              chiffre('verification', tr('adm3.enVerification'), nombre(g.enVerification), tr('adm3.comptesTouches', { n: g.comptesTouches })),
            ]}/>
            <Table libelle={tr('adm3.garde')} tetes={[tr('tp.jour'), ...SORTES.map((k) => tr('adm3.sorte.' + k))]}
              lignes={g.jours.slice().reverse().map((j) => ({ cle: j.jour, attrs: { 'data-adm3-garde-jour': j.jour }, c: [jourCourt(j.jour), ...SORTES.map((k) => nombre(j[k]))] }))}/>
          </>)}
        </Cadre>
        <Cadre titre={tr('adm3.composants')} attrs={{ 'data-adm3-sondes': so ? so.composants.length : '' }}>
          {!so ? <p className="ad-vide">— {pasSu(R, 'sondes')}</p> : !so.composants.length ? <p className="ad-vide">{tr('tp.raison.sondes-absentes')}</p>
            : <Lignes lignes={so.composants.map((c) => ({ cle: c.composant, libelle: composant(c.composant), valeur: <>{c.etat === 'ok' ? null : <span aria-hidden="true" style={{ color: 'var(--vrm-vif)' }}>● </span>}{tr('adm3.etat.' + c.etat)}</>, attrs: { 'data-adm3-composant': c.composant, 'data-etat': c.etat } }))}/>}
        </Cadre>
        <Cadre titre={tr('adm3.incidents30')} valeur={so ? nombre(so.incidents.length) : null} attrs={{ 'data-adm3-incidents': so ? so.incidents.length : '' }}>
          {so && so.incidents.length ? <Lignes lignes={so.incidents.map((x) => ({ cle: x.composant + '|' + x.debut, libelle: composant(x.composant) + ' · ' + dateHeure(x.debut), valeur: x.fin ? tr('adm3.duree', { min: x.dureeMin == null ? '?' : nombre(x.dureeMin) }) : tr('adm3.enCours'), attrs: { 'data-adm3-incident': x.composant } }))}/> : null}
        </Cadre>
        <Chiffres cases={[
          chiffre('desinscrits', tr('adm3.desinscrits'), de ? nombre(de.total) : null, de ? tr('adm3.sur30', { n: nombre(de.j30) }) : pasSu(R, 'desinscrits')),
          chiffre('signalements', tr('adm3.signalements'), su && su.signalements ? nombre(su.signalements.total) : null, su && su.signalements ? tr('adm3.nonTraites', { n: nombre(su.signalements.nonTraites) }) : pasSu(R, 'signalements')),
          chiffre('aide', tr('adm3.demandesAide'), su && su.aide ? nombre(su.aide.total) : null, su && su.aide ? tr('adm3.sur30', { n: nombre(su.aide.recents) }) : pasSu(R, 'aide')),
          chiffre('fonctions', tr('adm3.fonctions'), q.fonctions == null ? null : `${nombre(q.fonctions)} / ${nombre(q.plafondFonctions)}`),
          chiffre('egress', tr('adm3.egress'), q.egress == null ? null : nombre(q.egress), q.egress == null ? pasSu(R, 'egress') : ''),
          chiffre('erreurs-serveur', tr('adm3.erreursServeur'), q.erreursServeur == null ? null : nombre(q.erreursServeur), q.erreursServeur == null ? pasSu(R, 'erreursServeur') : ''),
        ]}/>
        <Cadre taille="plein" titre={tr('adm3.communaute')} aide={lu}>
          <Chiffres cases={['profils', 'conversations', 'messages', 'groupes', 'signalements'].map((k) => chiffre('commu-' + k, tr('adm3.commu.' + k), compte(co[k]), sousRecents(co[k], R, 'communaute.' + k)))}/>
        </Cadre>
      </Mur>
      <button type="button" className="ad-bouton" data-adm3-relire="" title={lu.join(' · ')} onClick={() => lire(true)}>{tr('tp.relire')}</button>
    </div>
  );
}
export default AdminActivite;
