// Fastest Top-10 Word Frequency Sprint in Node.
//
// One pass over the input bytes. Words of up to 11 letters are packed as
// base-27 digits (a=1..z=26) into two int32 keys: the first 6 letters and
// the next 5, each left-aligned (padded with zero digits), so numeric key
// order is exactly lexicographic word order. Words up to 4 letters count in
// a direct array indexed by their packed key; words of 5-11 letters count in
// an open-addressing hash table over the packed key pair; longer words count
// in a second table keyed by a sampled hash plus length, with an exact byte
// comparison against the input buffer on every hit (never hash-only).
// No string is allocated per occurrence; only the final top 10 are decoded.
const fs = require('fs');

const POW27 = [1, 27, 729, 19683, 531441, 14348907, 387420489];

function decodePair(normA, normB) {
  let s = '';
  let a = normA;
  const da = [];
  for (let i = 0; i < 6; i++) { const d = a % 27; da.push(d); a = (a - d) / 27; }
  for (let i = 5; i >= 0; i--) { if (da[i] === 0) break; s += String.fromCharCode(96 + da[i]); }
  if (s.length === 6 && normB !== 0) {
    let b = normB;
    const db = [];
    for (let i = 0; i < 5; i++) { const d = b % 27; db.push(d); b = (b - d) / 27; }
    for (let i = 4; i >= 0; i--) { if (db[i] === 0) break; s += String.fromCharCode(96 + db[i]); }
  }
  return s;
}

