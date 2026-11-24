import re
from pathlib import Path
from typing import List
from ..models.schemas import CryptoAsset, AssetType, RiskLevel


VPN_ALGO_PATTERNS = {
    "AES-128-CBC": {
        "patterns": [r'\bAES-128-CBC\b', r'\bcipher\s+AES-128-CBC\b', r'AES-128.*CBC'],
        "risk": RiskLevel.WARNING,
        "threat": "Grover's algorithm weakens AES-128 to 64-bit effective security",
    },
    "AES-128-GCM": {
        "patterns": [r'\bAES-128-GCM\b', r'\bcipher\s+AES-128-GCM\b'],
        "risk": RiskLevel.WARNING,
        "threat": "Grover's algorithm weakens AES-128 to 64-bit effective security",
    },
    "AES-256-CBC": {
        "patterns": [r'\bAES-256-CBC\b', r'\bcipher\s+AES-256-CBC\b'],
        "risk": RiskLevel.SAFE,
        "threat": None,
    },
    "AES-256-GCM": {
        "patterns": [r'\bAES-256-GCM\b', r'\bcipher\s+AES-256-GCM\b'],
        "risk": RiskLevel.SAFE,
        "threat": None,
    },
    "RSA": {
        "patterns": [r'\bRSA\b.*\bkey\b', r'\brsa\s+auth\b', r'RSAEnc'],
        "risk": RiskLevel.CRITICAL,
        "threat": "RSA key exchange — broken by Shor's algorithm",
    },
    "ECDH": {
        "patterns": [r'\bECDH\b', r'\becdh\b', r'ec-group.*secp'],
        "risk": RiskLevel.CRITICAL,
        "threat": "ECDH key exchange — broken by Shor's algorithm",
    },
    "DH": {
        "patterns": [r'\bdh-group\s+\d+\b', r'\bdhparams\b', r'\bDiffieHellman\b', r'dh\s+group'],
        "risk": RiskLevel.CRITICAL,
        "threat": "DH key exchange — broken by Shor's algorithm",
    },
    "SHA-1": {
        "patterns": [r'\bSHA1\b', r'\bsha1\b', r'\bauth\s+sha1\b'],
        "risk": RiskLevel.WARNING,
        "threat": "SHA-1 weakened by Grover's, collision attacks exist",
    },
    "SHA-256": {
        "patterns": [r'\bSHA256\b', r'\bsha256\b', r'\bauth\s+sha256\b'],
        "risk": RiskLevel.WARNING,
        "threat": "SHA-256 reduced to 128-bit by Grover's",
    },
    "3DES": {
        "patterns": [r'\b3DES\b', r'\bDES-EDE3\b', r'\btriple.des\b'],
        "risk": RiskLevel.CRITICAL,
        "threat": "3DES broken classically and by quantum attacks",
    },
    "Blowfish": {
        "patterns": [r'\bBlowfish\b', r'\bblowfish\b'],
        "risk": RiskLevel.WARNING,
        "threat": "Blowfish uses 64-bit block — vulnerable to birthday attacks",
    },
    "ChaCha20": {
        "patterns": [r'\bChaCha20\b', r'\bchacha20\b'],
        "risk": RiskLevel.SAFE,
        "threat": None,
    },
}


def scan_vpn_config(file_path: Path) -> List[CryptoAsset]:
    assets = []
    try:
        content = file_path.read_text(encoding='utf-8', errors='ignore')
    except Exception:
        return assets

    for algo_name, info in VPN_ALGO_PATTERNS.items():
        for pattern in info["patterns"]:
            if re.search(pattern, content, re.IGNORECASE):
                assets.append(CryptoAsset(
                    name=f"{algo_name} in {file_path.name}",
                    type=AssetType.VPN,
                    algorithm=algo_name,
                    location=str(file_path),
                    risk_level=info["risk"],
                    quantum_risk=info["threat"],
                    exposure="vpn-config",
                    description=f"Found {algo_name} in VPN configuration",
                ))
                break

    return assets


