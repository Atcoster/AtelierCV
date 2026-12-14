export function isPdfDelimiter(c: string): boolean {
  return (
    c === ' ' ||
    c === '\t' ||
    c === '\n' ||
    c === '\r' ||
    c === '\f' ||
    c === '\0' ||
    c === '(' ||
    c === ')' ||
    c === '<' ||
    c === '>' ||
    c === '[' ||
    c === ']' ||
    c === '/' ||
    c === '%'
  );
}

export function decodePdfLiteralString(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i]!;
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const next = raw[i + 1];
    if (next === undefined) break;
    i += 1;
    if (next === 'n') out += '\n';
    else if (next === 'r') out += '\r';
    else if (next === 't') out += '\t';
    else if (next === 'b') out += '\b';
    else if (next === 'f') out += '\f';
    else if (next === '\r') {
      if (raw[i + 1] === '\n') i += 1;
    } else if (next === '\n') {
      // Escaped newline line-continuation
    } else if (next >= '0' && next <= '7') {
      let oct = next;
      if (raw[i + 1] !== undefined && raw[i + 1]! >= '0' && raw[i + 1]! <= '7') {
        i += 1;
        oct += raw[i]!;
        if (raw[i + 1] !== undefined && raw[i + 1]! >= '0' && raw[i + 1]! <= '7') {
          i += 1;
          oct += raw[i]!;
        }
      }
      out += String.fromCharCode(parseInt(oct, 8));
    } else {
      out += next;
    }
  }
  if (out.startsWith('\xFE\xFF') && out.length >= 4) {
    let utf16 = '';
    for (let i = 2; i + 1 < out.length; i += 2) {
      utf16 += String.fromCharCode((out.charCodeAt(i) << 8) | out.charCodeAt(i + 1));
    }
    return utf16;
  }
  return out;
}

export function decodePdfHexString(hexRaw: string): string {
  const clean = hexRaw.replace(/\s+/g, '');
  if (!clean) return '';
  const padded = clean.length % 2 === 1 ? `${clean}0` : clean;
  const bytes: number[] = [];
  for (let i = 0; i < padded.length; i += 2) {
    const val = parseInt(padded.slice(i, i + 2), 16);
    if (Number.isFinite(val)) bytes.push(val);
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    let utf16 = '';
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      utf16 += String.fromCharCode((bytes[i]! << 8) | bytes[i + 1]!);
    }
    return utf16;
  }
  return Buffer.from(bytes).toString('latin1');
}

export function readPdfLiteralToken(
  streamText: string,
  openIndex: number,
): { value: string; nextIndex: number } {
  const len = streamText.length;
  let depth = 1;
  let i = openIndex + 1;
  const start = i;
  while (i < len && depth > 0) {
    const c = streamText[i]!;
    if (c === '\\') {
      i += 2;
      continue;
    }
    if (c === '(') depth += 1;
    else if (c === ')') depth -= 1;
    if (depth > 0) i += 1;
  }
  return {
    value: decodePdfLiteralString(streamText.slice(start, i)),
    nextIndex: i + 1,
  };
}

export function readPdfHexToken(
  streamText: string,
  openIndex: number,
): { value: string; nextIndex: number } {
  const len = streamText.length;
  let i = openIndex + 1;
  const start = i;
  while (i < len && streamText[i] !== '>') i += 1;
  return {
    value: decodePdfHexString(streamText.slice(start, i)),
    nextIndex: i + 1,
  };
}

export function readPdfArrayToken(
  streamText: string,
  openIndex: number,
): { items: Array<string | number>; nextIndex: number } {
  const len = streamText.length;
  let i = openIndex + 1;
  const arr: Array<string | number> = [];

  while (i < len && streamText[i] !== ']') {
    const cur = streamText[i]!;
    if (cur === '(') {
      const lit = readPdfLiteralToken(streamText, i);
      arr.push(lit.value);
      i = lit.nextIndex;
    } else if (cur === '<' && streamText[i + 1] !== '<') {
      const hex = readPdfHexToken(streamText, i);
      arr.push(hex.value);
      i = hex.nextIndex;
    } else if (cur === '-' || cur === '+' || cur === '.' || (cur >= '0' && cur <= '9')) {
      const start = i;
      i += 1;
      while (i < len && !isPdfDelimiter(streamText[i]!)) i += 1;
      const num = Number(streamText.slice(start, i));
      if (Number.isFinite(num)) arr.push(num);
    } else {
      i += 1;
    }
  }

  return { items: arr, nextIndex: i + 1 };
}
