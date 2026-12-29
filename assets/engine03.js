/* Fixed-path conformal assessment. The only requests are for two immutable same-origin files. */
(() => {
  "use strict";
  const assert = (ok, message = "Invalid model or input") => {
    if (!ok) throw new Error(message);
  };
  const sigmoid = z => z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z));
  const clip = (x, eps) => Math.min(1 - eps, Math.max(eps, x));
  const logit = x => Math.log(x / (1 - x));
  const labels = ["I", "B", "D"];
  const regions = ["GLOBAL","CHINA_CHARLS","USA_HRS","UK_ELSA","EUROPE_SHARE","KOREA_KLOSA","LATAM_MHAS"];
  function checkScope(region, profile) {
    assert(regions.includes(region) && profile && (region==="GLOBAL"
      ? profile.q_scope==="pooled_global_reference"
      : ["cohort_specific","pooled_intercept_shifted_reference_no_local_coverage_guarantee"].includes(profile.q_scope)),
      "Missing or invalid conformal reference");
  }
  const limit = logit(1-1e-7);
  let model, vectors, init;
  const local = location.protocol === "file:";

  async function loadLocal() {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.onload = resolve;
      script.onerror = reject;
      script.src = "./assets/offline_data.js";
      document.head.appendChild(script);
    });
    const files = window.__LOCAL_TRIAGE__;
    delete window.__LOCAL_TRIAGE__;
    return files;
  }
  async function resource(file) {
    const response = await fetch(file, {mode:"same-origin", credentials:"omit",
      redirect:"error", cache:"no-cache", referrerPolicy:"no-referrer"});
    assert(response.ok, "Static data unavailable");
    return response.json();
  }
  async function load() {
    const files = local ? await loadLocal() : await Promise.all([
      resource("./assets/model_bundle_v1.json"), resource("./assets/golden_synthetic_vectors.json")
    ]);
    const [bundle, tests] = files;
    assert(["SYNTHETIC_DEMO_PRE_RELEASE","VERIFIED_6COHORT_PARAMETER_RELEASE"].includes(bundle.bundle_mode));
    assert(Object.keys(bundle.regional_profiles).length===regions.length);
    for (const region of regions) {
      const pair = bundle.regional_profiles[region];
      assert(pair && Object.keys(pair).length===2);
      for (const engine of ["ft","cat"]) checkScope(region,pair[engine]);
    }
    const prefix = bundle.universal_nested_prefix_3;
    assert(prefix.length === 3 && new Set(prefix).size === 3 &&
      prefix.every(x => Number.isInteger(x) && x >= 0 && x < 15));
    assert(tests.source === "SYNTHETIC_RANDOM_ONLY" && tests.vectors.length === 32);
    vectors = tests.vectors;
    model = bundle;
    return model;
  }
  function ready() {
    if (!init) init = load();
    return init;
  }
  function evaluate(core, answers, options) {
    assert(model && core.length === 20 && core.every(x => x === null || Number.isFinite(x)));
    const k = answers.length;
    // A missing array slot is unasked. Only an explicit null can represent refusal.
    assert(Array.isArray(answers) && k <= 3 && Array.from(answers).every(
      x => x === null || (Number.isFinite(x) && x >= 0 && x <= 1)));
    const {engine, region} = options;
    const alpha = Number(options.alpha).toFixed(2), cost = Number(options.cost);
    assert(["ft","cat"].includes(engine) && ["0.10","0.05"].includes(alpha) && [0,.0025].includes(cost));
    const order = model.universal_nested_prefix_3, asked = Array(15).fill(-1);
    answers.forEach((answer, i) => { asked[order[i]] = answer; });
    const raw = engine === "ft" ? window.FTPrivAFA.predict(model.ft,core,asked)
      : window.CatBoostOblivious.predict(model.cat,core,asked,k);
    const params = model.calibration[engine], profile = model.regional_profiles[region][engine];
    checkScope(region,profile);
    const [d,b] = ["d","b"].map((head,j) => {
      const z = Math.max(-limit,Math.min(limit,raw.logits[j]));
      const global = sigmoid(params["a_"+head][k] + params["b_"+head][k] * z);
      return clip(sigmoid(logit(clip(global,1e-7)) + profile.delta_intercept[j]),1e-6);
    });
    const p = [(1-d)*(1-b),(1-d)*b,d], q = profile.q_regional[alpha];
    assert(p.every(Number.isFinite) && Math.abs(p.reduce((a,x)=>a+x,0)-1) < 1e-10);
    assert(q.every(x=>x>0 && x<=1) && q[2]>=.15);
    const set = labels.filter((_,i) => 1-p[i] <= q[i]);
    const gain = k===3 ? 0 : engine==="ft" ? raw.gains[order[k]] : raw.gain;
    const cutoff = profile.pB_cutoffs[String(options.quota)];
    assert(Number.isFinite(gain) && Number.isFinite(cutoff));
    let zone = "Amber";
    if (set.length===1 && set[0]==="I" && d<.85) zone = "Green";
    else if (set.length && !set.includes("I")) zone = "Red-" + set.join("");
    if (zone==="Amber" && (k===3 || (!(engine==="cat" && cost===0) && gain<=cost))) zone = "Terminal-Amber";
    return {p, q_scope:profile.q_scope, gain, gains:raw.gains || null, zone, set, stop:zone!=="Amber", priority:p[1]>=cutoff, cutoff, k};
  }
  async function selftest() {
    await ready();
    let passed=0, maxError=0;
    for (const item of vectors) {
      for (const engine of ["ft","cat"]) {
        let first = 3;
        for (let k=0;k<4;k++) {
          const got = evaluate(item.core,item.answers.slice(0,k),{...item.options,engine});
          const ref = item[engine].steps[k];
          const err = Math.max(...got.p.map((p,i) => Math.abs(p-ref.p[i])));
          maxError = Math.max(maxError,err);
          if (got.stop) first=Math.min(k,first);
          assert(got.q_scope===item[engine].q_scope && err < (engine==="ft" ? 1e-5 : 1e-6) && got.zone===ref.zone &&
            got.set.join("")===ref.set.join("") && got.stop===ref.stop && got.priority===ref.priority,
            "Self-test failed at vector " + (passed+1) + ", " + engine + ", step " + k);
        }
        assert(first===item[engine].stop_at, "Early stopping mismatch");
      }
      passed++;
      if (passed%4===0) await new Promise(resolve=>setTimeout(resolve,0));
    }
    return {passed,total:vectors.length,maxError};
  }
  window.TriageEngine = Object.freeze({ready,evaluate,selftest});
})();
