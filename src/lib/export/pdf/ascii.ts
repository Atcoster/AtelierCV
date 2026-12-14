export function mmToPoints(mm: number): number {
  return (mm * 72) / 25.4;
}

export function wrapTextLines(text: string, maxChars: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

const NON_WINANSI_LATIN_MAP: Record<string, string> = {
  // Czech / Slovak / Croatian / Slovenian / Baltic / Polish / Turkish / Romanian / Hungarian
  č: 'c', Č: 'C', ć: 'c', Ć: 'C', ċ: 'c', Ċ: 'C', ĉ: 'c', Ĉ: 'C',
  š: 's', Š: 'S', ś: 's', Ś: 'S', ş: 's', Ş: 'S', ș: 's', Ș: 'S', ŝ: 's', Ŝ: 'S',
  ž: 'z', Ž: 'Z', ź: 'z', Ź: 'Z', ż: 'z', Ż: 'Z',
  ł: 'l', Ł: 'L', ļ: 'l', Ļ: 'L', ľ: 'l', Ľ: 'L', ĺ: 'l', Ĺ: 'L',
  ń: 'n', Ń: 'N', ň: 'n', Ň: 'N', ņ: 'n', Ņ: 'N',
  ğ: 'g', Ğ: 'G', ġ: 'g', Ġ: 'G', ģ: 'g', Ģ: 'G', ĝ: 'g', Ĝ: 'G',
  ı: 'i', İ: 'I', ī: 'i', Ī: 'I', į: 'i', Į: 'I', ĩ: 'i', Ĩ: 'I',
  đ: 'd', Đ: 'D', ď: 'd', Ď: 'D',
  ř: 'r', Ř: 'R', ŕ: 'r', Ŕ: 'R', ŗ: 'r', Ŗ: 'R',
  ě: 'e', Ě: 'E', ę: 'e', Ę: 'E', ē: 'e', Ē: 'E', ė: 'e', Ė: 'E',
  ů: 'u', Ů: 'U', ű: 'u', Ű: 'U', ū: 'u', Ū: 'U', ų: 'u', Ų: 'U', ŭ: 'u', Ŭ: 'U',
  ť: 't', Ť: 'T', ţ: 't', Ţ: 'T', ț: 't', Ț: 'T',
  ă: 'a', Ă: 'A', ą: 'a', Ą: 'A', ā: 'a', Ā: 'A',
  ő: 'o', Ő: 'O', ō: 'o', Ō: 'O', ŏ: 'o', Ŏ: 'O',
  ĥ: 'h', Ĥ: 'H', ĵ: 'j', Ĵ: 'J', ķ: 'k', Ķ: 'K',
  œ: 'oe', Œ: 'OE',
};

export function sanitizePdfAscii(text: string): string {
  // StandardFonts Helvetica/TimesRoman in pdf-lib only encode WinAnsi characters (0x20-0x7E, 0xA0-0xFF)
  const preMapped = text
    .normalize('NFC')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ');

  let out = '';
  for (const ch of preMapped) {
    const code = ch.charCodeAt(0);
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || code === 0x20ac) {
      out += ch;
      continue;
    }
    const mapped = NON_WINANSI_LATIN_MAP[ch];
    if (mapped) {
      out += mapped;
      continue;
    }
    const folded = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    if (folded && /^[\x20-\x7E\xA0-\xFF]+$/.test(folded)) {
      out += folded;
    } else {
      out += ' ';
    }
  }
  return out;
}