function solve(buf) {
  const n = buf.length;
  const direct = new Uint32Array(531441); // packed keys of words up to 4 letters
  const touchedKey = [], touchedA = [];
  let cap = 16384;
  while (cap < 262144 && cap * 4 < n) cap <<= 1;
  let shift = 32 - Math.log2(cap), mask = cap - 1, used = 0;
  let keysA = new Int32Array(cap), keysB = new Int32Array(cap), counts = new Uint32Array(cap);
  let usedSlots = [];
  let lcap = 4096, lmask = lcap - 1, lused = 0;
  let lhash = new Uint32Array(lcap), loff = new Uint32Array(lcap),
      llen = new Uint32Array(lcap), lcount = new Uint32Array(lcap);
  let lusedSlots = [];

  let i = 0;
  while (i < n) {
    if (buf[i] < 97) { i++; continue; } // whitespace: space, tab, LF, CR
    const start = i;
    let ka = 0, len = 0;
    while (len < 6 && i < n && buf[i] >= 97) { ka = ka * 27 + (buf[i] - 96); i++; len++; }
    let kb = 0, na, nb;
    if (len < 6) {
      if (len <= 4) {
        const dc = direct[ka];
        if (dc === 0) { touchedKey.push(ka); touchedA.push(ka * POW27[6 - len]); }
        direct[ka] = dc + 1;
        continue;
      }
      na = ka * 27; nb = 0;
    } else {
      while (len < 11 && i < n && buf[i] >= 97) { kb = kb * 27 + (buf[i] - 96); i++; len++; }
      if (len === 11 && i < n && buf[i] >= 97) {
        // Long word: skip to its end, then count it in the long table.
        while (i < n && buf[i] >= 97) { i++; len++; }
        let hsh = Math.imul(ka ^ Math.imul(kb, 0x9E3779B1) ^ len, 2654435761);
        hsh = Math.imul(hsh ^ buf[start + (len >> 2)] ^ (buf[start + (len >> 1)] << 8) ^
          (buf[start + ((len * 3) >> 2)] << 16) ^ (buf[i - 1] << 24), 16777619);
        hsh = Math.imul(hsh ^ buf[i - 2] ^ (buf[i - 3] << 8) ^ (buf[i - 4] << 16) ^
          (buf[start + 11] << 24), 16777619) >>> 0;
        let h = hsh & lmask;
        while (true) {
          const L = llen[h];
          if (L === 0) {
            lhash[h] = hsh; loff[h] = start; llen[h] = len; lcount[h] = 1;
            lused++; lusedSlots.push(h);
            if (lused * 2 >= lcap) {
              const oh = lhash, oo = loff, ol = llen, oc = lcount, oslots = lusedSlots;
              lcap <<= 1; lmask = lcap - 1;
              lhash = new Uint32Array(lcap); loff = new Uint32Array(lcap);
              llen = new Uint32Array(lcap); lcount = new Uint32Array(lcap);
              lusedSlots = [];
              for (let t = 0; t < oslots.length; t++) {
                const s = oslots[t];
                let hh = oh[s] & lmask;
                while (llen[hh] !== 0) hh = (hh + 1) & lmask;
                lhash[hh] = oh[s]; loff[hh] = oo[s]; llen[hh] = ol[s];
                lcount[hh] = oc[s]; lusedSlots.push(hh);
              }
            }
            break;
          }
          if (L === len && lhash[h] === hsh &&
              buf.compare(buf, loff[h], loff[h] + len, start, i) === 0) {
            lcount[h]++; break;
          }
          h = (h + 1) & lmask;
        }
        continue;
      }
      na = ka; nb = kb * POW27[11 - len];
    }
    // Packed word (5-11 letters) in the open-addressing table.
    let h = Math.imul(na ^ Math.imul(nb, 0x9E3779B1), 2654435761) >>> shift;
    while (true) {
      const a = keysA[h];
      if (a === na && keysB[h] === nb) { counts[h]++; break; }
      if (a === 0) {
        keysA[h] = na; keysB[h] = nb; counts[h] = 1; used++; usedSlots.push(h);
        if (used * 2 >= cap) {
          const oa = keysA, ob = keysB, oc = counts, oslots = usedSlots;
          cap <<= 1; shift--; mask = cap - 1;
          keysA = new Int32Array(cap); keysB = new Int32Array(cap);
          counts = new Uint32Array(cap);
          usedSlots = [];
          for (let t = 0; t < oslots.length; t++) {
            const s = oslots[t], aa = oa[s], bb = ob[s];
            let hh = Math.imul(aa ^ Math.imul(bb, 0x9E3779B1), 2654435761) >>> shift;
            while (keysA[hh] !== 0) hh = (hh + 1) & mask;
            keysA[hh] = aa; keysB[hh] = bb; counts[hh] = oc[s]; usedSlots.push(hh);
          }
        }
        break;
      }
      h = (h + 1) & mask;
    }
  }

  // Top 10: count descending, then word ascending. Packed keys compare
  // numerically in word order; long words compare as strings.
  const tc = [], ta = [], tb = [], tw = [];
  function offer(count, a, b, w) {
    const len = tc.length;
    if (len === 10) {
      if (count < tc[9]) return;
      if (count === tc[9]) {
        const lastLess = (tw[9] === null && w === null)
          ? (ta[9] < a || (ta[9] === a && tb[9] < b))
          : ((tw[9] === null ? decodePair(ta[9], tb[9]) : tw[9]) <
             (w === null ? decodePair(a, b) : w));
        if (lastLess) return;
      }
    }
    let pos = len < 10 ? len : 9;
    while (pos > 0) {
      const p = pos - 1;
      if (tc[p] > count) break;
      if (tc[p] === count) {
        const prevLess = (tw[p] === null && w === null)
          ? (ta[p] < a || (ta[p] === a && tb[p] < b))
          : ((tw[p] === null ? decodePair(ta[p], tb[p]) : tw[p]) <
             (w === null ? decodePair(a, b) : w));
        if (prevLess) break;
      }
      pos--;
    }
    tc.splice(pos, 0, count); ta.splice(pos, 0, a);
    tb.splice(pos, 0, b); tw.splice(pos, 0, w);
    if (tc.length > 10) { tc.length = 10; ta.length = 10; tb.length = 10; tw.length = 10; }
  }
  for (let t = 0; t < touchedKey.length; t++)
    offer(direct[touchedKey[t]], touchedA[t], 0, null);
  for (let t = 0; t < usedSlots.length; t++) {
    const s = usedSlots[t];
    if (tc.length === 10 && counts[s] < tc[9]) continue;
    offer(counts[s], keysA[s], keysB[s], null);
  }
  const worst = tc.length === 10 ? tc[9] : 0;
  for (let t = 0; t < lusedSlots.length; t++) {
    const s = lusedSlots[t];
    if (lcount[s] < worst) continue;
    offer(lcount[s], 0, 0, buf.toString('latin1', loff[s], loff[s] + llen[s]));
  }
  let out = '';
  for (let t = 0; t < tc.length; t++)
    out += (tw[t] === null ? decodePair(ta[t], tb[t]) : tw[t]) + ' ' + tc[t] + '\n';
  return out;
}

const inputName = fs.readdirSync('/input').find((name) => name.endsWith('.in'));
const answer = solve(fs.readFileSync('/input/' + inputName));
fs.writeFileSync('/output/' + inputName.slice(0, -3) + '.out', answer);
