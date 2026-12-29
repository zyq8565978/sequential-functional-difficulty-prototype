# Sequential Functional-Difficulty Risk Assessment Prototype

**Research Decision-Support Prototype.** An orange `Synthetic Parameter Mode` banner indicates pre-release synthetic weights. In a verified six-cohort parameter release, the web engine executes unified six-cohort refitted parameters with a common three-item prefix and cohort reference profiles, distinct from the six leave-one-cohort-out (LOCO) evaluation models reported in the study.

The predicted endpoint is **newly reported difficulty with medication management, managing money, or shopping at the next scheduled assessment**. The three mutually exclusive states are continued independence across all three activities (`I`), newly reported difficulty in at least one activity (`B`), and death prior to that scheduled assessment (`D`).

## Operation & Target Population

1. Open **index.html** directly in any modern desktop or mobile browser. No build toolchain, package manager, external network connection, or server backend is required.
2. Select one of the three illustrative clinical vignettes or enter a custom baseline profile (`Tier 0`). The target validation population requires age 45–100 years, at least two diagnosed chronic conditions, self-response without a proxy respondent, and baseline independence across medication management, finances, and shopping.
3. Evaluate the baseline profile at `Step 0`, then proceed sequentially along the validated three-item prefix (`FT-PrivAFA` primary transformer or `CatBoost` nested prefix comparator). Declined verbal items are recorded as attempted missing responses and consume one sequential step.
4. Sequential inquiry stops early when the class-conditional conformal prediction set narrows to `{I}` (`Low Priority · Green`, with mortality safeguard) or excludes `I` (`Elevated Priority · Red`). When early stopping occurs prior to Item 3, the **Counterfactual comparison** option allows inspection of the unstopped three-item probability trajectory alongside the primary stopped decision.

## Visual Views & Cohort Reference Profiles

- **100-Person Array & Trajectory** — Pairs a Cambridge Winton-style `10 × 10` cohort frequency pictograph with the stepwise `P(B)` trajectory and `{I, B, D}` conformal set membership matrix.
- **Stepwise Numerical Ledger** — Displays a three-line academic ledger of `P(I)`, `P(B)`, `P(D)`, conformal sets, and stopping status at each step.
- **Clinical Review & Note** — Provides structured functional and support review items alongside a formatted plain-text clinical summary for documentation.

**Six-cohort reference (HRS/ELSA/SHARE/CHARLS/KLoSA/MHAS)** uses the pooled calibration reference. Individual cohort profiles (**CHARLS**, **HRS**, **ELSA**, **SHARE**, **Korea cohort reference · KLoSA**, and **Mexico cohort reference · MHAS**) reflect their respective longitudinal study cohorts rather than national population norms. Where cohort-specific class support is below 25 household representatives, intercept-adjusted pooled quantiles are computed on the shifted probability scale (`pooled_intercept_shifted_reference_no_local_coverage_guarantee`), without an automatic local finite-sample path coverage guarantee.

## Blinded Peer Review, Parity Verification & Privacy

- Append **?anon=1** to display **Anonymous Peer-Review Demonstration Copy** and strip external links.
- Append **?selftest=1** (or **?anon=1&selftest=1**) to execute the in-browser deterministic 32-vector numerical parity check across both engines and all four steps (`Step 0` to `Step 3`).
- All calculations run locally in browser memory under a strict zero-egress Content-Security-Policy (`default-src 'none'`). No clinical entries are transmitted or stored, and the parameter bundle contains mathematical weights only.
