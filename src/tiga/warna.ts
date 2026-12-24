/** Token warna untuk 3D. Nilai yang sama ada di src/ui/gaya.css. */
export const W = {
  kertas: '#F7F1E3', tinta: '#2F3E46', sage: '#8DB8A0', biru: '#8FB5D3', aprikot: '#F2B279',
  lavender: '#B9A7CF', putih: '#FFFDF7', kraf: '#C9A27A', krafTua: '#A87F58',
  sageTua: '#6E9C86', sageMuda: '#B5D3C1', biruMuda: '#C3DAE9', aprikotMuda: '#F9D9B6', bata: '#D98A6A',
  krem: '#FBE9C9', kuning: '#F3CE7B',
} as const;
export const WARNA_BAJU = [
  { nama: 'Hijau daun', dasar: W.sage, tua: '#5F8F78', muda: '#CFE3D6' },
  { nama: 'Biru langit', dasar: W.biru, tua: '#5F8BB0', muda: '#D5E6F2' },
  { nama: 'Aprikot', dasar: W.aprikot, tua: '#D38A4C', muda: '#FCE3C8' },
  { nama: 'Lavender', dasar: W.lavender, tua: '#8D78A9', muda: '#E6DDF0' },
] as const;
export const WARNA_KULIT = [
  { nama: 'Terang', dasar: '#F3CFAE', pipi: '#EFA98C' },
  { nama: 'Sawo matang', dasar: '#D9A57B', pipi: '#CC7F5E' },
  { nama: 'Gelap', dasar: '#9C6B4A', pipi: '#8A4F38' },
] as const;
