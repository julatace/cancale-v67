// ── src/natif/EspaceDemo.jsx — L'ESPACE DÉMO (5 déc., audit-site-3 ; compte PROPRIÉTAIRE de l'installation seulement) ──
// Demande : « un espace démo réservé au propriétaire, pour rejouer les animations et les pop-ups ». Monté par Réglages
// (zone « Propriétaire », la règle `useEstProprietaire` de l'app — jamais devinée ici) : une ligne par animation ou pop-up,
// un toucher la REJOUE avec les vrais composants (l'île dynamique src/natif/ile.js, la mise en ligne src/natif/voyage.js,
// « Reliés » src/natif/relier-anim.js, les gestes de src/ui/Accompagne.jsx, la confirmation de l'app, la feuille
// « Quoi de neuf »).
// ⚠️ LES RÈGLES :
//   · données FICTIVES, marquées « démo » (titre, N° « D… », `data-demo` sur l'île), en mémoire de la page seulement ;
//   · AUCUNE écriture : ni base, ni localStorage, ni extension (aucun module qui range quelque chose n'est appelé : la
//     feuille « Quoi de neuf » est rejouée ici, pas la vraie, qui range ce qu'elle a montré) ;
//   · jamais deux pop-ups à la fois (règle de Julien) : chaque « Rejouer » ferme d'abord ce qui est ouvert (l'île et sa
//     file, les cartes d'événement, la feuille de démo) et annule les suites encore prévues de la démo d'avant.
// Ce que le banc juge (scripts/bancs/espace-demo.cjs) : `data-demo-rejouer` (la ligne), `data-demo-joue` posé sur la page
// (le dernier rejoué), `data-demo` sur l'île.
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { montrerIle, majIle, viderIle, dureeIle } from './ile.js';
import { partir } from './voyage.js';
import { relierDeux } from './relier-anim.js';
import { entreeIle } from '../ui/Accompagne.jsx';
import { Groupe } from './Groupe.jsx';
import { Rangee } from './Rangee.jsx';
import { Feuille } from './Feuille.jsx';
import { Bouton } from './Bouton.jsx';

// Deux « photos » inventées (un dessin, aucune photo réelle) : la paire de démo et sa jumelle.
const dessin = (fond, trait) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${fond}"/>`
  + `<path d="M10 40c6 0 10-8 16-8 5 0 7 4 14 6l12 3c3 1 3 6-1 6H12c-3 0-4-2-2-7z" fill="${trait}"/>`
  + `<text x="32" y="22" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" fill="${trait}">DÉMO</text></svg>`);
const PHOTO_A = dessin('#D9DCE1', '#3D4B5B');
const PHOTO_B = dessin('#3D4B5B', '#F4F4F5');

const NUMERO = 'D1';
const attrsDemo = (id) => ({ 'data-demo': id });

// La liste des démos : id, clé de titre, clé de sous-titre. L'ordre est celui de la page.
export const DEMOS = [
  { id: 'ile', ic: 'info' },
  { id: 'ile-erreur', ic: 'alert' },
  { id: 'geste-arreter', ic: 'sync' },
  { id: 'geste-reessayer', ic: 'alert' },
  { id: 'en-ligne', ic: 'send' },
  { id: 'pas-en-ligne', ic: 'send' },
  { id: 'relies', ic: 'link' },
  { id: 'pas-relies', ic: 'link' },
  { id: 'quoi-de-neuf', ic: 'spark' },
  { id: 'confirmation', ic: 'check' },
];

