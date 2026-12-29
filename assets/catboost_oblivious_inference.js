/* Pipeline D. Each tree uses low-to-high split bits and a single leaf lookup. */
(function (global) {
  "use strict";

  function quantize(x) {
    return Math.fround(Math.floor(x * 10000 + 0.5) / 10000);
  }

  function design(stat, core, asked, step) {
    if (core.length !== 20 || asked.length !== 15 ||
        !Number.isInteger(step) || step < 0 || step > 3) {
      throw new RangeError("Invalid chart or question dimensions");
    }
    const x = new Float32Array(100);
    for (let j = 0; j < 20; j++) {
      const absent = core[j] === null || Number.isNaN(core[j]);
      const value = absent ? stat.fill[j] : core[j];
      if (!Number.isFinite(value) || !(stat.sd[j] > 0)) {
        throw new RangeError("Invalid chart value");
      }
      x[j] = quantize((value - stat.mean[j]) / stat.sd[j]);
      x[20 + j] = absent ? 1 : 0;
    }
    let attempts = 0;
    for (let j = 0; j < 15; j++) {
      x[85 + j] = 1;
      if (asked[j] === -1) continue;
      attempts++;
      x[55 + j] = 1;
      const q = asked[j];
      if (q === null || Number.isNaN(q)) {
        x[70 + j] = 1;
      } else {
        if (!Number.isFinite(q) || q < 0 || q > 1) throw new RangeError("Invalid answer");
        x[40 + j] = quantize(q);
      }
    }
    if (attempts !== step) throw new RangeError("Question state mismatch");
    return x;
  }

  function rawScore(trees, x) {
    let raw = 0;
    for (const tree of trees) {
      let index = 0;
      for (let level = 0; level < tree.features.length; level++) {
        if (x[tree.features[level]] > Math.fround(tree.borders[level])) index |= 1 << level;
      }
      raw += tree.leaves[index] * tree.scale + tree.bias;
    }
    if (!Number.isFinite(raw)) throw new RangeError("Invalid tree score");
    return raw;
  }

  function predict(cat, core, asked, step) {
    const x = design(cat.stat, core, asked, step);
    return {
      logits: cat.risk[step].map(function (trees) { return rawScore(trees, x); }),
      gain: step < 3 ? rawScore(cat.gain[step], x) : 0
    };
  }

  global.CatBoostOblivious = Object.freeze({ predict: predict });
})(window);
