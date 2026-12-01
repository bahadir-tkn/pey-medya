import { Color, SRGBColorSpace } from 'three';

// NeutralToneMapping koyu tonları biraz kaydırır. Sahnenin arka planı CSS'teki
// lacivertle (#141B7A) birebir aynı görünsün diye girdiyi ters yönde düzeltiyoruz.
// Sadece eğrinin düşük bölgesi için geçerli; arka plan gibi koyu renklerde kullanın.
export function displayColor(hex) {
  const target = new Color().setStyle(hex, SRGBColorSpace); // doğrusal çalışma uzayı
  const m = Math.min(target.r, target.g, target.b);
  let offset;
  if (m < 0.04) {
    const x = Math.sqrt(m / 6.25);
    offset = x - m;
  } else {
    offset = 0.04;
  }
  return new Color(target.r + offset, target.g + offset, target.b + offset);
}

export const PALETTE = {
  royal: '#141B7A',
  royalDeep: '#0D1259',
  royalLift: '#2A3BC0',
  cobalt: '#2347C6',
  steel: '#5090C0',
  cream: '#F1E9DD',
  sand: '#D9C8B4',
  gold: '#E8CFA2',
  floor: '#1B248F',
};
