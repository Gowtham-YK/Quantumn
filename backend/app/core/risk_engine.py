from typing import List, Dict
from ..models.schemas import CryptoAsset, RiskLevel, RiskAssessment

# Quantum classification is based on the algorithm family, not exposure weighting.
# Exposure affects the aggregate score only; it must never turn a Shor-vulnerable
# public-key algorithm into a "safe" asset.
SHOR_VULNERABLE = {"RSA", "RSA-2048", "RSA-3072", "RSA-4096", "ECDSA", "ECDH", "ECC", "ED25519", "X25519", "DSA", "DH", "DIFFIE-HELLMAN"}
CLASSICALLY_WEAK = {"MD5", "SHA-1", "DES", "3DES", "AES-128", "AES-128-CBC", "AES-128-GCM"}
QUANTUM_RESILIENT = {"AES-256", "AES-256-CBC", "AES-256-GCM", "SHA-256", "SHA-384", "SHA-512", "CHACHA20", "CHACHA20-POLY1305", "ML-KEM-512", "ML-KEM-768", "ML-KEM-1024", "ML-DSA-44", "ML-DSA-65", "ML-DSA-87", "SLH-DSA"}
EXPOSURE_WEIGHTS = {"internet-facing": 1.0, "certificate": 0.9, "vpn-config": 0.8, "ssh-config": 0.7, "ipsec-config": 0.8, "code": 0.6, "firmware": 0.5, "internal": 0.3, "unknown": 0.5}

def _family(algo: str) -> str:
    return algo.upper().replace("_", "-").strip()

def classify_algorithm(algorithm: str) -> RiskLevel:
    algo = _family(algorithm)
    if algo in SHOR_VULNERABLE or any(x in algo for x in ("RSA", "ECDSA", "ECDH", "ED25519", "X25519")):
        return RiskLevel.CRITICAL
    if algo in CLASSICALLY_WEAK or (algo.startswith("AES-128")):
        return RiskLevel.WARNING
    if algo in QUANTUM_RESILIENT or algo.startswith(("ML-KEM", "ML-DSA", "SLH-DSA")):
        return RiskLevel.SAFE
    return RiskLevel.UNKNOWN

def calculate_risk_score(asset: CryptoAsset) -> float:
    level = classify_algorithm(asset.algorithm)
    base = {RiskLevel.CRITICAL: 1.0, RiskLevel.WARNING: 0.55, RiskLevel.SAFE: 0.08, RiskLevel.UNKNOWN: 0.3}[level]
    exposure = EXPOSURE_WEIGHTS.get((asset.exposure or "unknown").lower(), 0.5)
    return round(min(base * (0.7 + 0.3 * exposure), 1.0), 3)

def _get_recommendation(asset: CryptoAsset) -> str:
    algo = _family(asset.algorithm)
    if algo in {"RSA", "RSA-2048", "RSA-3072", "RSA-4096", "ECDSA", "ED25519", "DSA"}:
        return "Migrate digital signatures to ML-DSA (FIPS 204); consider SLH-DSA (FIPS 205) where hash-based signatures are required"
    if algo in {"ECDH", "X25519", "DH", "DIFFIE-HELLMAN"}:
        return "Migrate key establishment to ML-KEM (FIPS 203); use an approved hybrid deployment during transition"
    if algo in {"MD5", "SHA-1"}:
        return "Replace with SHA-256 or SHA-384; these are classical collision-weakness findings, not Shor-breakable public-key crypto"
    if algo in {"DES", "3DES"}:
        return "Replace with authenticated encryption such as AES-256-GCM"
    if algo.startswith("AES-128"):
        return "Prefer AES-256-GCM for a stronger long-term symmetric security margin"
    if classify_algorithm(algo) == RiskLevel.SAFE:
        return "No immediate quantum migration required; retain crypto-agility and monitor standards guidance"
    return "Identify the algorithm and its use before selecting a NIST-approved migration"

def assess_risk(asset: CryptoAsset) -> RiskAssessment:
    level = classify_algorithm(asset.algorithm)
    impact = {
        RiskLevel.CRITICAL: "HIGH — Shor-vulnerable public-key cryptography; migrate before a cryptographically relevant quantum computer exists",
        RiskLevel.WARNING: "MEDIUM — classical weakness or reduced symmetric security margin; prioritize replacement based on use and exposure",
        RiskLevel.SAFE: "LOW — no immediate quantum migration indicated for this algorithm family",
        RiskLevel.UNKNOWN: "UNKNOWN — insufficient algorithm context to assess",
    }[level]
    threat = asset.quantum_risk or {
        RiskLevel.CRITICAL: "Shor's algorithm threatens this public-key algorithm family.",
        RiskLevel.WARNING: "Classical weakness or Grover-related security-margin concern; not a Shor-broken public-key algorithm.",
        RiskLevel.SAFE: "No immediate quantum migration indicated for this algorithm family.",
        RiskLevel.UNKNOWN: "Algorithm requires manual review.",
    }[level]
    return RiskAssessment(asset_id=asset.id, algorithm=asset.algorithm, risk_level=level, quantum_threat=threat, impact=impact, recommendation=_get_recommendation(asset), confidence=0.95 if level != RiskLevel.UNKNOWN else 0.3)

def assess_all_assets(assets: List[CryptoAsset]) -> List[RiskAssessment]:
    return [assess_risk(a) for a in assets]

def get_risk_summary(assets: List[CryptoAsset]) -> Dict:
    counts = {"critical": 0, "warning": 0, "safe": 0, "unknown": 0}
    scores = []
    for asset in assets:
        assessment = assess_risk(asset)
        counts[assessment.risk_level.value] += 1
        scores.append(calculate_risk_score(asset))
    total = len(assets)
    return {"total_assets": total, "risk_counts": counts, "risk_percentages": {k: round(v / total * 100, 1) if total else 0 for k, v in counts.items()}, "risk_score": round(sum(scores) / total, 2) if total else 0}
