// Des photos d'articles DESSINÉES (veste, robe, sac, basket, livre, lampe) rendues en JPEG par le Chromium du banc : aucune photo réelle.
'use strict';
const FORMES = {
  veste: '<path d="M78 58l26-14h32l26 14 26 44-24 14-8-14v92H84v-92l-8 14-24-14z" fill="C"/><path d="M120 46v148" stroke="#0003" stroke-width="3"/><circle cx="127" cy="90" r="3" fill="#fff8"/><circle cx="127" cy="120" r="3" fill="#fff8"/><circle cx="127" cy="150" r="3" fill="#fff8"/>',
  robe: '<path d="M96 44h12l12 14 12-14h12l6 46-10 14 34 92H66l34-92-10-14z" fill="C"/><path d="M100 104h40" stroke="#0003" stroke-width="4"/>',
  sac: '<path d="M84 96c0-52 72-52 72 0" fill="none" stroke="C" stroke-width="9"/><rect x="54" y="92" width="132" height="96" rx="12" fill="C"/><path d="M54 124h132" stroke="#0003" stroke-width="3"/><rect x="110" y="116" width="20" height="18" rx="4" fill="#fff9"/>',
  basket: '<path d="M36 142c18-4 42-20 58-46 6-10 22-12 32-4l18 14c16 12 36 18 58 18 10 0 14 8 14 18v14H36z" fill="C"/><path d="M34 156h184v16H34z" fill="#fff"/><path d="M100 104l22 18M112 96l22 18" stroke="#fff" stroke-width="5"/>',
  livre: '<rect x="70" y="48" width="100" height="144" rx="5" fill="C"/><path d="M84 48v144" stroke="#0003" stroke-width="4"/><rect x="98" y="78" width="54" height="8" fill="#fffa"/><rect x="98" y="94" width="38" height="6" fill="#fff8"/>',
  lampe: '<path d="M86 52h68l22 66H64z" fill="C"/><rect x="115" y="118" width="10" height="60" fill="#5b5348"/><rect x="88" y="176" width="64" height="12" rx="6" fill="#5b5348"/>',
};
async function photosDessinees(nav, liste) {
  const pg = await nav.newPage({ viewport: { width: 240, height: 240 } });
  const out = {};
  for (const [cle, forme, couleur, fond] of liste) {
    await pg.setContent(`<body style="margin:0"><svg width="240" height="240" viewBox="0 0 240 240" style="display:block"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${fond || '#e9e6e0'}"/><stop offset="1" stop-color="#cfcac1"/></linearGradient></defs><rect width="240" height="240" fill="url(#g)"/><ellipse cx="120" cy="198" rx="82" ry="9" fill="#0002"/>${FORMES[forme].replace(/"C"/g, `"${couleur}"`)}</svg></body>`);
    out[cle] = 'data:image/jpeg;base64,' + (await pg.screenshot({ type: 'jpeg', quality: 82 })).toString('base64');
  }
  await pg.close();
  return out;
}
module.exports = { photosDessinees };
