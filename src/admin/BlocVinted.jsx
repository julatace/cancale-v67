// ════════════════════════════════════════════════════════════════════════════
//  « VINTED A CHANGÉ ? » — LE BLOC « VINTED » EN TÊTE DE L'ADMINISTRATION (22 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Lit `/api/compte?mode=pilotage&quoi=vinted` (api/_lib/admin-vinted.js, propriétaire seul, 403 sinon) : les écarts de forme
// que les extensions ont vus sur les adresses de Vinted. « Tout est normal », ou un changement par carte : le titre en clair
// (« Vinted a changé la liste des messages »), le détail technique sous « Pourquoi ? ». Un changement = UNE carte (le serveur
// les regroupe) ; rien ne part par e-mail ni par notification : Julien les voit ici et nulle part ailleurs.
// Trois états (§5) : lecture · « — » avec la raison · lu.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 17, fontWeight: 600, margin: '20px 0 8px', color: 'var(--vrm-ink)' },
  carte: { background: 'var(--vrm-surface)', borderRadius: 14, boxShadow: '0 0 0 .5px var(--vrm-line)', padding: '12px 14px', minWidth: 0 },
};
const POINTS = ['boite', 'conversation', 'transaction', 'commandes', 'commandes_escrow', 'annonces', 'annonce', 'profil', 'favoris', 'avis'];
const GENRES = ['prix', 'nombre', 'texte', 'liste', 'objet', 'booleen', 'id', 'null', 'string', 'number', 'boolean'];
const quand = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return '—'; } };
const genre = (g) => (GENRES.includes(g) ? tr('vig.genre.' + g) : g);
// Le code machine du changement (`statut:404`, `cle-disparue:items[].price`…) ⇒ une phrase. Un code inconnu reste tel quel.
export function texteChangement(ch) {
  const s = String(ch || '');
  let m = /^statut:(400|404|410)$/.exec(s); if (m) return tr('vig.ch.statut.' + m[1]);
  if (s === 'pas-json') return tr('vig.ch.pas-json');
  m = /^cle-disparue:(.+)$/.exec(s); if (m) return tr('vig.ch.disparue', { champ: m[1] });
  m = /^type-change:(.+):([a-z]+)>([a-z]+)$/.exec(s); if (m) return tr('vig.ch.type', { champ: m[1], avant: genre(m[2]), apres: genre(m[3]) });
  return s;
}
const titrePoint = (p) => (POINTS.includes(p) ? tr('vig.p.' + p) : tr('vig.titre'));

function Changement({ x }) {
  const etat = x.etat === 'revenu' ? tr('vig.etat.revenu', { quand: quand(x.revenuLe) }) : tr('vig.etat.' + (x.etat === 'plus-vu' ? 'plus-vu' : 'en-cours'));
  const cles = (l) => (Array.isArray(l) && l.length ? l.join(', ') : tr('vig.d.rien'));
  return (
    <li style={{ ...S.carte, listStyle: 'none' }} data-vig-ligne={`${x.p}|${x.ch}`} data-vig-etat={x.etat} data-vig-comptes={x.comptes}>
      <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)', overflowWrap: 'anywhere' }}>
        {x.etat === 'en-cours' ? <span aria-hidden="true" style={{ color: 'var(--vrm-warn)' }}>● </span> : null}{titrePoint(x.p)}
      </p>
      <p style={{ ...S.muet, marginTop: 2 }}>{tr('vig.sous', { n: x.comptes, quand: quand(x.premier) })} · <span data-vig-etat-texte="">{etat}</span></p>
      <details style={{ marginTop: 4 }}>
        <summary style={{ ...S.muet, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', color: 'var(--vrm-accent)' }}>{tr('vig.pourquoi')}</summary>
        <ul style={{ margin: '0 0 4px', padding: '0 0 0 18px', ...S.muet, overflowWrap: 'anywhere' }} data-vig-detail="">
          <li>{tr('vig.d.quoi', { quoi: texteChangement(x.ch) })}</li>
          <li>{tr('vig.d.adresse', { c: x.c })}</li>
          <li>{tr('vig.d.vus', { n: x.vus, quand: quand(x.dernier) })}</li>
          {x.etat === 'en-cours' ? <li>{tr('vig.d.encore', { n: x.encore })}</li> : null}
          <li>{tr('vig.d.versions', { v: x.versions && x.versions.length ? x.versions.join(', ') : '—' })}</li>
          {x.cles ? <li>{tr('vig.d.cles', { cles: cles(x.cles.tete) })}</li> : null}
          {x.cles && x.cles.dedans && x.cles.dedans.length ? <li>{tr('vig.d.clesDedans', { cles: cles(x.cles.dedans) })}</li> : null}
          <li>{tr('vig.d.regle')}</li>
        </ul>
      </details>
    </li>
  );
}

export function BlocVinted({ entetes, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  useLangue();
  const [d, setD] = React.useState(undefined);
  const lire = React.useCallback(async (frais = false) => {
    setD(undefined);
    try {
      const r = await fetcher('/api/compte?mode=pilotage&quoi=vinted' + (frais ? '&frais=1' : ''), { headers: entetes ? entetes() : {}, cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true) { setD(j.vinted || null); return; }
    } catch (_) {}
    setD(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  const relire = <button type="button" onClick={() => lire(true)} data-vig-relire="" style={{ minHeight: 44, padding: '0 4px', background: 'none', border: 0, color: 'var(--vrm-accent)', fontSize: 13, cursor: 'pointer' }}>{tr('vig.relire')}</button>;
  const tete = <h3 style={{ ...S.titre, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><span>{tr('vig.titre')}</span>{d === undefined ? null : relire}</h3>;
  if (d === undefined) return <section data-vig="lecture">{tete}<p style={S.muet}>{tr('tp.lecture')}</p></section>;
  if (d === null) return <section data-vig="pas-su">{tete}<p style={S.muet}>— {tr('vig.pasSu')}</p></section>;
  const ouverts = d.lignes.filter((x) => x.etat === 'en-cours');
  const finis = d.lignes.filter((x) => x.etat !== 'en-cours');
  return (
    <section data-vig={ouverts.length ? 'ouverts' : 'normal'} data-vig-ouverts={ouverts.length}>
      {tete}
      {ouverts.length ? (
        <>
          <p style={{ ...S.muet, color: 'var(--vrm-ink)', fontWeight: 600, marginBottom: 8 }}>{tr('vig.ouverts', { n: ouverts.length })}</p>
          <ul style={{ display: 'grid', gap: 8, padding: 0, margin: 0 }}>{ouverts.map((x) => <Changement key={`${x.p}|${x.ch}`} x={x}/>)}</ul>
        </>
      ) : (
        <div style={S.carte} data-vig-normal="">
          <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)' }}>{tr('vig.normal')}</p>
          <p style={{ ...S.muet, marginTop: 2 }}>{tr('vig.normalSous', { n: d.fiches })}</p>
        </div>
      )}
      {finis.length ? (
        <details style={{ marginTop: 8 }} data-vig-finis={finis.length}>
          <summary style={{ ...S.muet, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>{tr('vig.anciens', { n: finis.length })}</summary>
          <ul style={{ display: 'grid', gap: 8, padding: 0, margin: 0 }}>{finis.map((x) => <Changement key={`${x.p}|${x.ch}`} x={x}/>)}</ul>
        </details>
      ) : null}
    </section>
  );
}
export default BlocVinted;
