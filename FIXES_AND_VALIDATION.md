# QuantumSafe fixes and validation

## Changes in this build

- Unified quantum-risk classification between risk assessments, inventory serialization, heatmap, and CBOM export.
- RSA, ECDSA, ECDH, finite-field DH, DSA, Ed25519, and X25519 are classified as Shor-vulnerable public-key algorithms.
- AES-128 and legacy MD5/SHA-1/DES/3DES are warnings for reduced security margin or classical weaknesses; they are not incorrectly described as Shor-broken public-key cryptography.
- AES-256 and SHA-256/384/512 are not placed in the weakened bucket by default. SHA-256 is not treated as a Grover-halved algorithm in this dashboard classification.
- Python scanner now emits one inventory item per algorithm per source file, retaining matched line numbers and evidence to avoid duplicate rows caused by overlapping patterns.
- Migration recommendations now include Ed25519 and X25519 and select ML-DSA for signatures or ML-KEM for key establishment. Priority is derived from the same central risk classifier.
- Migration phase cards display actual recommendation counts and proportional task bars instead of hard-coded completion percentages. Select a phase card to see its tasks.
- Benchmark page explicitly labels its embedded figures as illustrative reference values, not local measurements. The previous unsupported liboqs measurement claim and fixed hybrid-overhead claim were removed.
- Inventory and CBOM exports use the central risk classification so their labels agree with the risk dashboard.

## Validation performed

Using `sample_data/quantumsafe_synthetic`:

- 7 unique algorithm/file findings detected.
- 4 critical Shor-vulnerable public-key findings: RSA, ECDSA, Ed25519, X25519.
- 2 warnings: MD5 and SHA-1.
- 1 safe classification: SHA-256.
- 7 migration recommendations: 2 in Phase 1, 4 in Phase 2, 1 in Phase 3, 0 in Phase 4.
- Python source compilation passed.
- FastAPI TestClient checks passed for root, ZIP upload, inventory, risk summary, risk assessments, migration roadmap, recommendations, and benchmarks.

## Important limitations

- Benchmark values remain illustrative demo data. To publish performance claims, run reproducible measurements with named libraries/versions, hardware, compiler settings, parameter sets, sample counts, and statistical summaries.
- The scanner is static-analysis assistance, not a proof of absence. Dynamic imports, wrappers, aliases, generated code, and unsupported languages may be missed. Findings require human review.
- Inventory and scan history are in-memory and reset when the backend restarts.
- The ZIP scanner reads source files and does not execute uploaded code.
- The React production build was not run in this environment because frontend dependencies are intentionally not bundled. Run `npm install` and `npm run build` locally.
