// ════════════════════════════════════════════════════════════════════════════
//  L'ADMINISTRATION — LES COMPTES ET LA SANTÉ (5 déc. 2026, lot 1)
// ════════════════════════════════════════════════════════════════════════════
// Dans le tableau du propriétaire (src/composants/TableauProprietaire.jsx), visible de LUI
// seul : la route `/api/compte?mode=pilotage&quoi=admin` (api/_lib/admin-comptes.js) vérifie
// le propriétaire CÔTÉ SERVEUR (403 sinon) — l'écran ne décide rien. Rien n'est gardé dans le
// navigateur (ni stockage, ni cache : `no-store`) : la liste vit le temps de l'écran.
// Trois états partout (§5) : lecture · « — » avec la raison · la valeur.
// Les comptes en CARTES (lisibles à 390 px, en grille à l'ordinateur) ; les e-mails par jour
// dans un tableau qui défile DANS sa carte (jamais la page).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { nomEcran } from '../../api/_lib/veille-plantages.js';

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 17, fontWeight: 600, margin: '24px 0 8px', color: 'var(--vrm-ink)' },
  carte: { background: 'var(--vrm-surface)', borderRadius: 14, boxShadow: '0 0 0 .5px var(--vrm-line)', padding: '12px 14px', minWidth: 0 },
  grille: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 10 },
  email: { fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)', margin: '0 0 4px', overflowWrap: 'anywhere' },
  ligne: { fontSize: 13, color: 'var(--vrm-muted)', margin: '2px 0', lineHeight: 1.4, overflowWrap: 'anywhere' },
  th: { textAlign: 'right', fontWeight: 600, color: 'var(--vrm-muted)', padding: '4px 6px', whiteSpace: 'nowrap' },
  td: { textAlign: 'right', padding: '5px 6px', color: 'var(--vrm-ink)', whiteSpace: 'nowrap' },
};
const RAISONS = ['comptes-illisibles', 'base', 'migration-041'];
const pasSu = (raisons, cle) => { const r = (raisons || {})[cle]; return tr('tp.pasSu', { raison: tr(RAISONS.includes(r) ? 'tp.raison.' + r : 'tp.raison.pasLu') }); };
const nombre = (n) => new Intl.NumberFormat(localeCourante()).format(n);
const taille = (o) => (o == null ? '—' : o >= 1048576 ? `${new Intl.NumberFormat(localeCourante(), { maximumFractionDigits: 1 }).format(o / 1048576)} Mo` : `${Math.max(1, Math.round(o / 1024))} Ko`);
const date = (iso) => { try { return new Date(iso).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_) { return '—'; } };
const dateHeure = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return '—'; } };
const jourCourt = (j) => { try { return new Date(j + 'T12:00:00Z').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }).replace('.', ''); } catch (_) { return j; } };
const n = (v) => (v == null ? '—' : nombre(v));

