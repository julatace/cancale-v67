// La règle « ce sont bien des octets d'image » (JPEG, PNG, WebP, HEIC/AVIF), partagée par les routes qui
// reçoivent une photo (eBay). Sortie de l'ancien api/_lib/detourage.js (retiré le 18 déc. : le détourage se fait
// dans le navigateur, sans service tiers).
// Une image, pas n'importe quels octets : JPEG, PNG, WebP, HEIC.
export function estUneImage(buf) {
  if (!buf || buf.length < 12) return false;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;                              // JPEG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;           // PNG
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return true;   // WebP
  if (buf.toString('ascii', 4, 8) === 'ftyp') return true;                                              // HEIC / AVIF
  return false;
}
