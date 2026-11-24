from typing import List, Dict
from ..models.schemas import CryptoAsset, RiskLevel, RiskAssessment


EXPOSURE_WEIGHTS = {
    "internet-facing": 1.0,
    "certificate": 0.9,
    "vpn-config": 0.8,
    "ssh-config": 0.7,
    "ipsec-config": 0.8,
    "code": 0.6,
    "firmware": 0.5,
    "internal": 0.3,
    "unknown": 0.5,
}

ALGORITHM_SEVERITY = {
    "RSA": 1.0,
    "RSA-2048": 1.0,
    "RSA-4096": 0.9,
    "ECDSA": 1.0,
    "ECDH": 1.0,
    "DSA": 1.0,
    "DH": 1.0,
    "DES": 1.0,
    "3DES": 0.95,
    "AES-128": 0.6,
    "AES-128-CBC": 0.6,
    "AES-128-GCM": 0.6,
    "MD5": 0.8,
    "SHA-1": 0.7,
    "SHA-256": 0.4,
    "AES-256": 0.1,
    "AES-256-CBC": 0.1,
    "AES-256-GCM": 0.1,
    "SHA-384": 0.1,
    "SHA-512": 0.1,
    "ChaCha20": 0.1,
    "ChaCha20-Poly1305": 0.1,
    "Ed25519": 0.1,
    "X25519": 0.1,
}


def calculate_risk_score(asset: CryptoAsset) -> float:
    algo_severity = ALGORITHM_SEVERITY.get(asset.algorithm, 0.5)
    exposure_weight = EXPOSURE_WEIGHTS.get(asset.exposure or "unknown", 0.5)

    base_score = algo_severity * exposure_weight

    if asset.key_size:
        if asset.key_size < 128:
            base_score *= 1.2
        elif asset.key_size < 256:
            base_score *= 1.1
        elif asset.key_size >= 256:
            base_score *= 0.9

    return min(base_score, 1.0)


def assess_risk(asset: CryptoAsset) -> RiskAssessment:
    risk_score = calculate_risk_score(asset)

    if risk_score >= 0.7:
        risk_level = RiskLevel.CRITICAL
        impact = "HIGH — Quantum computer could break this completely"
        confidence = 0.95
    elif risk_score >= 0.4:
        risk_level = RiskLevel.WARNING
        impact = "MEDIUM — Quantum attacks reduce effective security significantly"
        confidence = 0.85
    elif risk_score >= 0.1:
        risk_level = RiskLevel.SAFE
        impact = "LOW — Quantum-resistant or quantum-safe algorithm"
        confidence = 0.9
    else:
        risk_level = RiskLevel.UNKNOWN
        impact = "UNKNOWN — Insufficient information to assess"
        confidence = 0.3

    quantum_threat = asset.quantum_risk or "No quantum threat identified"

    return RiskAssessment(
        asset_id=asset.id,
        algorithm=asset.algorithm,
        risk_level=risk_level,
        quantum_threat=quantum_threat,
        impact=impact,
        recommendation=_get_recommendation(asset),
        confidence=confidence,
    )


def assess_all_assets(assets: List[CryptoAsset]) -> List[RiskAssessment]:
    return [assess_risk(asset) for asset in assets]


def get_risk_summary(assets: List[CryptoAsset]) -> Dict:
    risk_counts = {"critical": 0, "warning": 0, "safe": 0, "unknown": 0}

    for asset in assets:
        assessment = assess_risk(asset)
        risk_counts[assessment.risk_level.value] += 1

    total = len(assets) or 1
    return {
        "total_assets": len(assets),
        "risk_counts": risk_counts,
        "risk_percentages": {
            level: round(count / total * 100, 1)
            for level, count in risk_counts.items()
        },
        "risk_score": round(
            sum(calculate_risk_score(a) for a in assets) / total, 2
        ) if assets else 0,
    }


def _get_recommendation(asset: CryptoAsset) -> str:
    algo = asset.algorithm.upper()

    if "RSA" in algo or "DSA" in algo:
        return "Replace with ML-KEM-768 (Kyber) for key exchange, ML-DSA-65 (Dilithium) for signatures"
    if "ECDSA" in algo or "ECDH" in algo or "ECC" in algo:
        return "Replace with ML-KEM-768 (Kyber) for key exchange, ML-DSA-65 (Dilithium) for signatures"
    if "DH" in algo:
        return "Replace with ML-KEM-768 (Kyber) hybrid key exchange"
    if algo in ["AES-128", "AES-128-CBC", "AES-128-GCM"]:
        return "Upgrade to AES-256 or use hybrid classical+PQC encryption"
    if algo in ["DES", "3DES"]:
        return "Replace with AES-256-GCM or ChaCha20-Poly1305"
    if "MD5" in algo:
        return "Replace with SHA-256 or SHA-384"
    if "SHA-1" in algo:
        return "Replace with SHA-256 or SHA-384"
    if "SHA-256" in algo:
        return "Consider upgrading to SHA-384 for long-term security"
    if algo in ["AES-256", "AES-256-CBC", "AES-256-GCM", "SHA-384", "SHA-512",
                "CHACHA20", "CHACHA20-POLY1305", "ED25519", "X25519"]:
        return "Quantum-safe — no immediate action required"

    return "Assess algorithm against NIST PQC standards"