def scan_ssh_config(file_path: Path) -> List[CryptoAsset]:
    assets = []
    try:
        content = file_path.read_text(encoding='utf-8', errors='ignore')
    except Exception:
        return assets

    ssh_patterns = {
        "Ciphers": [
            (r'\bCiphers\s+(.+)', {
                "aes128-cbc": ("AES-128-CBC", RiskLevel.WARNING, "Grover's weakens AES-128"),
                "aes128-ctr": ("AES-128-CTR", RiskLevel.WARNING, "Grover's weakens AES-128"),
                "aes128-gcm": ("AES-128-GCM", RiskLevel.WARNING, "Grover's weakens AES-128"),
                "aes256-cbc": ("AES-256-CBC", RiskLevel.SAFE, None),
                "aes256-ctr": ("AES-256-CTR", RiskLevel.SAFE, None),
                "aes256-gcm": ("AES-256-GCM", RiskLevel.SAFE, None),
                "3des-cbc": ("3DES-CBC", RiskLevel.CRITICAL, "3DES broken classically and quantumly"),
                "chacha20-poly1305": ("ChaCha20-Poly1305", RiskLevel.SAFE, None),
            }),
        ],
        "HostKeyAlgorithms": [
            (r'\bHostKeyAlgorithms\s+(.+)', {
                "ssh-rsa": ("SSH-RSA", RiskLevel.CRITICAL, "RSA — broken by Shor's algorithm"),
                "ssh-ed25519": ("Ed25519", RiskLevel.SAFE, None),
                "ecdsa-sha2-nistp256": ("ECDSA-P256", RiskLevel.CRITICAL, "ECDSA — broken by Shor's algorithm"),
                "ecdsa-sha2-nistp384": ("ECDSA-P384", RiskLevel.CRITICAL, "ECDSA — broken by Shor's algorithm"),
            }),
        ],
        "KexAlgorithms": [
            (r'\bKexAlgorithms\s+(.+)', {
                "diffie-hellman-group14-sha256": ("DH-Group14-SHA256", RiskLevel.CRITICAL, "DH — broken by Shor's algorithm"),
                "diffie-hellman-group16-sha512": ("DH-Group16-SHA512", RiskLevel.CRITICAL, "DH — broken by Shor's algorithm"),
                "ecdh-sha2-nistp256": ("ECDH-P256", RiskLevel.CRITICAL, "ECDH — broken by Shor's algorithm"),
                "curve25519-sha256": ("X25519", RiskLevel.SAFE, None),
            }),
        ],
    }

    for section_name, patterns in ssh_patterns.items():
        for pattern, algo_map in patterns:
            match = re.search(pattern, content)
            if match:
                algos_str = match.group(1)
                for algo_key, (algo_name, risk, threat) in algo_map.items():
                    if algo_key in algos_str.lower():
                        assets.append(CryptoAsset(
                            name=f"{algo_name} ({section_name})",
                            type=AssetType.CONFIG,
                            algorithm=algo_name,
                            location=str(file_path),
                            risk_level=risk,
                            quantum_risk=threat,
                            exposure="ssh-config",
                            description=f"SSH {section_name}: {algo_name}",
                        ))

    return assets


def scan_ipsec_config(file_path: Path) -> List[CryptoAsset]:
    assets = []
    try:
        content = file_path.read_text(encoding='utf-8', errors='ignore')
    except Exception:
        return assets

    ipsec_patterns = {
        "AES-128": (r'\baes128\b', RiskLevel.WARNING, "Grover's weakens AES-128"),
        "AES-256": (r'\baes256\b', RiskLevel.SAFE, None),
        "3DES": (r'\b3des\b', RiskLevel.CRITICAL, "3DES broken"),
        "SHA-256": (r'\bsha2_256\b|\bsha256\b', RiskLevel.WARNING, "SHA-256 reduced by Grover's"),
        "SHA-512": (r'\bsha2_512\b|\bsha512\b', RiskLevel.SAFE, None),
        "DH-Group14": (r'\bmodp2048\b|\bgroup14\b', RiskLevel.CRITICAL, "DH — broken by Shor's"),
        "DH-Group16": (r'\bmodp4096\b|\bgroup16\b', RiskLevel.CRITICAL, "DH — broken by Shor's"),
        "ECP-256": (r'\becp256\b', RiskLevel.CRITICAL, "ECDH — broken by Shor's"),
    }

    for algo_name, (pattern, risk, threat) in ipsec_patterns.items():
        if re.search(pattern, content, re.IGNORECASE):
            assets.append(CryptoAsset(
                name=f"{algo_name} in IPsec config",
                type=AssetType.VPN,
                algorithm=algo_name,
                location=str(file_path),
                risk_level=risk,
                quantum_risk=threat,
                exposure="ipsec-config",
                description=f"Found {algo_name} in IPsec configuration",
            ))

    return assets
