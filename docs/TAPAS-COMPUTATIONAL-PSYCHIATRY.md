# TAPAS Computational Psychiatry — KedaiCerita integration

## Scope
This integration uses TAPAS as a scientific reference for computational psychiatry concepts. It does not vendor, copy, or claim to reproduce TAPAS source code. The first release adds a local-only educational demonstrator for volatility-aware belief updating.

## Scientific references
- TAPAS overview and software collection: https://github.com/ComputationalPsychiatry
- TAPAS original repository (archived; GPL-3.0; MATLAB/Python toolbox): https://github.com/translationalneuromodeling/tapas
- Translational Neuromodeling Unit TAPAS page: https://www.tnu.ethz.ch/de/software/tapas
- PyHGF documentation: https://computationalpsychiatry.github.io/pyhgf/
- HGF Toolbox (MIT-licensed package; see upstream LICENSE): https://github.com/ComputationalPsychiatry/hgf-toolbox
- Frässle et al. (2021), “TAPAS: An Open-Source Software Package for Translational Neuromodeling and Computational Psychiatry”, Frontiers in Psychiatry 12:680811. https://doi.org/10.3389/fpsyt.2021.680811

## Implemented in this release
- Synthetic binary-outcome scenarios (stable, reversal, volatile).
- User-entered binary sequences limited to 1–200 values.
- Transparent volatility-aware belief-update demonstration.
- Descriptive prediction error, surprise, Brier score, and a volatility proxy.
- Explicit local JSON export initiated by the user.
- PWA shell precache and regression coverage.

## Important methodological boundary
The current browser model is an independently written teaching surrogate. It is **not** the Hierarchical Gaussian Filter, does not implement TAPAS model inversion, does not estimate HGF parameters, and is not numerically equivalent to TAPAS or PyHGF. Its “volatility proxy” is an exponentially smoothed absolute prediction error, not a latent volatility posterior. Do not call it an HGF implementation.

## Clinical and privacy boundaries
- No patient/client records, identity, symptom responses, treatment data, or clinical history are accepted.
- No network requests, AI provider calls, Cloudflare Worker/KV writes, cookies, or automatic persistence are used.
- Export is explicit and local to the user's device.
- Outputs are educational and descriptive only. They must not be used for screening, diagnosis, risk stratification, prognosis, treatment selection, or treatment-response prediction.
- Any future clinical research module requires a separate protocol, validated task/model implementation, appropriate licensing, ethics review, population-specific validation, uncertainty calibration, security/privacy review, and human governance before deployment.

## Future engineering roadmap
1. Evaluate whether a dedicated Python/PyHGF service is warranted; do not bundle research code into the Worker by default.
2. If a faithful HGF implementation is pursued, use upstream documentation and package APIs, record exact version/commit and license, and create independent numerical reference fixtures.
3. Keep synthetic research tasks separate from clinical patient records and the existing Cognitive Lab.
4. Require reproducibility tests, parameter-recovery tests, simulation-based calibration, model-misspecification tests, and independent scientific review before any clinical interpretation is considered.
