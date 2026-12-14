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
import { Courbe } from './TableauProprietaire.jsx';

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 17, fontWeight: 600, margin: '24px 0 8px', color: 'var(--vrm-ink)' },
  carte: { background: 'var(--vrm-surface)', borderRadius: 14, boxShadow: '0 0 0 .5px var(--vrm-line)', padding: '12px 14px', minWidth: 0 },
  grille: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 10 },
  large: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 10 },
  th: { textAlign: 'right', fontWeight: 600, color: 'var(--vrm-muted)', padding: '4px 6px', whiteSpace: 'nowrap' },
  td: { textAlign: 'right', padding: '5px 6px', color: 'var(--vrm-ink)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' },
  tete: { color: 'var(--vrm-ink)', fontWeight: 600, fontSize: 13, margin: 0 },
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

function Chiffre({ cle, lib, valeur, sous }) {
  const inconnu = valeur == null;
  return (
    <div style={S.carte} data-adm3={cle} data-valeur={inconnu ? '' : String(valeur)}>
      <p style={{ ...S.muet, margin: 0 }}>{lib}</p>
      <p style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.15, margin: '4px 0 2px', fontVariantNumeric: 'tabular-nums', color: inconnu ? 'var(--vrm-muted)' : 'var(--vrm-ink)', overflowWrap: 'anywhere' }}>{inconnu ? '—' : valeur}</p>
      {sous ? <p style={{ ...S.muet, fontSize: 12 }}>{sous}</p> : null}
    </div>
  );
}
const compte = (x) => (x == null ? null : nombre(x.total));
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
  return (
    <div data-adm3-etat="lu" data-adm3-at={d.at}>
      {tete}
      <p style={{ ...S.muet, marginBottom: 8 }}>{tr('adm3.activiteSous')} · {tr('tp.luLe', { quand: dateHeure(d.at) })}{d.memoire ? ' · ' + tr('adm3.memoire') : ''} · <button type="button" data-adm3-relire="" onClick={() => lire(true)} style={{ minHeight: 44, padding: '0 4px', background: 'none', border: 0, color: 'var(--vrm-accent)', fontSize: 13, cursor: 'pointer' }}>{tr('tp.relire')}</button></p>
      <div style={S.grille}>
        <Chiffre cle="ventes" lib={tr('adm3.ventes30')} valeur={T ? nombre(T.ventes.finalisees) : null} sous={T ? tr('adm3.enCoursAnnulees', { e: nombre(T.ventes.enCours), a: nombre(T.ventes.annulees) }) : pasSu(R, 'activite')}/>
        <Chiffre cle="argent-ventes" lib={tr('adm3.argentVentes')} valeur={T ? euros(T.ventes.centimes) : null} sous={T ? [tr('adm3.prixVente'), T.autresDevises ? tr('adm3.autresDevises', { n: nombre(T.autresDevises) }) : '', T.prixIllisibles ? tr('adm3.prixIllisibles', { n: nombre(T.prixIllisibles) }) : ''].filter(Boolean).join(' · ') : pasSu(R, 'activite')}/>
        <Chiffre cle="achats" lib={tr('adm3.achats30')} valeur={T ? nombre(T.achats.finalisees) : null} sous={T ? tr('adm3.enCoursAnnulees', { e: nombre(T.achats.enCours), a: nombre(T.achats.annulees) }) : pasSu(R, 'activite')}/>
        <Chiffre cle="argent-achats" lib={tr('adm3.argentAchats')} valeur={T ? euros(T.achats.centimes) : null} sous={T ? tr('adm3.prixAchat') : pasSu(R, 'activite')}/>
        <Chiffre cle="vendeurs" lib={tr('adm3.vendeursActifs')} valeur={T ? nombre(T.vendeurs) : null} sous={T ? tr('adm3.vendeursActifsSous') : pasSu(R, 'activite')}/>
        <Chiffre cle="annonces" lib={tr('adm3.annonces')} valeur={an ? nombre(an.total) : null} sous={an ? [tr('adm3.annoncesComptes', { n: nombre(an.comptes) }), an.incomplets ? tr('adm3.annoncesIncompletes', { n: nombre(an.incomplets) }) : ''].filter(Boolean).join(' · ') : pasSu(R, 'annonces')}/>
      </div>
      <div style={{ ...S.large, marginTop: 10 }}>
        <Courbe cle="adm3-ventes" titre={tr('adm3.courbeVentes')} points={points((j) => j.ventes.finalisees)} vide={pasSu(R, 'activite')}/>
        <Courbe cle="adm3-argent" titre={tr('adm3.courbeArgent')} points={points((j) => j.ventes.centimes)} format={euros} vide={pasSu(R, 'activite')}/>
        <Courbe cle="adm3-achats" titre={tr('adm3.courbeAchats')} points={points((j) => j.achats.finalisees)} vide={pasSu(R, 'activite')}/>
      </div>
      <div style={{ ...S.carte, marginTop: 10 }} data-adm3-sites={A.sites ? A.sites.length : ''}>
        <p style={S.tete}>{tr('adm3.autresSites')}</p>
        {!A.sites ? <p style={S.muet}>— {pasSu(R, 'sites')}</p> : (
          <div style={{ overflowX: 'auto', marginTop: 6 }}>
            <table style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
              <thead><tr><th style={{ ...S.th, textAlign: 'left', paddingLeft: 0 }}>{tr('adm3.site')}</th><th style={S.th}>{tr('adm3.col.vendeurs')}</th><th style={S.th}>{tr('adm3.col.ventesLues')}</th><th style={S.th}>{tr('adm3.col.annoncesLues')}</th></tr></thead>
              <tbody>{A.sites.map((x) => (
                <tr key={x.site} data-adm3-site={x.site} data-n={x.vendeurs} style={{ borderTop: '.5px solid var(--vrm-line)' }}>
                  <td style={{ ...S.td, textAlign: 'left', paddingLeft: 0 }}>{SITES[x.site] || x.site}</td>
                  <td style={S.td}>{nombre(x.vendeurs)}</td>
                  <td style={{ ...S.td, color: x.ventesLues ? 'var(--vrm-ink)' : 'var(--vrm-muted)' }}>{x.ventesLues ? jourCourt(new Date(x.ventesLues).toLocaleDateString('en-CA')) : '—'}</td>
                  <td style={{ ...S.td, color: x.annoncesLues ? 'var(--vrm-ink)' : 'var(--vrm-muted)' }}>{x.annoncesLues ? jourCourt(new Date(x.annoncesLues).toLocaleDateString('en-CA')) : '—'}</td>
                </tr>))}</tbody>
            </table>
          </div>
        )}
      </div>

      <h3 style={S.titre}>{tr('adm3.garde')}</h3>
      {!g ? <p style={S.muet} data-adm3-garde="pas-su">— {pasSu(R, 'garde')}</p> : (
        <>
          <div style={S.grille}>
            <Chiffre cle="captchas" lib={tr('adm3.captchas7')} valeur={nombre(g.totaux.captcha)}/>
            <Chiffre cle="refus" lib={tr('adm3.refus7')} valeur={nombre(g.totaux['403'] + g.totaux['429'])} sous={tr('adm3.refusSous', { a: nombre(g.totaux['403']), b: nombre(g.totaux['429']) })}/>
            <Chiffre cle="pauses" lib={tr('adm3.pauses7')} valeur={nombre(g.totaux.pause + g.totaux.prudence)}/>
            <Chiffre cle="verification" lib={tr('adm3.enVerification')} valeur={nombre(g.enVerification)} sous={tr('adm3.comptesTouches', { n: g.comptesTouches })}/>
          </div>
          <div style={{ ...S.carte, marginTop: 10 }} data-adm3-garde={g.jours.length}>
            <div style={{ overflowX: 'auto' }}><table style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
              <thead><tr><th style={{ ...S.th, textAlign: 'left', paddingLeft: 0 }}>{tr('tp.jour')}</th>{SORTES.map((k) => <th key={k} style={S.th}>{tr('adm3.sorte.' + k)}</th>)}</tr></thead>
              <tbody>{g.jours.slice().reverse().map((j) => (
                <tr key={j.jour} data-adm3-garde-jour={j.jour} style={{ borderTop: '.5px solid var(--vrm-line)' }}>
                  <td style={{ ...S.td, textAlign: 'left', paddingLeft: 0, color: 'var(--vrm-muted)' }}>{jourCourt(j.jour)}</td>
                  {SORTES.map((k) => <td key={k} style={{ ...S.td, color: j[k] ? 'var(--vrm-ink)' : 'var(--vrm-muted)', fontWeight: j[k] ? 600 : 400 }}>{nombre(j[k])}</td>)}
                </tr>))}</tbody>
            </table></div>
          </div>
        </>
      )}

      <h3 style={S.titre}>{tr('adm3.sondes')}</h3>
      <div style={S.large}>
        <div style={S.carte} data-adm3-sondes={so ? so.composants.length : ''}>
          <p style={S.tete}>{tr('adm3.composants')}</p>
          {!so ? <p style={S.muet}>— {pasSu(R, 'sondes')}</p> : !so.composants.length ? <p style={S.muet}>{tr('tp.raison.sondes-absentes')}</p> : (
            <ul style={{ padding: 0, margin: '6px 0 0' }}>{so.composants.map((c) => (
              <li key={c.composant} data-adm3-composant={c.composant} data-etat={c.etat} style={{ listStyle: 'none', display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 15, padding: '6px 0', borderTop: '.5px solid var(--vrm-line)', color: 'var(--vrm-ink)' }}>
                <span>{composant(c.composant)}</span>
                <span style={{ fontWeight: c.etat === 'ok' ? 400 : 700, color: c.etat === 'ok' ? 'var(--vrm-muted)' : 'var(--vrm-ink)' }}>{c.etat === 'ok' ? null : <span aria-hidden="true" style={{ color: 'var(--vrm-accent)' }}>● </span>}{tr('adm3.etat.' + c.etat)}</span>
              </li>))}</ul>
          )}
        </div>
        <div style={S.carte} data-adm3-incidents={so ? so.incidents.length : ''}>
          <p style={S.tete}>{tr('adm3.incidents30')}</p>
          {!so ? <p style={S.muet}>— {pasSu(R, 'sondes')}</p> : !so.incidents.length ? <p style={S.muet}>{tr('adm3.aucunIncident')}</p> : (
            <ul style={{ padding: 0, margin: '6px 0 0', maxHeight: 260, overflowY: 'auto' }}>{so.incidents.map((x, k) => (
              <li key={x.composant + '|' + x.debut} data-adm3-incident={x.composant} style={{ listStyle: 'none', fontSize: 13, padding: '5px 0', borderTop: k ? '.5px solid var(--vrm-line)' : 0, color: 'var(--vrm-ink)' }}>
                <strong style={{ fontWeight: 600 }}>{composant(x.composant)}</strong> · {dateHeure(x.debut)} · {x.fin ? tr('adm3.duree', { min: x.dureeMin == null ? '?' : nombre(x.dureeMin) }) : tr('adm3.enCours')}
              </li>))}</ul>
          )}
        </div>
      </div>

      <h3 style={S.titre}>{tr('adm3.vieComptes')}</h3>
      <div style={S.grille}>
        <Chiffre cle="desinscrits" lib={tr('adm3.desinscrits')} valeur={de ? nombre(de.total) : null} sous={de ? tr('adm3.sur30', { n: nombre(de.j30) }) : pasSu(R, 'desinscrits')}/>
        <Chiffre cle="signalements" lib={tr('adm3.signalements')} valeur={su && su.signalements ? nombre(su.signalements.total) : null} sous={su && su.signalements ? tr('adm3.nonTraites', { n: nombre(su.signalements.nonTraites) }) : pasSu(R, 'signalements')}/>
        <Chiffre cle="aide" lib={tr('adm3.demandesAide')} valeur={su && su.aide ? nombre(su.aide.total) : null} sous={su && su.aide ? tr('adm3.sur30', { n: nombre(su.aide.recents) }) : pasSu(R, 'aide')}/>
      </div>

      <h3 style={S.titre}>{tr('adm3.communaute')}</h3>
      <div style={S.grille}>
        {['profils', 'conversations', 'messages', 'groupes', 'signalements'].map((k) => (
          <Chiffre key={k} cle={'commu-' + k} lib={tr('adm3.commu.' + k)} valeur={compte(co[k])} sous={sousRecents(co[k], R, 'communaute.' + k)}/>
        ))}
      </div>

      <h3 style={S.titre}>{tr('adm3.quotas')}</h3>
      <div style={S.grille}>
        <Chiffre cle="fonctions" lib={tr('adm3.fonctions')} valeur={q.fonctions == null ? null : `${nombre(q.fonctions)} / ${nombre(q.plafondFonctions)}`} sous={tr('adm3.fonctionsSous')}/>
        <Chiffre cle="egress" lib={tr('adm3.egress')} valeur={q.egress == null ? null : nombre(q.egress)} sous={q.egress == null ? pasSu(R, 'egress') : null}/>
        <Chiffre cle="erreurs-serveur" lib={tr('adm3.erreursServeur')} valeur={q.erreursServeur == null ? null : nombre(q.erreursServeur)} sous={q.erreursServeur == null ? pasSu(R, 'erreursServeur') : null}/>
      </div>
    </div>
  );
}
export default AdminActivite;
