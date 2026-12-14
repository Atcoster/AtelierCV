/** Separable rectangular morphological opening (erases thin text while preserving shapes >= (2*rx+1)x(2*ry+1)). */
export function morphOpenRect(src: Uint8Array, w: number, h: number, rx: number, ry: number): Uint8Array {
  const n = w * h, t1 = new Uint8Array(n), er = new Uint8Array(n), t2 = new Uint8Array(n), out = new Uint8Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let ok = 1;
      for (let dx = -rx; dx <= rx; dx++) if (src[y * w + Math.max(0, Math.min(w - 1, x + dx))] === 0) { ok = 0; break; }
      t1[y * w + x] = ok;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let ok = 1;
      for (let dy = -ry; dy <= ry; dy++) if (t1[Math.max(0, Math.min(h - 1, y + dy)) * w + x] === 0) { ok = 0; break; }
      er[y * w + x] = ok;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let ok = 0;
      for (let dx = -rx; dx <= rx; dx++) if (er[y * w + Math.max(0, Math.min(w - 1, x + dx))] === 1) { ok = 1; break; }
      t2[y * w + x] = ok;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let ok = 0;
      for (let dy = -ry; dy <= ry; dy++) if (t2[Math.max(0, Math.min(h - 1, y + dy)) * w + x] === 1) { ok = 1; break; }
      out[y * w + x] = ok;
    }
  }
  return out;
}

/** Separable square morphological opening (erases thin text lines while preserving solid geometric panels). */
export function morphOpen(src: Uint8Array, w: number, h: number, r: number): Uint8Array {
  return morphOpenRect(src, w, h, r, r);
}

/** Radius-1 morphological closing (bridges 1–2px interior divider gaps inside solid panels). */
export function morphClose1(src: Uint8Array, w: number, h: number): Uint8Array {
  const n = w * h, dil = new Uint8Array(n), out = new Uint8Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let ok = 0;
      for (let dy = -1; dy <= 1 && !ok; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (src[Math.max(0, Math.min(h - 1, y + dy)) * w + Math.max(0, Math.min(w - 1, x + dx))]) { ok = 1; break; }
        }
      }
      dil[y * w + x] = ok;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let ok = 1;
      for (let dy = -1; dy <= 1 && ok; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dil[Math.max(0, Math.min(h - 1, y + dy)) * w + Math.max(0, Math.min(w - 1, x + dx))]) { ok = 0; break; }
        }
      }
      out[y * w + x] = ok;
    }
  }
  return out;
}

/** Fills internal horizontal header-bar notches inside wide (>=22%) rectangular edge sidebars without altering curved ribbons. */
export function fillHorizontalPanelGaps(mask: Uint8Array, w: number, h: number, maxGapW: number): void {
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      if (!mask[y * w + x]) { x++; continue; }
      while (x < w && mask[y * w + x]) x++;
      const gapStart = x;
      while (x < w && !mask[y * w + x]) x++;
      if (x < w && x - gapStart <= maxGapW) {
        for (let gx = gapStart; gx < x; gx++) mask[y * w + gx] = 1;
      }
    }
  }
}

export function solidifyWideEdgeSidebar(mask: Uint8Array, w: number, h: number): void {
  const trySide = (fromLeft: boolean) => {
    const widths: number[] = [], edgeRows: number[] = [];
    for (let y = Math.floor(h * 0.25); y < Math.floor(h * 0.94); y++) {
      if (!mask[y * w + (fromLeft ? 1 : w - 2)]) continue;
      let run = 0;
      while (run < Math.floor(w * 0.5) && mask[y * w + (fromLeft ? run : w - 1 - run)]) run++;
      if (run >= w * 0.22) { widths.push(run); edgeRows.push(y); }
    }
    if (widths.length < h * 0.30) return;
    const medW = [...widths].sort((a, b) => a - b)[Math.floor(widths.length / 2)]!;
    const maxRowGap = Math.max(4, Math.round(h * 0.012));
    let yMin = edgeRows[0]!;
    for (let i = 1; i < edgeRows.length; i++) if (edgeRows[i]! - edgeRows[i - 1]! > maxRowGap) yMin = edgeRows[i]!;
    const yMax = edgeRows[edgeRows.length - 1]!;
    const minStop = yMin >= Math.floor(h * 0.36) ? Math.floor(h * 0.36) : 0;
    for (let y = yMin - 1; y >= minStop; y--) {
      if (mask[y * w + (fromLeft ? 1 : w - 2)]) yMin = y; else break;
    }
    for (let y = yMin; y <= yMax; y++) {
      for (let d = 0; d < medW; d++) mask[y * w + (fromLeft ? d : w - 1 - d)] = 1;
    }
  };
  trySide(true);
  trySide(false);
}

/** Fills text holes enclosed inside solid horizontal pills (rims >=8px wide) or vertical capsules (rims >=10px tall). */
export function fillPillTextHoles(raw: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(raw);
  const hRun = new Uint8Array(w * h);
  const vRun = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let run = 0;
    for (let x = 0; x < w; x++) {
      run = raw[y * w + x] ? run + 1 : 0;
      if (run >= 8) for (let k = 0; k < (run === 8 ? 8 : 1); k++) hRun[y * w + x - k] = 1;
    }
  }
  for (let x = 0; x < w; x++) {
    let run = 0;
    for (let y = 0; y < h; y++) {
      run = raw[y * w + x] ? run + 1 : 0;
      if (run >= 10) for (let k = 0; k < (run === 10 ? 10 : 1); k++) vRun[(y - k) * w + x] = 1;
    }
  }
  const rx = Math.max(4, Math.round(w * 0.015)), ry = Math.max(5, Math.round(h * 0.013));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (raw[y * w + x]) continue;
      let topRim = false, botRim = false, leftRim = false, rightRim = false;
      for (let dy = 1; dy <= ry; dy++) {
        if (y - dy >= 0 && hRun[(y - dy) * w + x]) topRim = true;
        if (y + dy < h && hRun[(y + dy) * w + x]) botRim = true;
      }
      for (let dx = 1; dx <= rx; dx++) {
        if (x - dx >= 0 && vRun[y * w + x - dx]) leftRim = true;
        if (x + dx < w && vRun[y * w + x + dx]) rightRim = true;
      }
      if ((topRim && botRim) || (leftRim && rightRim)) out[y * w + x] = 1;
    }
  }
  return out;
}
