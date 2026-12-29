/* Inference-only FT-PrivAFA. One CLS, twenty chart tokens, fifteen question tokens.
   All inputs and intermediate arrays live only for the duration of this call. */
(() => {
  "use strict";
  const W = 64, HEADS = 4, DEPTH = 16, ITEMS = 15;
  const vector = n => new Float64Array(n);

  // Exact Gaussian GELU to floating-point tolerance. Evaluate the positive-term
  // series Phi(x) = 1/2 + phi(x) * (x + x^3/3 + x^5/15 + ...).
  function gelu(x) {
    if (x >= 8.3) return x;
    if (x <= -8.3) return 0;
    const x2 = x * x;
    let term = x, sum = x;
    for (let n = 3; n < 257; n += 2) {
      term *= x2 / n;
      const next = sum + term;
      if (sum === next) break;
      sum = next;
    }
    return x * (0.5 + 0.3989422804014327 * Math.exp(-0.5 * x2) * sum);
  }

  function linear(x, layer) {
    const output = vector(layer.bias.length);
    for (let j = 0; j < output.length; j++) {
      const row = layer.weight[j];
      let total = layer.bias[j];
      for (let i = 0; i < x.length; i++) total += row[i] * x[i];
      output[j] = total;
    }
    return output;
  }

  function mlp(x, layers) {
    const hidden = linear(x, layers.fc1);
    for (let i = 0; i < hidden.length; i++) hidden[i] = gelu(hidden[i]);
    return linear(hidden, layers.fc2);
  }

  function normalize(x, layer) {
    const out = vector(W);
    let mean = 0, sum = 0;
    for (let i = 0; i < W; i++) mean += x[i];
    mean /= W;
    for (let i = 0; i < W; i++) {
      out[i] = x[i] - mean;
      sum += out[i] * out[i];
    }
    const inv = 1 / Math.sqrt(sum / W + 1e-5);
    for (let i = 0; i < W; i++) out[i] = out[i] * inv * layer.weight[i] + layer.bias[i];
    return out;
  }

  function block(tokens, p) {
    const qkv = tokens.map(x => linear(normalize(x, p.norm1), p.qkv));
    const scores = vector(tokens.length);
    return tokens.map((x, pos) => {
      const values = vector(W);
      for (let h = 0; h < HEADS; h++) {
        const offset = h * DEPTH, end = offset + DEPTH;
        let top = -Infinity;
        for (let j = 0; j < qkv.length; j++) {
          let s = 0;
          const query = qkv[pos], key = qkv[j];
          for (let d = offset; d < end; d++) s += query[d] * key[W + d];
          scores[j] = s * 0.25; // sqrt(16)
          top = Math.max(top, scores[j]);
        }
        let mass = 0;
        for (let j = 0; j < qkv.length; j++) {
          scores[j] = Math.exp(scores[j] - top);
          mass += scores[j];
        }
        for (let j = 0; j < qkv.length; j++) {
          const weight = scores[j] / mass, v = qkv[j];
          for (let d = offset; d < end; d++) values[d] += weight * v[2 * W + d];
        }
      }
      const z = linear(values, p.proj);
      for (let i = 0; i < W; i++) z[i] += x[i];
      const ff = mlp(normalize(z, p.ff.norm), p.ff);
      for (let i = 0; i < W; i++) z[i] += ff[i];
      return z;
    });
  }

  function predict(ft, core, asked) {
    if (core.length !== 20 || asked.length !== ITEMS || ft.blocks.length !== 3) {
      throw new Error("Incompatible FT dimensions");
    }
    let tokens = new Array(1 + core.length + ITEMS);
    for (let j = 0; j < core.length; j++) {
      const missing = core[j] === null ? 1 : 0;
      if (!missing && !Number.isFinite(core[j])) throw new Error("Invalid chart value");
      const value = missing ? 0 : (core[j] - ft.stat.mean[j]) / ft.stat.sd[j];
      const t = mlp([value, missing], ft.base);
      for (let i = 0; i < W; i++) {
        t[i] += ft.e0[j][i] + ft.w0[j][0][i] * value + ft.w0[j][1][i] * missing;
      }
      tokens[1 + j] = t;
    }
    let k = 0;
    for (let j = 0; j < ITEMS; j++) {
      // -1 means unasked. A null consumes one attempt and reveals missingness.
      const revealed = asked[j] !== -1;
      const refusal = revealed && asked[j] === null;
      const shown = revealed && !refusal ? asked[j] : 0;
      if (!Number.isFinite(shown) || shown < 0 || shown > 1) throw new Error("Invalid answer");
      if (revealed) k++;
      const token = mlp([shown, Number(revealed), Number(refusal), 1], ft.state);
      const domain = ft.domain[ft.domain_ids[j]];
      for (let i = 0; i < W; i++) token[i] += ft.item[j][i] + domain[i];
      tokens[21 + j] = token;
    }
    if (k > 3) throw new Error("Question budget exceeded");
    const initial = vector(W);
    for (let i = 0; i < W; i++) initial[i] = ft.cls[i] + ft.budget[k][i];
    tokens[0] = initial;
    for (const layer of ft.blocks) tokens = block(tokens, layer);
    const cls = normalize(tokens[0], ft.encoder_norm);
    const logits = Array.from(linear(cls, ft.risk));
    for (let j = 0; j < 2; j++) {
      let delta = ft.delta_b[k][j];
      for (let i = 0; i < W; i++) delta += ft.delta_w[k][j][i] * cls[i];
      logits[j] += delta;
    }
    const gains = new Array(ITEMS);
    const input = vector(3 * W);
    input.set(cls);
    for (let j = 0; j < ITEMS; j++) {
      const item = normalize(tokens[21 + j], ft.encoder_norm);
      input.set(item, W);
      for (let i = 0; i < W; i++) input[2 * W + i] = cls[i] * item[i];
      gains[j] = mlp(input, ft.policy)[0];
    }
    if (!logits.every(Number.isFinite) || !gains.every(Number.isFinite)) {
      throw new Error("Invalid FT result");
    }
    return {logits, gains};
  }

  window.FTPrivAFA = Object.freeze({predict});
})();