export function EspaceDemo({ autorise = false, confirmer = null }) {
  useLangue();
  const minuteries = React.useRef([]);
  const [joue, setJoue] = React.useState('');
  const [nouveau, setNouveau] = React.useState(false);
  const plus = (f, ms) => { const t = setTimeout(f, ms); minuteries.current.push(t); return t; };
  // Tout ce qui est ouvert se ferme, tout ce qui était prévu s'annule : une seule démo à la fois.
  const toutFermer = React.useCallback(() => {
    for (const t of minuteries.current) clearTimeout(t);
    minuteries.current = [];
    setNouveau(false);
    try { viderIle(); } catch (_) {}
    try { window.dispatchEvent(new Event('vrm:evenements-vider')); } catch (_) {}
  }, []);
  React.useEffect(() => () => toutFermer(), [toutFermer]);
  if (!autorise) return null;

  const titre = tr('demo.article');
  const geste = (id, phase, extra = {}) => ({ id: 'demo-' + id, geste: 'demo', phase, ...extra });
  const ile = (id, e) => montrerIle({ ...e, cle: 'demo:' + id, attrs: { ...(e.attrs || {}), ...attrsDemo(id) } });

  const jouer = {
    ile: () => { const t = tr('demo.ile.texte'); ile('ile', { t1: t, icone: 'check', sorte: 'toast', duree: dureeIle(t), attrs: { 'data-tone': 'ok' } }); },
    'ile-erreur': () => { const t = tr('demo.ileErreur.texte'); ile('ile-erreur', { t1: t, icone: 'alert', sorte: 'toast', duree: dureeIle(t, { erreur: true }), attrs: { 'data-tone': 'err' } }); },
    // « Tout arrêter » : la série avance (1/5 → 5/5) ; un toucher sur « Tout arrêter » la termine sur place.
    'geste-arreter': () => {
      let n = 0, arrete = false, id = null;
      const total = 5;
      const fin = () => { if (id == null) return; majIle(id, { ...entreeIle(geste('arreter', 'apres', { texte: arrete ? tr('demo.arreter.arrete') : tr('demo.arreter.fini') })), attrs: { ...attrsDemo('geste-arreter'), 'data-acc-apres': 'demo' } }); };
      const e = () => ({ ...entreeIle(geste('arreter', 'pendant', { fait: n, total, texte: tr('demo.arreter.pendant'), arretable: true, arreter: () => { arrete = true; fin(); } })) });
      id = ile('geste-arreter', e());
      const pas = () => { if (arrete) return; n += 1; if (n >= total) { fin(); return; } majIle(id, { ...e(), attrs: { ...e().attrs, ...attrsDemo('geste-arreter') } }); plus(pas, 1200); };
      plus(pas, 1200);
    },
    // « Réessayer » : un échec fictif (réseau) ; un toucher rejoue l'envoi, qui réussit.
    'geste-reessayer': () => {
      const reessayer = () => {
        const id = ile('geste-reessayer', entreeIle(geste('reessayer', 'pendant', { texte: tr('demo.reessayer.pendant') })));
        plus(() => majIle(id, { ...entreeIle(geste('reessayer', 'apres', { texte: tr('demo.reessayer.fini') })), attrs: { ...attrsDemo('geste-reessayer'), 'data-acc-apres': 'demo' } }), 1500);
      };
      ile('geste-reessayer', entreeIle(geste('reessayer', 'echec', { raison: 'reseau', texte: tr('demo.reessayer.raison'), reessayer })));
    },
    'en-ligne': () => {
      const v = partir({ photo: PHOTO_A, numero: NUMERO, titre, sites: ['leboncoin', 'vestiaire'], ouvrir: null });
      plus(() => v.arrive('leboncoin'), 1600);
      plus(() => v.arrive('vestiaire'), 4800);
    },
    'pas-en-ligne': () => {
      const v = partir({ photo: PHOTO_A, numero: NUMERO + 'b', titre, sites: ['ebay'], ouvrir: null });
      plus(() => v.retour('ebay', tr('demo.pasEnLigne.raison'), { libelle: tr('voy.act.reessayer'), faire: () => { try { viderIle(); } catch (_) {} } }), 1600);
    },
    relies: () => {
      let fini; const issue = new Promise((ok) => { fini = ok; });
      relierDeux({ a: { photo: PHOTO_A, numero: NUMERO, titre }, b: { photo: PHOTO_B, numero: NUMERO, titre }, numero: NUMERO, issue, ouvrir: false });
      plus(() => fini({ ok: true }), 1400);
    },
    'pas-relies': () => {
      let fini; const issue = new Promise((ok) => { fini = ok; });
      relierDeux({ a: { photo: PHOTO_A, numero: NUMERO, titre }, b: { photo: PHOTO_B, numero: 'D2', titre }, numero: NUMERO, issue, ouvrir: false });
      plus(() => fini({ ok: false, raison: tr('demo.pasRelies.raison') }), 1400);
    },
    'quoi-de-neuf': () => setNouveau(true),
    confirmation: () => {
      if (typeof confirmer !== 'function') return;
      Promise.resolve(confirmer({ title: tr('demo.conf.titre'), desc: tr('demo.conf.desc'), ok: tr('demo.conf.ok') })).catch(() => {});
    },
  };
  const rejouer = (id) => { toutFermer(); setJoue(id); try { jouer[id](); } catch (_) {} };
  const nouveautes = [1, 2, 3].map((k) => ({ id: 'demo-' + k, titre: tr(`demo.nouveau.${k}.titre`), phrase: tr(`demo.nouveau.${k}.phrase`) }));

  return (
    <div className="vrm-espace-demo" data-espace-demo={DEMOS.length} data-demo-joue={joue}>
      <p className="vrm-espace-demo-tete" style={{ margin: '4px 16px 10px', fontSize: 13, lineHeight: '18px', color: 'var(--n-texte-2, inherit)' }}>{tr('demo.tete')}</p>
      <Groupe>
        {DEMOS.filter((d) => d.id !== 'confirmation' || typeof confirmer === 'function').map((d) => (
          <Rangee key={d.id} titre={tr(`demo.${d.id}.lib`)} lignes={2} sousTitre={tr(`demo.${d.id}.desc`)} sousLignes={2}
            fin={<span className="vrm-espace-demo-rejouer" aria-hidden="true" style={{ fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap' }}>{tr('demo.rejouer')}</span>}
            onClick={() => rejouer(d.id)} attrs={{ 'data-demo-rejouer': d.id, 'aria-label': tr('demo.rejouerQuoi', { quoi: tr(`demo.${d.id}.lib`) }) }}/>
        ))}
      </Groupe>
      <Feuille ouverte={nouveau} onFermer={() => setNouveau(false)} titre={tr('uxr.nouveau.titre')} attrs={{ 'data-ux-nouveau': '3', 'data-demo': 'quoi-de-neuf' }}
        pied={<Bouton variante="teinte" onClick={() => setNouveau(false)} attrs={{ 'data-demo-fermer': '' }}>{tr('uxr.nouveau.plusTard')}</Bouton>}>
        <Groupe>
          {nouveautes.map((n) => <Rangee key={n.id} titre={n.titre} sousTitre={n.phrase} sousLignes={2} fin="chevron" attrs={{ 'data-ux-nouveau-ligne': n.id }} onClick={() => setNouveau(false)}/>)}
        </Groupe>
      </Feuille>
    </div>
  );
}
export default EspaceDemo;
