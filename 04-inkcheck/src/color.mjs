// Opaque sRGB only. See https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
export function normalize(value) {
  const digits = value.trim().replace(/^#/, '');
  if (!/^(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(digits)) return null;
  return '#' + (digits.length === 3 ? [...digits].map(c => c+c).join('') : digits).toUpperCase();
}

function luminance(hex) {
  const color = normalize(hex);
  if (!color) throw new TypeError('Invalid hex color');
  const [r,g,b] = [1,3,5].map(i => {
    const c = parseInt(color.slice(i,i+2),16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c+0.055)/1.055) ** 2.4;
  });
  return 0.2126*r + 0.7152*g + 0.0722*b;
}

export function contrast(a,b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x,y)+0.05) / (Math.min(x,y)+0.05);
}

export function grades(ratio) {
  return [
    ['Regular text', 'AA', 4.5], ['Large text', 'AA', 3],
    ['Regular text', 'AAA', 7], ['Large text', 'AAA', 4.5]
  ].map(([label,level,target]) => ({label,level,target,pass:ratio >= target}));
}

// Try every step towards black and white. Pick the first passing tint or shade.
export function suggest(ink, paper) {
  const color = normalize(ink);
  if (contrast(ink,paper) >= 4.5) return color;
  const rgb = [1,3,5].map(i => parseInt(color.slice(i,i+2),16));
  for (let step=1; step<=255; step++) {
    for (const end of [0,255]) {
      const candidate = '#' + rgb.map(c =>
        Math.round(c+(end-c)*step/255).toString(16).padStart(2,'0')
      ).join('').toUpperCase();
      if (contrast(candidate,paper) >= 4.5) return candidate;
    }
  }
  throw new RangeError('No passing color found');
}
