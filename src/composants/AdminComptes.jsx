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
import { lazySur } from '../chargementSur.js';   // jamais un React.lazy nu (audit-ouverture)
import { nomEcran } from '../../api/_lib/veille-plantages.js';
import '../admin/cadres.css';
import { resumeComptes, filtrerComptes, derniereActivite, nbComptesRelies } from '../admin/resumeComptes.js';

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

// ── (22 déc., Julien) « DÛ AUX PARRAINS » : ce que VRM doit par virement, en un coup d'œil ──
// La même route que « Parrains à verser » (`mode=partenaires&vue=parrains`, Julien seul, 403 sinon).
// À verser = les parrains au-dessus du seuil (50 €) ; dû au total = même sous le seuil. Pas su ⇒ « — »
// avec la raison, jamais 0,00 €. La liste (référence, « Payé ») s'ouvre ICI, en plus de Réglages.
const ParrainsAVerser = lazySur(() => import('../parrainage/EcranParrainage.jsx').then((m) => ({ default: m.ParrainsAVerser })));
const euros = (c) => (Number.isFinite(c) ? new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR' }).format(c / 100) : '—');
export function resumeDuParrains(j) {   // j : la réponse de la route · null pas su
  if (!j || j.ok !== true) return null;
  if (!j.installe) return { installe: false };
  const ps = Array.isArray(j.parrains) ? j.parrains : null;
  if (!ps || !Number.isFinite(j.totalCentimes)) return null;
  const du = Number.isFinite(j.duCentimes) ? j.duCentimes : ps.reduce((x, p) => x + (Number(p.centimes) || 0), 0);
  return { installe: true, aVerserCentimes: j.totalCentimes, duCentimes: du, nParrains: ps.length, nPrets: ps.filter((p) => p.pret).length, seuilCentimes: j.seuilCentimes };
}
function DuAuxParrains({ entetes, fetcher }) {
  const [r, setR] = React.useState(undefined);
  const [raison, setRaison] = React.useState('');
  const [ouvert, setOuvert] = React.useState(false);
  const lire = React.useCallback(async () => {
    try {
      const x = await fetcher('/api/compte?mode=partenaires&vue=parrains', { headers: entetes ? entetes() : {}, cache: 'no-store' });
      const j = await x.json().catch(() => null);
      const v = x.ok ? resumeDuParrains(j) : null;
      if (v) { setR(v); return; }
      setRaison(tr(x.status === 403 ? 'tp.panne.proprio' : 'tp.panne.serveur'));
    } catch (_) { setRaison(tr('tp.panne.reseau')); }
    setR(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  const lu = r && r.installe;
  return (
    <div style={{ ...S.carte, gridColumn: ouvert ? '1 / -1' : undefined }} data-admin-du-parrains={r === undefined ? 'lecture' : r === null ? 'pas-su' : !r.installe ? 'non-installe' : r.aVerserCentimes}>
      <p style={{ ...S.muet, color: 'var(--vrm-ink)', fontWeight: 600 }}>{tr('adm.parrains.titre')}</p>
      {r === undefined ? <p style={S.muet}>{tr('tp.lecture')}</p>
        : r === null ? <p style={S.muet}>— {raison}</p>
        : !r.installe ? <p style={S.muet}>— {tr('parrain.admin.nonInstalle')}</p>
        : <>
          <p style={{ margin: '2px 0', fontSize: 22, fontWeight: 700, color: 'var(--vrm-ink)', fontVariantNumeric: 'tabular-nums' }} data-admin-du-a-verser={r.aVerserCentimes}>{euros(r.aVerserCentimes)}</p>
          <p style={S.ligne}>{tr('adm.parrains.aVerser', { seuil: euros(r.seuilCentimes), n: nombre(r.nPrets) })}</p>
          <p style={S.ligne} data-admin-du-total={r.duCentimes}>{tr('adm.parrains.du', { m: euros(r.duCentimes), n: nombre(r.nParrains) })}</p>
        </>}
      {lu && r.nParrains > 0 ? <button type="button" className="sb-touche" data-admin-du-voir="" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)} style={{ marginTop: 8, minHeight: 44 }}>{tr(ouvert ? 'adm.parrains.masquer' : 'adm.parrains.voir')}</button> : null}
      {ouvert ? <div style={{ marginTop: 10, minWidth: 0 }} data-admin-du-liste=""><React.Suspense fallback={<p style={S.muet}>{tr('tp.lecture')}</p>}><ParrainsAVerser fetcher={fetcher} onChange={lire}/></React.Suspense></div> : null}
    </div>
  );
}

const ETATS_ABO = ['active', 'trialing', 'past_due', 'canceled', 'incomplete', 'unpaid'];
function ligneAbo(a) {
  if (a == null) return tr('adm.abo.pasSu');
  if (a === false) return tr('adm.abo.aucun');
  const etat = tr(ETATS_ABO.includes(a.statut) ? 'adm.abo.etat.' + a.statut : 'adm.abo.etat.autre');
  return [tr('adm.abo.ligne', { plan: ['extension', 'pro', 'illimite'].includes(a.plan) ? tr('offres.nomCourt.' + a.plan) : a.plan || '—', etat }), a.finProgrammee && a.fin ? tr('adm.abo.fin', { d: date(a.fin) }) : '', a.test ? tr('adm.abo.test') : ''].filter(Boolean).join(' · ');
}
function CarteCompte({ c }) {
  const sites = tr('adm.compte.sites', { v: n(c.vinted), l: n(c.lbc), e: n(c.ebay), c: n(c.vc) });
  const ext = c.extension == null ? tr('adm.compte.extensionPasSu') : c.extension === false ? tr('adm.compte.extensionJamais') : tr('adm.compte.extension', { ver: c.extension.version || '—', quand: dateHeure(c.extension.vu) });
  return (
    <li data-admin-compte={c.id} data-admin-confirme={c.confirme ? '1' : '0'}>
     <details>
      <summary>
        <b>{c.email || '—'}{c.proprietaire ? ' · ' + tr('adm.compte.toi') : ''}</b>
        <span>{c.confirme ? ligneAbo(c.abonnement) : tr('adm.compte.nonConfirme')}</span>
        <span>{derniereActivite(c) ? dateHeure(new Date(derniereActivite(c)).toISOString()) : '—'}</span>
        <span>{c.extension && c.extension.version ? c.extension.version : '—'}</span>
      </summary>
      <div>
      <p style={S.ligne}>{c.cree ? tr('adm.compte.inscrit', { d: date(c.cree) }) : '—'} · {c.connecte ? tr('adm.compte.connexion', { d: dateHeure(c.connecte) }) : tr('adm.compte.jamaisConnecte')}</p>
      <p style={S.ligne}>{c.confirme ? tr('adm.compte.confirme') : <strong style={{ color: 'var(--vrm-ink)' }}>{tr('adm.compte.nonConfirme')}</strong>}{c.derniereVisite ? ' · ' + tr('adm.compte.visite', { d: jourCourt(c.derniereVisite) }) : ''}</p>
      <p style={{ ...S.ligne, color: c.abonnement && c.abonnement.statut === 'active' ? 'var(--vrm-ink)' : 'var(--vrm-muted)' }} data-admin-abo={c.abonnement ? c.abonnement.statut || '' : c.abonnement === false ? 'aucun' : ''}>{ligneAbo(c.abonnement)}</p>
      <p style={S.ligne} data-admin-sites="">{sites}</p>
      {/* (7 déc., lot 3) la dernière activité (connexion, visite ou extension) et le nombre de comptes reliés */}
      <p style={S.ligne} data-admin-activite={derniereActivite(c) || ''} data-admin-nb-comptes={nbComptesRelies(c) == null ? '' : nbComptesRelies(c)}>{tr('adm3.carte.activite', { quand: derniereActivite(c) ? dateHeure(new Date(derniereActivite(c)).toISOString()) : '—', n: nbComptesRelies(c) == null ? '—' : nombre(nbComptesRelies(c)) })}</p>
      {c.pseudos && c.pseudos.length ? <p style={S.ligne} data-admin-pseudos={c.pseudos.length}>{tr('adm.compte.pseudos', { p: c.pseudos.join(', ') })}</p> : null}
      <p style={S.ligne} data-admin-extension={c.extension && c.extension.version ? c.extension.version : ''}>{ext}</p>
      <p style={S.ligne}>{[c.filleuls ? tr('adm.compte.filleuls', { n: nombre(c.filleuls) }) : '', c.parraine ? tr('adm.compte.parraine') : '', c.taille ? tr('adm.compte.taille', { t: taille(c.taille.octets) }) : ''].filter(Boolean).join(' · ') || ' '}</p>
      </div>
     </details>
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
      <details><summary style={{ ...S.muet, minHeight: 32, cursor: 'pointer' }}>{tr('natif.pourquoi')}</summary><p style={{ ...S.muet, marginBottom: 8 }}>{tr('adm.usage.sous')}</p></details>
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

// (7 déc., lot 3) LE RÉSUMÉ DES UTILISATEURS ET DE L'EXTENSION — tiré de la liste ci-dessous (aucune
// nouvelle lecture ; src/admin/resumeComptes.js). Le propriétaire ne compte dans aucun total.
// (26 déc.) Une case de chiffres : le dessin de src/admin/cadres.jsx (un cadre, des filets).
function Chiffre({ cle, lib, valeur, sous }) {
  return (
    <div className="ad-chiffre" data-admin-chiffre={cle} data-valeur={valeur == null ? '' : String(valeur)} title={sous || undefined}>
      <span className="ad-chiffre-l">{lib}</span>
      <b className="ad-chiffre-v">{valeur == null ? '—' : valeur}</b>
      {sous ? <span className="ad-chiffre-s">{sous}</span> : null}
    </div>
  );
}
function ResumeComptes({ L, attendue }) {
  const r = resumeComptes(L, { attendue });
  if (!r) return null;
  const pct = (x) => (x == null ? null : pourcent(x.taux));
  const e = r.extension;
  const maxV = e.versions && e.versions.length ? Math.max(...e.versions.map((v) => v.n)) : 1;
  return (
    <div data-admin-resume={r.total}>
      <h3 style={S.titre}>{tr('adm3.utilisateurs')}</h3>
      <div className="ad-chiffres ad-seul">
        <Chiffre cle="total" lib={tr('adm3.total')} valeur={nombre(r.total)} sous={tr('adm3.confirmes', { n: r.confirmes })}/>
        <Chiffre cle="nouveaux-jour" lib={tr('adm3.nouveauxJour')} valeur={nombre(r.nouveaux.jour)}/>
        <Chiffre cle="nouveaux-7" lib={tr('adm3.nouveaux7')} valeur={nombre(r.nouveaux.j7)}/>
        <Chiffre cle="nouveaux-30" lib={tr('adm3.nouveaux30')} valeur={nombre(r.nouveaux.j30)}/>
        <Chiffre cle="actifs-jour" lib={tr('adm3.actifsJour')} valeur={nombre(r.actifs.jour)}/>
        <Chiffre cle="actifs-7" lib={tr('adm3.actifs7')} valeur={nombre(r.actifs.j7)}/>
        <Chiffre cle="actifs-30" lib={tr('adm3.actifs30')} valeur={nombre(r.actifs.j30)}/>
        <Chiffre cle="retention-7" lib={tr('adm3.retention7')} valeur={pct(r.retention.j7)} sous={r.retention.j7 ? tr('adm3.retentionSur', { n: r.retention.j7.sur }) : tr('adm3.retentionAucun')}/>
        <Chiffre cle="retention-30" lib={tr('adm3.retention30')} valeur={pct(r.retention.j30)} sous={r.retention.j30 ? tr('adm3.retentionSur', { n: r.retention.j30.sur }) : tr('adm3.retentionAucun')}/>
        <Chiffre cle="sans-extension" lib={tr('adm3.sansExtension')} valeur={r.sansExtension == null ? null : nombre(r.sansExtension)} sous={r.sansExtension == null ? tr('adm3.pasSuListe') : null}/>
        <Chiffre cle="sans-compte" lib={tr('adm3.sansCompte')} valeur={r.sansCompte == null ? null : nombre(r.sansCompte)} sous={r.sansCompte == null ? tr('adm3.pasSuListe') : null}/>
        <Chiffre cle="jamais-connectes" lib={tr('adm3.jamaisConnectes')} valeur={nombre(r.jamaisConnectes)}/>
      </div>
      <details style={{ marginTop: 6 }}><summary style={{ ...S.muet, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>{tr('adm3.pourquoi')}</summary><p style={S.muet}>{tr('adm3.definitions')}</p></details>

      <h3 style={S.titre}>{tr('adm3.extension')}</h3>
      <div className="ad-chiffres ad-seul">
        <Chiffre cle="relies-vinted" lib="Vinted" valeur={r.relies.vinted == null ? null : nombre(r.relies.vinted)} sous={tr('adm3.comptesRelies')}/>
        <Chiffre cle="relies-lbc" lib="Leboncoin" valeur={r.relies.lbc == null ? null : nombre(r.relies.lbc)} sous={tr('adm3.comptesRelies')}/>
        <Chiffre cle="relies-ebay" lib="eBay" valeur={r.relies.ebay == null ? null : nombre(r.relies.ebay)} sous={tr('adm3.comptesRelies')}/>
        <Chiffre cle="relies-vc" lib="Vestiaire" valeur={r.relies.vc == null ? null : nombre(r.relies.vc)} sous={tr('adm3.comptesRelies')}/>
        <Chiffre cle="ext-retard" lib={tr('adm3.enRetard')} valeur={e.enRetard == null ? null : nombre(e.enRetard)} sous={e.attendue ? tr('adm3.servie', { v: e.attendue }) : tr('adm3.servieInconnue')}/>
        <Chiffre cle="ext-24h" lib={tr('adm3.vues24h')} valeur={e.vus24h == null ? null : nombre(e.vus24h)} sous={e.derniereSynchro ? tr('adm3.derniereSynchro', { quand: dateHeure(e.derniereSynchro) }) : null}/>
      </div>
      <div style={{ ...S.carte, marginTop: 10 }} data-admin-versions={e.versions ? e.versions.length : ''}>
        <p style={{ ...S.muet, color: 'var(--vrm-ink)', fontWeight: 600 }}>{tr('adm3.versions')}</p>
        {!e.versions ? <p style={S.muet}>— {tr('adm3.pasSuListe')}</p> : !e.versions.length ? <p style={S.muet}>{tr('adm3.aucuneVersion')}</p> : (
          <ul style={{ padding: 0, margin: '6px 0 0' }}>{e.versions.map((v) => (
            <li key={v.version} data-admin-version={v.version} data-n={v.n} data-retard={v.retard == null ? '' : v.retard ? '1' : '0'} style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'minmax(64px,auto) 1fr 32px', alignItems: 'center', gap: 8, fontSize: 13, margin: '4px 0', fontVariantNumeric: 'tabular-nums' }}>
              <span style={{ color: 'var(--vrm-ink)', fontWeight: v.retard ? 400 : 600 }}>{v.version}{v.retard ? <span style={{ color: 'var(--vrm-muted)' }}> · {tr('adm3.retard')}</span> : null}</span>
              <span aria-hidden="true" style={{ height: 8, borderRadius: 4, background: 'var(--vrm-line)', overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: `${(v.n / maxV) * 100}%`, background: v.retard ? 'var(--vrm-muted)' : 'var(--vrm-accent)', borderRadius: 4 }}/></span>
              <span style={{ textAlign: 'right', color: 'var(--vrm-ink)' }}>{nombre(v.n)}</span>
            </li>))}</ul>
        )}
      </div>
    </div>
  );
}
const PAGE_LISTE = 30;
function ListeComptes({ L }) {
  const [q, setQ] = React.useState('');
  const [tri, setTri] = React.useState('recents');
  const [n, setN] = React.useState(PAGE_LISTE);
  const vus = filtrerComptes(L, { q, tri });
  const champ = { minHeight: 44, borderRadius: 10, border: '.5px solid var(--vrm-line)', background: 'var(--vrm-surface)', color: 'var(--vrm-ink)', fontSize: 16, padding: '0 12px', minWidth: 0 };
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0 0 10px' }}>
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setN(PAGE_LISTE); }} placeholder={tr('adm3.chercher')} aria-label={tr('adm3.chercher')} data-admin-recherche="" autoComplete="off" style={{ ...champ, flex: '1 1 220px' }}/>
        <select value={tri} onChange={(e) => setTri(e.target.value)} aria-label={tr('adm3.trier')} data-admin-tri="" style={{ ...champ, flex: '0 1 auto' }}>
          {['recents', 'activite', 'comptes'].map((k) => <option key={k} value={k}>{tr('adm3.tri.' + k)}</option>)}
        </select>
      </div>
      {q ? <p style={{ ...S.muet, marginBottom: 8 }} data-admin-trouves={vus.length}>{tr('adm3.trouves', { n: nombre(vus.length) })}</p> : null}
      <ul className="ad-comptes">{vus.slice(0, n).map((c) => <CarteCompte key={c.id} c={c}/>)}</ul>
      {vus.length > n ? <button type="button" className="sb-touche" data-admin-plus="" onClick={() => setN(n + PAGE_LISTE)} style={{ marginTop: 10, minHeight: 44 }}>{tr('adm3.plus', { n: nombre(vus.length - n) })}</button> : null}
    </>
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
  // (lot 3) La version d'extension SERVIE (le fichier public que l'extension lit aussi) : sans elle, « en retard » est « — ».
  const [attendue, setAttendue] = React.useState(null);
  React.useEffect(() => { let vivant = true; (async () => { try { const r = await fetcher('/extension-version.json', { cache: 'no-store' }); const j = r && r.ok ? await r.json().catch(() => null) : null; if (vivant && j && /^\d+(\.\d+){1,3}$/.test(String(j.version || ''))) setAttendue(String(j.version)); } catch (_) {} })(); return () => { vivant = false; }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  if (d === undefined) return <div data-admin="lecture"><h3 style={S.titre}>{tr('adm.comptes.titre')}</h3><p style={S.muet}>{tr('tp.lecture')}</p></div>;
  if (d === null) return <div data-admin="pas-su"><h3 style={S.titre}>{tr('adm.comptes.titre')}</h3><p style={S.muet}>— {raison} <button type="button" className="vrm-lien-action" onClick={lire}>{tr('tp.reessayer')}</button></p></div>;
  const R = d.raisons || {}, s = d.sante || {};
  const L = Array.isArray(d.comptes) ? d.comptes : null;
  const total = (k) => (s.emails ? s.emails.reduce((x, j) => x + (j[k] || 0), 0) : null);
  return (
    <div data-admin="lu">
      {!L ? <p style={S.muet} data-admin-comptes="pas-su">— {pasSu(R, 'comptes')}</p> : (
        <>
          <ResumeComptes L={L} attendue={attendue}/>
          <h3 style={S.titre}>{tr('adm3.liste')}</h3>
          <p style={{ ...S.muet, marginBottom: 8 }} data-admin-comptes={L.length}>{tr('adm.comptes.tete', { n: nombre(L.length), c: nombre(L.filter((c) => c.confirme).length) })}</p>
          <ListeComptes L={L}/>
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
        <DuAuxParrains entetes={entetes} fetcher={fetcher}/>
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