const ETATS_ABO = ['active', 'trialing', 'past_due', 'canceled', 'incomplete', 'unpaid'];
function ligneAbo(a) {
  if (a == null) return tr('adm.abo.pasSu');
  if (a === false) return tr('adm.abo.aucun');
  const etat = tr(ETATS_ABO.includes(a.statut) ? 'adm.abo.etat.' + a.statut : 'adm.abo.etat.autre');
  return [tr('adm.abo.ligne', { plan: a.plan || '—', etat }), a.finProgrammee && a.fin ? tr('adm.abo.fin', { d: date(a.fin) }) : '', a.test ? tr('adm.abo.test') : ''].filter(Boolean).join(' · ');
}
function CarteCompte({ c }) {
  const sites = tr('adm.compte.sites', { v: n(c.vinted), l: n(c.lbc), e: n(c.ebay), c: n(c.vc) });
  const ext = c.extension == null ? tr('adm.compte.extensionPasSu') : c.extension === false ? tr('adm.compte.extensionJamais') : tr('adm.compte.extension', { ver: c.extension.version || '—', quand: dateHeure(c.extension.vu) });
  return (
    <li style={{ ...S.carte, listStyle: 'none' }} data-admin-compte={c.id} data-admin-confirme={c.confirme ? '1' : '0'}>
      <p style={S.email}>{c.email || '—'}{c.proprietaire ? <span style={{ fontWeight: 400, color: 'var(--vrm-muted)' }}> · {tr('adm.compte.toi')}</span> : null}</p>
      <p style={S.ligne}>{c.cree ? tr('adm.compte.inscrit', { d: date(c.cree) }) : '—'} · {c.connecte ? tr('adm.compte.connexion', { d: dateHeure(c.connecte) }) : tr('adm.compte.jamaisConnecte')}</p>
      <p style={S.ligne}>{c.confirme ? tr('adm.compte.confirme') : <strong style={{ color: 'var(--vrm-ink)' }}>{tr('adm.compte.nonConfirme')}</strong>}{c.derniereVisite ? ' · ' + tr('adm.compte.visite', { d: jourCourt(c.derniereVisite) }) : ''}</p>
      <p style={{ ...S.ligne, color: c.abonnement && c.abonnement.statut === 'active' ? 'var(--vrm-ink)' : 'var(--vrm-muted)' }} data-admin-abo={c.abonnement ? c.abonnement.statut || '' : c.abonnement === false ? 'aucun' : ''}>{ligneAbo(c.abonnement)}</p>
      <p style={S.ligne} data-admin-sites="">{sites}</p>
      {c.pseudos && c.pseudos.length ? <p style={S.ligne} data-admin-pseudos={c.pseudos.length}>{tr('adm.compte.pseudos', { p: c.pseudos.join(', ') })}</p> : null}
      <p style={S.ligne} data-admin-extension={c.extension && c.extension.version ? c.extension.version : ''}>{ext}</p>
      <p style={S.ligne}>{[c.filleuls ? tr('adm.compte.filleuls', { n: nombre(c.filleuls) }) : '', c.parraine ? tr('adm.compte.parraine') : '', c.taille ? tr('adm.compte.taille', { t: taille(c.taille.octets) }) : ''].filter(Boolean).join(' · ') || ' '}</p>
    </li>
  );
}

