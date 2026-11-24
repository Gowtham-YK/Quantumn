# QuantumSafe synthetic evaluation set

This intentionally small, labelled fixture is for functional demonstrations, not a statistically representative benchmark.

| File | Expected detections |
|---|---|
| vulnerable/rsa_signing.py | RSA |
| vulnerable/ecdsa_signing.py | ECDSA |
| vulnerable/x25519_exchange.py | X25519 |
| vulnerable/ed25519_signing.py | Ed25519 |
| vulnerable/legacy_hashes.py | MD5, SHA-1 |
| clean/modern_hashing.py | SHA-256 (safe inventory) |
| clean/application_logic.py | No cryptographic detection |
