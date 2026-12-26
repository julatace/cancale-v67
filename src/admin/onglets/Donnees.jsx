// ── Onglet « Données » (22 déc., lot admin-stats) : la place prise (par type, par vendeur), sa vitesse, et la date estimée
// où la limite GRATUITE de Supabase (500 Mo, relue dans sa documentation le 22 déc.) — puis celle de Pro (8 Go) — sera atteinte.
// La taille vient de `quoi=technique` (toute la base, fonction 069) sinon de `quoi=stats` (app_data seule, migration 041 :
// « au moins »). Les relevés quotidiens sont rangés dans SA ligne `vrm_admin_couts` (src/admin/Statistiques.jsx) ; la date
// est une régression sur ces relevés (`prevoirPlace`) : moins de deux jours relevés ⇒ « — · reviens demain ».
import React from 'react';
import { tr, nombre, date as dateLoc } from '../../i18n/index.js';
import { Mur, Cadre, Chiffres, BarresH, Jauge } from '../cadres.jsx';
import { prevoirPlace, octetsLisibles, PRIX_SERVICES } from '../statsRegles.js';
import { PasSu, auMoins } from './commun.jsx';
import { champ } from './sources.js';

const lisible = (o) => octetsLisibles(o, (x) => nombre(x, { maximumFractionDigits: 1 }));
// La taille mesurée aujourd'hui et sa source ('base' : toute la base ; 'app' : app_data seule) ; `null` si rien n'est lu.
export function tailleMesuree({ t, s }) {
  const b = champ(t, 'base');
  if (b && Number.isFinite(b.octets)) return { octets: b.octets, source: 'base' };
  const pl = champ(s, 'place');
  if (pl && Number.isFinite(pl.octetsAppData)) return { octets: pl.octetsAppData, source: 'app' };
  if (t === undefined || s === undefined) return undefined;
  return null;
}

export default function OngletDonnees({ src, magasin }) {
  const m = tailleMesuree(src);
  const b = champ(src.t, 'base'), pl = champ(src.s, 'place');
  const points = m && magasin && magasin.etat ? (magasin.etat.tailles || []).filter((x) => x.s === m.source) : [];
  const gratuit = m ? prevoirPlace(points, PRIX_SERVICES.supabaseGratuit.base) : null;
  const pro = m ? prevoirPlace(points, PRIX_SERVICES.supabasePro.base) : null;
  const dateTxt = (p) => (!p ? undefined : p.raison === 'atteinte' ? tr('adst.d.atteinte') : p.date ? dateLoc(p.date + 'T12:00:00Z', { day: 'numeric', month: 'long', year: 'numeric' }) : null);
  const vitesse = gratuit && gratuit.pente != null ? tr('adst.d.parJour', { v: (gratuit.pente >= 0 ? '+' : '−') + lisible(Math.abs(gratuit.pente)) }) : null;
  const familles = b && Array.isArray(b.familles) && b.familles.length ? b.familles.map((f) => ({ cle: f.famille, libelle: f.famille, n: f.octets || 0, valeur: lisible(f.octets || 0) })) : null;
  const part = m ? (m.octets / PRIX_SERVICES.supabaseGratuit.base) * 100 : null;
  return (
    <div data-adst-onglet-contenu="donnees">
      <Mur>
        <Cadre taille="plein" titre={tr('adst.d.taille')} valeur={m === undefined ? '' : m ? auMoins(lisible(m.octets), m.source === 'app') : null} couv={m ? '/ ' + lisible(PRIX_SERVICES.supabaseGratuit.base) : ''} aide={m ? tr(m.source === 'base' ? 'adst.d.sourceBase' : 'adst.d.sourceApp') : null}
          attrs={{ 'data-adst-heros': m ? m.octets : '', 'data-adst-source': m ? m.source : '' }}>
          {m === null ? <PasSu raison="migration-041"/> : <Jauge part={part}/>}
          {/* (22 déc.) pas de date ⇒ la raison, en entier, sous la jauge */}
          {m && gratuit && !gratuit.date && gratuit.raison && gratuit.raison !== 'atteinte' ? <PasSu raison={gratuit.raison}/> : null}
        </Cadre>
        <Chiffres cases={[
          { cle: 'gratuit', libelle: tr('adst.d.limiteGratuite'), valeur: m === undefined ? undefined : dateTxt(gratuit), sous: tr('adst.d.de', { v: lisible(PRIX_SERVICES.supabaseGratuit.base) }), attrs: { 'data-adst-case': 'limite-gratuite', 'data-date': gratuit && gratuit.date ? gratuit.date : '', 'data-raison': gratuit ? gratuit.raison || '' : '' } },
          { cle: 'pro', libelle: tr('adst.d.limitePro'), valeur: m === undefined ? undefined : dateTxt(pro), sous: tr('adst.d.de', { v: lisible(PRIX_SERVICES.supabasePro.base) }), attrs: { 'data-adst-case': 'limite-pro', 'data-date': pro && pro.date ? pro.date : '' } },
          { cle: 'vitesse', libelle: tr('adst.d.vitesse'), valeur: m === undefined ? undefined : vitesse, sous: tr('adst.d.releves', { n: nombre(points.length) }), attrs: { 'data-adst-case': 'vitesse' } },
        ]}/>
        <Cadre titre={tr('adst.d.parType')}>
          {familles ? <BarresH limite={8} attrs={{ 'data-adst-liste': 'familles' }} lignes={familles}/> : src.t === undefined ? null : <PasSu raison={(src.t && src.t.raisons && src.t.raisons.base) || 'migration-069'}/>}
        </Cadre>
        <Cadre titre={tr('adst.v.parVendeur')}>
          {pl ? <BarresH limite={8} attrs={{ 'data-adst-liste': 'place-vendeurs' }} lignes={(pl.plusGros || []).map((x) => ({ cle: x.vendeur, libelle: x.vendeur, n: x.octets || 0, valeur: lisible(x.octets || 0) }))}/> : src.s === undefined ? null : <PasSu raison={(src.s && src.s.raisons && src.s.raisons.place) || 'base'}/>}
        </Cadre>
      </Mur>
    </div>
  );
}