// (lot 2) L'USAGE — anonyme, additionné par jour (api/_lib/visites-accueil.js, mesures de terrain).
// Les noms des sites d'origine sont des noms propres (aucune traduction) ; « direct » et « autre » se traduisent.
const NOMS_PROV = { google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', ecosia: 'Ecosia', qwant: 'Qwant', yahoo: 'Yahoo', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', x: 'X', reddit: 'Reddit', pinterest: 'Pinterest', linkedin: 'LinkedIn', discord: 'Discord', whatsapp: 'WhatsApp', vinted: 'Vinted', leboncoin: 'Leboncoin' };
const nomProv = (d) => (d === 'direct' || d === 'autre' ? tr('adm.usage.prov.' + d) : NOMS_PROV[d] || d);
const duree = (ms) => (ms == null ? '—' : ms >= 1000 ? `${new Intl.NumberFormat(localeCourante(), { maximumFractionDigits: 1 }).format(ms / 1000)} s` : `${nombre(ms)} ms`);
const pourcent = (x) => new Intl.NumberFormat(localeCourante(), { style: 'percent', maximumFractionDigits: 1 }).format(x);
function Usage({ u, R }) {
  const a = u.accueil, g = u.boutons, e = u.ecrans;
  const tete = { ...S.muet, color: 'var(--vrm-ink)', fontWeight: 600 };
  const liste = (items, cle, rendu) => (!items.length ? <p style={S.muet}>{tr('adm.usage.aucun')}</p> : (
    <ul style={{ padding: 0, margin: '6px 0 0' }}>{items.slice(0, 12).map((x) => <li key={x[cle]} style={{ ...S.ligne, listStyle: 'none', display: 'flex', justifyContent: 'space-between', gap: 10, color: 'var(--vrm-ink)' }} {...rendu.attr(x)}><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{rendu.nom(x)}</span><span style={{ color: 'var(--vrm-muted)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{rendu.val(x)}</span></li>)}</ul>
  ));
  return (
    <div data-admin-usage="">
      <h3 style={S.titre}>{tr('adm.usage.titre')}</h3>
      <p style={{ ...S.muet, marginBottom: 8 }}>{tr('adm.usage.sous')}</p>
      <div style={S.grille}>
        <div style={S.carte} data-admin-accueil={a ? a.totaux.vues : ''}>
          <p style={tete}>{tr('adm.usage.accueil', { n: a ? a.jours.length : 14 })}</p>
          {!a ? <p style={S.muet}>— {pasSu(R, 'accueil')}</p> : (
            <>
              <p style={{ ...S.ligne, color: 'var(--vrm-ink)', fontSize: 15 }} data-admin-conversion={a.totaux.vues ? a.totaux.inscriptions / a.totaux.vues : ''}>{a.totaux.vues ? tr('adm.usage.conversion', { i: nombre(a.totaux.inscriptions), v: nombre(a.totaux.vues), p: pourcent(a.totaux.inscriptions / a.totaux.vues) }) : tr('adm.usage.conversionVide')}</p>
              <div style={{ overflowX: 'auto', marginTop: 6 }}>
                <table style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
                  <thead><tr><th style={{ ...S.th, textAlign: 'left', paddingLeft: 0 }}>{tr('tp.jour')}</th>{['vues', 'essayer', 'connexion', 'inscriptions'].map((k) => <th key={k} style={S.th}>{tr('adm.usage.col.' + k)}</th>)}</tr></thead>
                  <tbody>{a.jours.slice().reverse().map((j) => (
                    <tr key={j.jour} data-admin-visites={j.jour} style={{ borderTop: '.5px solid var(--vrm-line)' }}>
                      <td style={{ ...S.td, textAlign: 'left', paddingLeft: 0, color: 'var(--vrm-muted)' }}>{jourCourt(j.jour)}</td>
                      {['vues', 'essayer', 'connexion', 'inscriptions'].map((k) => <td key={k} style={{ ...S.td, color: j[k] ? 'var(--vrm-ink)' : 'var(--vrm-muted)' }}>{nombre(j[k])}</td>)}
                    </tr>))}</tbody>
                </table>
              </div>
            </>
          )}
        </div>
        <div style={S.carte} data-admin-provenances={a ? a.provenances.length : ''}>
          <p style={tete}>{tr('adm.usage.provenances')}</p>
          {!a ? <p style={S.muet}>— {pasSu(R, 'accueil')}</p> : liste(a.provenances, 'd', { attr: (x) => ({ 'data-admin-prov': x.d }), nom: (x) => nomProv(x.d), val: (x) => nombre(x.n) })}
        </div>
        <div style={S.carte} data-admin-gestes={g ? g.length : ''}>
          <p style={tete}>{tr('adm.usage.gestes')}</p>
          {!g ? <p style={S.muet}>— {pasSu(R, 'usage')}</p> : liste(g, 'geste', { attr: (x) => ({ 'data-admin-geste': x.geste, 'data-n': x.n }), nom: (x) => tr('adm.geste.' + x.geste), val: (x) => nombre(x.n) })}
        </div>
        <div style={S.carte} data-admin-ecrans={e ? e.length : ''}>
          <p style={tete}>{tr('adm.usage.ecrans')}</p>
          {!e ? <p style={S.muet}>— {pasSu(R, 'usage')}</p> : liste(e, 'ecran', { attr: (x) => ({ 'data-admin-ecran': x.ecran }), nom: (x) => nomEcran(x.ecran), val: (x) => tr('adm.usage.ecranLigne', { n: nombre(x.ouvertures), m: duree(x.medianeMs) }) })}
        </div>
      </div>
    </div>
  );
}

export function AdminComptes({ entetes, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  useLangue();
  const [d, setD] = React.useState(undefined);
  const [raison, setRaison] = React.useState('');
  const lire = React.useCallback(async () => {
    setD(undefined);
    try {
      const r = await fetcher('/api/compte?mode=pilotage&quoi=admin', { headers: entetes ? entetes() : {}, cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true) { setD(j); return; }
      setRaison(tr(r.status === 403 ? 'tp.panne.proprio' : 'tp.panne.serveur'));
    } catch (_) { setRaison(tr('tp.panne.reseau')); }
    setD(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  if (d === undefined) return <div data-admin="lecture"><h3 style={S.titre}>{tr('adm.comptes.titre')}</h3><p style={S.muet}>{tr('tp.lecture')}</p></div>;
  if (d === null) return <div data-admin="pas-su"><h3 style={S.titre}>{tr('adm.comptes.titre')}</h3><p style={S.muet}>— {raison} <button type="button" className="vrm-lien-action" onClick={lire}>{tr('tp.reessayer')}</button></p></div>;
  const R = d.raisons || {}, s = d.sante || {};
  const L = Array.isArray(d.comptes) ? d.comptes : null;
  const total = (k) => (s.emails ? s.emails.reduce((x, j) => x + (j[k] || 0), 0) : null);
  return (
    <div data-admin="lu">
      <h3 style={S.titre}>{tr('adm.comptes.titre')}</h3>
      {!L ? <p style={S.muet} data-admin-comptes="pas-su">— {pasSu(R, 'comptes')}</p> : (
        <>
          <p style={{ ...S.muet, marginBottom: 8 }} data-admin-comptes={L.length}>{tr('adm.comptes.tete', { n: nombre(L.length), c: nombre(L.filter((c) => c.confirme).length) })}</p>
          <ul style={{ ...S.grille, padding: 0, margin: 0 }}>{L.map((c) => <CarteCompte key={c.id} c={c}/>)}</ul>
        </>
      )}

      <h3 style={S.titre}>{tr('adm.sante.titre')}</h3>
      <div style={S.grille}>
        <div style={S.carte} data-admin-emails={s.emails ? total('recus') : ''}>
          <p style={{ ...S.muet, color: 'var(--vrm-ink)', fontWeight: 600 }}>{tr('adm.sante.emails', { n: s.jours ? s.jours.length : 14 })}</p>
          {!s.emails ? <p style={S.muet}>— {pasSu(R, 'emails')}</p> : (
            <div style={{ overflowX: 'auto', marginTop: 6 }}>
              <table style={{ borderCollapse: 'collapse', fontSize: 13, fontVariantNumeric: 'tabular-nums', width: '100%' }}>
                <thead><tr><th style={{ ...S.th, textAlign: 'left', paddingLeft: 0 }}>{tr('tp.jour')}</th>{['recus', 'ranges', 'aVerifier', 'erreurs', 'misDeCote'].map((k) => <th key={k} style={S.th}>{tr('adm.sante.col.' + k)}</th>)}</tr></thead>
                <tbody>{[...s.emails].reverse().map((j) => (
                  <tr key={j.jour} data-admin-jour={j.jour} style={{ borderTop: '.5px solid var(--vrm-line)' }}>
                    <td style={{ ...S.td, textAlign: 'left', paddingLeft: 0 }}>{jourCourt(j.jour)}</td>
                    {['recus', 'ranges', 'aVerifier', 'erreurs', 'misDeCote'].map((k) => <td key={k} style={{ ...S.td, fontWeight: (k === 'erreurs' || k === 'misDeCote') && j[k] ? 700 : 400 }}>{nombre(j[k])}</td>)}
                  </tr>))}</tbody>
              </table>
            </div>
          )}
        </div>
        <div style={S.carte} data-admin-crons={s.crons ? s.crons.length : ''}>
          <p style={{ ...S.muet, color: 'var(--vrm-ink)', fontWeight: 600 }}>{tr('adm.sante.crons')}</p>
          {!s.crons ? <p style={S.muet}>— {pasSu(R, 'crons')}</p> : !s.crons.length ? <p style={S.muet}>{tr('adm.sante.cronsAucun')}</p> : (
            <ul style={{ padding: 0, margin: '6px 0 0' }}>{s.crons.map((c) => (
              <li key={c.moment} style={{ ...S.ligne, listStyle: 'none', color: 'var(--vrm-ink)' }} data-admin-cron={c.moment}>
                <strong>{c.moment}</strong> · {c.jour ? jourCourt(c.jour) : '—'} · {c.enCours ? tr('adm.cron.enCours') : c.complet ? tr('adm.cron.complet') : c.jour ? tr('adm.cron.partiel', { n: c.total == null ? '—' : nombre(c.total) }) : '—'}
              </li>))}</ul>
          )}
        </div>
        <div style={S.carte} data-admin-parrainage={s.parrainage ? s.parrainage.filleuls : ''}>
          <p style={{ ...S.muet, color: 'var(--vrm-ink)', fontWeight: 600 }}>{tr('adm.sante.parrainage')}</p>
          <p style={{ ...S.ligne, color: 'var(--vrm-ink)', fontSize: 15 }}>{s.parrainage ? tr('adm.sante.parrainageLigne', { f: nombre(s.parrainage.filleuls), p: nombre(s.parrainage.payes), r: nombre(s.parrainage.parrains) }) : '— ' + pasSu(R, 'parrainage')}</p>
        </div>
        <div style={S.carte} data-admin-base={s.base && s.base.octets != null ? s.base.octets : ''}>
          <p style={{ ...S.muet, color: 'var(--vrm-ink)', fontWeight: 600 }}>{tr('adm.sante.base')}</p>
          <p style={{ ...S.ligne, color: 'var(--vrm-ink)', fontSize: 15 }}>{s.base ? tr('adm.sante.baseLigne', { l: n(s.base.lignes), t: taille(s.base.octets) }) : '— ' + pasSu(R, 'base')}</p>
        </div>
      </div>
      {d.usage ? <Usage u={d.usage} R={R}/> : null}
    </div>
  );
}
export default AdminComptes;
