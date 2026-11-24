from typing import List, Dict
from ..models.schemas import CryptoAsset, RiskLevel, MigrationRecommendation
from .risk_engine import classify_algorithm


ALGORITHM_REPLACEMENTS = {
    "RSA": {
        "key_exchange": "Hybrid X25519 + ML-KEM-768",
        "signatures": "ML-DSA-65 (Dilithium3)",
        "high_assurance": "SLH-DSA (SPHINCS+)",
        "phase": 2,
        "effort": "Medium",
    },
    "RSA-2048": {
        "key_exchange": "Hybrid X25519 + ML-KEM-768",
        "signatures": "ML-DSA-65 (Dilithium3)",
        "high_assurance": "SLH-DSA (SPHINCS+)",
        "phase": 2,
        "effort": "Medium",
    },
    "RSA-4096": {
        "key_exchange": "Hybrid X25519 + ML-KEM-1024",
        "signatures": "ML-DSA-87 (Dilithium5)",
        "high_assurance": "SLH-DSA (SPHINCS+)",
        "phase": 3,
        "effort": "High",
    },
    "ECDSA": {
        "signatures": "ML-DSA-65 (Dilithium3)",
        "high_assurance": "SLH-DSA (SPHINCS+)",
        "phase": 2,
        "effort": "Medium",
    },
    "ECDH": {
        "key_exchange": "Hybrid X25519 + ML-KEM-768",
        "phase": 2,
        "effort": "Medium",
    },
    "DH": {
        "key_exchange": "Hybrid X25519 + ML-KEM-768",
        "phase": 2,
        "effort": "Medium",
    },
    "DSA": {
        "signatures": "ML-DSA-65 (Dilithium3)",
        "phase": 2,
        "effort": "Medium",
    },
    "AES-128": {
        "encryption": "AES-256-GCM or Hybrid AES-256 + ML-KEM",
        "phase": 1,
        "effort": "Low",
    },
    "AES-128-CBC": {
        "encryption": "AES-256-GCM (authenticated encryption)",
        "phase": 1,
        "effort": "Low",
    },
    "AES-128-GCM": {
        "encryption": "AES-256-GCM",
        "phase": 1,
        "effort": "Low",
    },
    "DES": {
        "encryption": "AES-256-GCM",
        "phase": 1,
        "effort": "Low",
    },
    "3DES": {
        "encryption": "AES-256-GCM",
        "phase": 1,
        "effort": "Low",
    },
    "MD5": {
        "hashing": "SHA-256 or SHA-384",
        "phase": 1,
        "effort": "Low",
    },
    "SHA-1": {
        "hashing": "SHA-256 or SHA-384",
        "phase": 1,
        "effort": "Low",
    },
    "SHA-256": {
        "hashing": "SHA-384 (for long-term security)",
        "phase": 3,
        "effort": "Low",
    },
}


def generate_recommendation(asset: CryptoAsset) -> MigrationRecommendation:
    algo = asset.algorithm.upper()
    replacement_info = ALGORITHM_REPLACEMENTS.get(algo, {})

    if not replacement_info:
        replacement_info = _fuzzy_match_replacement(algo)

    recommended = "Assess against NIST PQC standards"
    hybrid = None

    usage = (asset.description or "").lower()
    if algo in {"RSA", "RSA-2048", "RSA-4096"} and "signature" in usage:
        recommended = "ML-DSA-65 (FIPS 204)"
        hybrid = "SLH-DSA (FIPS 205) for hash-based alternative"
    elif algo in {"ECDSA", "ED25519", "DSA"}:
        recommended = "ML-DSA-65 (FIPS 204)"
        hybrid = "SLH-DSA (FIPS 205) for hash-based alternative"
    elif algo in {"X25519", "ECDH", "DH"} or (algo.startswith("RSA") and "key_agreement" in usage):
        recommended = "ML-KEM-768 (FIPS 203); deploy hybrid during transition"
        hybrid = "X25519 + ML-KEM-768 hybrid (transition only)"
    elif "key_exchange" in replacement_info:
        recommended = replacement_info["key_exchange"]
        hybrid = replacement_info["key_exchange"]
    elif "signatures" in replacement_info:
        recommended = replacement_info["signatures"]
        hybrid = replacement_info.get("high_assurance")
    elif "encryption" in replacement_info:
        recommended = replacement_info["encryption"]
    elif "hashing" in replacement_info:
        recommended = replacement_info["hashing"]

    phase = replacement_info.get("phase", 2)
    effort = replacement_info.get("effort", "Medium")

    assessed_level = classify_algorithm(asset.algorithm)
    if assessed_level == RiskLevel.CRITICAL:
        priority = "HIGH"
    elif assessed_level == RiskLevel.WARNING:
        priority = "MEDIUM"
    else:
        priority = "LOW"

    return MigrationRecommendation(
        asset_id=asset.id,
        current_algorithm=asset.algorithm,
        recommended_algorithm=recommended,
        hybrid_option=hybrid,
        priority=priority,
        phase=phase,
        effort=effort,
        description=f"Migrate {asset.algorithm} to {recommended} in Phase {phase}",
    )


