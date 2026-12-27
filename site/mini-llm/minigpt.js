"use strict";
/* mini-llm inference in plain JavaScript: the same transformer as backend/model.py,
   with a key/value cache, so each new character only costs one pass over one token. */
class MiniGPT {
  static async load(url = "model.json") {
    const r = await fetch(url);
    if (!r.ok) throw new Error("The model file could not be loaded.");
    const j = await r.json(), raw = atob(j.data), bytes = new Int8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const w = {};
    for (const t of j.tensors) { // 8-bit weights, one scale per row
      const [rows, cols] = t.shape.length === 2 ? t.shape : [1, t.shape[0]], a = new Float32Array(rows * cols);
      for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) a[i * cols + k] = bytes[t.at + i * cols + k] * t.scale[i];
      w[t.name] = a;
    }
    return new MiniGPT(j, w);
  }
  constructor(info, w) { this.info = info; this.cfg = info.config; this.w = w; }

  /* strengths: {"L0.H3": 0} removes a head, 1 is normal */
  session(strengths = {}) {
    const { n_layer: L, n_head: H, n_embd: C, block_size } = this.cfg, w = this.w, hs = C / H;
    const cache = Array.from({ length: L }, () => ({ k: [], v: [] }));
    let pos = 0;
    const norm = (x, name) => {
      let m = 0, s = 0;
      for (const v of x) m += v;
      m /= C;
      for (const v of x) s += (v - m) ** 2;
      const d = 1 / Math.sqrt(s / C + 1e-5), g = w[name + ".weight"], b = w[name + ".bias"], o = new Float32Array(C);
      for (let i = 0; i < C; i++) o[i] = (x[i] - m) * d * g[i] + b[i];
      return o;
    };
    const linear = (x, name, out) => {
      const m = w[name + ".weight"], b = w[name + ".bias"], n = x.length, o = new Float32Array(out);
      for (let i = 0, p = 0; i < out; i++, p += n) { let s = b ? b[i] : 0; for (let k = 0; k < n; k++) s += m[p + k] * x[k]; o[i] = s; }
      return o;
    };
    return {
      step(id) {
        if (pos >= block_size) throw new Error("context is full");
        let x = new Float32Array(C);
        for (let i = 0; i < C; i++) x[i] = w["tok_emb.weight"][id * C + i] + w["pos_emb.weight"][pos * C + i];
        pos++;
        const attn = [];
        for (let l = 0; l < L; l++) {
          const p = `blocks.${l}.`, qkv = linear(norm(x, p + "ln1"), p + "attn.qkv", 3 * C), c = cache[l], y = new Float32Array(C), heads = [];
          c.k.push(qkv.subarray(C, 2 * C)); c.v.push(qkv.subarray(2 * C));
          for (let h = 0; h < H; h++) {
            const a = new Float32Array(pos), o = h * hs, f = strengths[`L${l}.H${h}`] ?? 1;
            let max = -Infinity, sum = 0;
            for (let t = 0; t < pos; t++) { let s = 0; const k = c.k[t]; for (let i = o; i < o + hs; i++) s += qkv[i] * k[i]; a[t] = s / Math.sqrt(hs); if (a[t] > max) max = a[t]; }
            for (let t = 0; t < pos; t++) sum += a[t] = Math.exp(a[t] - max);
            for (let t = 0; t < pos; t++) { a[t] /= sum; const v = c.v[t]; for (let i = o; i < o + hs; i++) y[i] += f * a[t] * v[i]; }
            heads.push(a);
          }
          attn.push(heads);
          const a = linear(y, p + "attn.proj", C);
          for (let i = 0; i < C; i++) x[i] += a[i];
          const m = linear(norm(x, p + "ln2"), p + "mlp.0", 4 * C);
          for (let i = 0; i < m.length; i++) m[i] = 0.5 * m[i] * (1 + erf(m[i] * Math.SQRT1_2));
          const n = linear(m, p + "mlp.2", C);
          for (let i = 0; i < C; i++) x[i] += n[i];
        }
        x = norm(x, "ln_f");
        const logits = new Float32Array(256), e = w["tok_emb.weight"];
        for (let i = 0; i < 256; i++) { let s = 0; for (let k = 0; k < C; k++) s += e[i * C + k] * x[k]; logits[i] = s; }
        return { logits, attn };
      },
    };
  }
}
function erf(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x < 0 ? -y : y;
}
function softmax(l, temp = 1) {
  const m = Math.max(...l), p = Array.from(l, (v) => Math.exp((v - m) / temp)), s = p.reduce((a, b) => a + b, 0);
  return p.map((v) => v / s);
}
/* temperature, top-k and top-p as in backend/engine.py; u is one random number */
function sample(logits, u, { temperature = 0.8, topK = 40, topP = 0.95 } = {}) {
  const p = softmax(logits, temperature), order = p.map((_, i) => i).sort((a, b) => p[b] - p[a]).slice(0, topK), keep = [];
  const all = order.reduce((s, i) => s + p[i], 0);
  let cum = 0;
  for (const i of order) { if (cum > topP) break; keep.push(i); cum += p[i] / all; }
  let r = u * keep.reduce((s, i) => s + p[i], 0);
  for (const i of keep) if ((r -= p[i]) <= 0) return i;
  return keep.at(-1);
}
function luck(seed) { // small seeded random generator
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const toBytes = (s) => [...new TextEncoder().encode(s)];
const byteLabel = (b) => (b === 10 ? "⏎" : b === 32 ? "␣" : b > 32 && b < 127 ? String.fromCharCode(b) : b.toString(16).toUpperCase().padStart(2, "0"));
const byteText = (b) => (b === 10 || (b > 31 && b < 127) ? String.fromCharCode(b) : "·");
