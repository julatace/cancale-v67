// Une photo INVENTÉE de basket (dessin SVG, vue de profil sur fond « studio ») pour les bancs : aucune photo réelle (dépôt PUBLIC).
// basketSvg(graine) → texte SVG ; la graine choisit la couleur de la tige, de la bande, de la semelle et le fond.
'use strict';
function basketSvg(graine) {
  let g = 2166136261; for (const c of String(graine)) { g ^= c.charCodeAt(0); g = Math.imul(g, 16777619) >>> 0; } g ^= g >>> 13; g = Math.imul(g, 2654435761) >>> 0; g = (g ^ (g >>> 16)) >>> 0;
  const h = g % 360, v = (g >> 9) % 4, fonds = ['#F3F1ED', '#ECEFF2', '#F4EEE8', '#EEF1EC'];
  const tige = v === 3 ? '#F7F7F5' : `hsl(${h} ${45 + (g % 30)}% ${38 + (g % 18)}%)`, bande = v === 1 ? '#FFFFFF' : v === 3 ? `hsl(${h} 70% 45%)` : '#1E1F22';
  const semelle = (g >> 4) % 3 === 0 ? '#C99A62' : '#FAFAF8', bout = v === 3 ? '#E9E9E6' : `hsl(${h} ${40 + (g % 20)}% ${55 + (g % 15)}%)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="14 20 180 180">
<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fonds[g % 4]}"/><stop offset="1" stop-color="#DCD9D3"/></linearGradient>
<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
<rect width="200" height="200" fill="url(#f)"/><ellipse cx="104" cy="150" rx="82" ry="7" fill="#000" opacity=".13"/>
<path d="M26 126 L184 122 C190 131 186 141 175 143 L37 146 C27 146 23 137 26 126 Z" fill="${semelle}" stroke="#00000022"/>
<path d="M28 139 L184 135" stroke="#00000030" stroke-width="2"/>
<path d="M30 124 C29 100 41 84 64 80 L92 76 C100 62 116 55 132 60 C148 66 158 86 171 96 C181 104 187 113 185 123 Z" fill="${tige}"/>
<path d="M30 124 C29 100 41 84 64 80 L92 76 C100 62 116 55 132 60 C148 66 158 86 171 96 C181 104 187 113 185 123 Z" fill="url(#t)"/>
<path d="M150 90 C163 95 176 104 183 114 C184 118 184 121 182 123 L146 124 C146 110 147 99 150 90 Z" fill="${bout}"/>
<path d="M30 124 C30 108 36 96 46 89 L52 124 Z" fill="${bout}"/>
<path d="M66 118 C92 104 122 96 158 102 C132 106 106 114 84 124 L70 124 Z" fill="${bande}"/>
<ellipse cx="76" cy="83" rx="14" ry="5" fill="#00000055" transform="rotate(-8 76 83)"/>
<g stroke="${v === 3 ? '#BDBDB8' : '#FFFFFFCC'}" stroke-width="3" stroke-linecap="round"><path d="M100 72 L110 80"/><path d="M110 66 L120 75"/><path d="M120 63 L129 72"/><path d="M130 63 L138 71"/></g>
<path d="M36 128 L182 125" stroke="#00000018" stroke-width="1.5" stroke-dasharray="3 3"/></svg>`;
}
module.exports = { basketSvg };