def generate_all_recommendations(assets: List[CryptoAsset]) -> List[MigrationRecommendation]:
    recommendations = []
    for asset in assets:
        rec = generate_recommendation(asset)
        if rec.current_algorithm not in ["AES-256", "AES-256-CBC", "AES-256-GCM",
                                          "SHA-384", "SHA-512", "ChaCha20",
                                          "ChaCha20-Poly1305"]:
            recommendations.append(rec)
    return sorted(recommendations, key=lambda x: (-{"HIGH": 3, "MEDIUM": 2, "LOW": 1}.get(x.priority, 0), x.phase))


def get_migration_roadmap(recommendations: List[MigrationRecommendation]) -> Dict:
    phases = {1: [], 2: [], 3: [], 4: []}
    for rec in recommendations:
        phases.setdefault(rec.phase, []).append(rec)

    return {
        "phases": {
            str(phase): {
                "name": _phase_name(phase),
                "tasks": len(recs),
                "high_priority": sum(1 for r in recs if r.priority == "HIGH"),
                "recommendations": [r.model_dump() for r in recs],
            }
            for phase, recs in sorted(phases.items())
        },
        "total_migrations": len(recommendations),
        "estimated_timeline": _estimate_timeline(recommendations),
    }


def generate_rollback_plan(recommendation: MigrationRecommendation) -> Dict:
    return {
        "asset_id": recommendation.asset_id,
        "migration": f"{recommendation.current_algorithm} → {recommendation.recommended_algorithm}",
        "steps": [
            {
                "step": 1,
                "action": "Backup current configuration",
                "description": f"Create backup of current {recommendation.current_algorithm} configuration",
                "command": "sha256sum <config-file> > backup_checksum.txt",
            },
            {
                "step": 2,
                "action": "Create canary deployment",
                "description": "Deploy PQC configuration to 5% of traffic first",
                "command": "Apply configuration to staging environment",
            },
            {
                "step": 3,
                "action": "Monitor handshake success rate",
                "description": "Watch for connection failures or latency spikes",
                "command": "Monitor TLS handshake metrics for 24 hours",
            },
            {
                "step": 4,
                "action": "Gradual rollout",
                "description": "Increase traffic to PQC configuration: 25% → 50% → 100%",
                "command": "Progressive traffic shifting over 1 week",
            },
            {
                "step": 5,
                "action": "Verification",
                "description": "Verify all connections using PQC algorithms successfully",
                "command": "Run full connectivity test suite",
            },
        ],
        "rollback_triggers": [
            "Handshake failure rate > 1%",
            "Latency increase > 50ms",
            "Connection timeout rate > 0.1%",
        ],
        "rollback_command": "Revert to previous configuration backup",
        "estimated_duration": "1-2 weeks",
    }


def _fuzzy_match_replacement(algo: str) -> Dict:
    if "RSA" in algo:
        return ALGORITHM_REPLACEMENTS["RSA"]
    if "ECDSA" in algo or "EC" in algo:
        return ALGORITHM_REPLACEMENTS["ECDSA"]
    if "DH" in algo and "EC" not in algo:
        return ALGORITHM_REPLACEMENTS["DH"]
    if "AES" in algo and "128" in algo:
        return ALGORITHM_REPLACEMENTS["AES-128"]
    if "AES" in algo and "256" in algo:
        return {}
    if "SHA" in algo and "1" in algo:
        return ALGORITHM_REPLACEMENTS["SHA-1"]
    return {}


def _phase_name(phase: int) -> str:
    names = {
        1: "Inventory & Crypto-Agility Readiness",
        2: "Hybrid Deployment (Classical + PQC)",
        3: "Full PQC Migration for Critical Assets",
        4: "Decommission Classical Algorithms",
    }
    return names.get(phase, f"Phase {phase}")


def _estimate_timeline(recommendations: List[MigrationRecommendation]) -> str:
    if not recommendations:
        return "No migrations needed"
    high_count = sum(1 for r in recommendations if r.priority == "HIGH")
    medium_count = sum(1 for r in recommendations if r.priority == "MEDIUM")
    weeks = high_count * 2 + medium_count * 1
    return f"Estimated {weeks} weeks for complete migration"
