import re
from pathlib import Path
from typing import List
from ..models.schemas import CryptoAsset, AssetType, RiskLevel


FIRMWARE_CRYPTO_SIGNATURES = {
    "OpenSSL": {
        "patterns": [b"openssl", b"OpenSSL", b"libssl", b"SSL_CTX"],
        "risk": RiskLevel.UNKNOWN,
        "threat": "Depends on OpenSSL configuration — could use quantum-vulnerable algorithms",
    },
    "mbedTLS": {
        "patterns": [b"mbedtls", b"mbed TLS", b"MBEDTLS"],
        "risk": RiskLevel.UNKNOWN,
        "threat": "Depends on mbedTLS configuration — could use quantum-vulnerable algorithms",
    },
    "wolfSSL": {
        "patterns": [b"wolfSSL", b"wolfssl", b"WOLFSSL"],
        "risk": RiskLevel.UNKNOWN,
        "threat": "Depends on wolfSSL configuration",
    },
    "libsodium": {
        "patterns": [b"libsodium", b"LIBSODIUM"],
        "risk": RiskLevel.SAFE,
        "threat": None,
    },
    "RSA": {
        "patterns": [b"RSA_generate_key", b"RSA_private", b"RSA_public", b"rsa_generate"],
        "risk": RiskLevel.CRITICAL,
        "threat": "RSA — broken by Shor's algorithm",
    },
    "AES-128": {
        "patterns": [b"AES-128", b"AES_128", b"AES_KEY_SIZE=16"],
        "risk": RiskLevel.WARNING,
        "threat": "AES-128 weakened by Grover's algorithm",
    },
    "AES-256": {
        "patterns": [b"AES-256", b"AES_256", b"AES_KEY_SIZE=32"],
        "risk": RiskLevel.SAFE,
        "threat": None,
    },
    "ECC": {
        "patterns": [b"EC_KEY", b"EC_GROUP", b"ecdsa_sign", b"ecdh_compute"],
        "risk": RiskLevel.CRITICAL,
        "threat": "ECC — broken by Shor's algorithm",
    },
    "MD5": {
        "patterns": [b"MD5_Init", b"MD5_Update", b"MD5_Final", b"md5_hash"],
        "risk": RiskLevel.WARNING,
        "threat": "MD5 — collision attacks exist, weakened by Grover's",
    },
    "SHA-1": {
        "patterns": [b"SHA1_Init", b"SHA1_Update", b"SHA1_Final", b"sha1_hash"],
        "risk": RiskLevel.WARNING,
        "threat": "SHA-1 — collision attacks exist, weakened by Grover's",
    },
    "SHA-256": {
        "patterns": [b"SHA256_Init", b"SHA256_Update", b"SHA256_Final", b"sha256_hash"],
        "risk": RiskLevel.WARNING,
        "threat": "SHA-256 reduced to 128-bit by Grover's",
    },
    "DES": {
        "patterns": [b"DES_set_key", b"DES_ecb_encrypt", b"DES_"],
        "risk": RiskLevel.CRITICAL,
        "threat": "DES — broken classically and quantumly",
    },
}


def scan_firmware_binary(file_path: Path) -> List[CryptoAsset]:
    assets = []
    try:
        content = file_path.read_bytes()
        if len(content) > 10 * 1024 * 1024:
            content = content[:10 * 1024 * 1024]
    except Exception:
        return assets

    for algo_name, info in FIRMWARE_CRYPTO_SIGNATURES.items():
        for pattern in info["patterns"]:
            if pattern in content:
                assets.append(CryptoAsset(
                    name=f"{algo_name} in {file_path.name}",
                    type=AssetType.FIRMWARE,
                    algorithm=algo_name,
                    location=str(file_path),
                    risk_level=info["risk"],
                    quantum_risk=info["threat"],
                    exposure="firmware",
                    description=f"Found {algo_name} signature in firmware binary",
                ))
                break

    return assets


def scan_firmware_strings(file_path: Path) -> List[CryptoAsset]:
    assets = []
    try:
        content = file_path.read_text(encoding='utf-8', errors='ignore')
    except Exception:
        return assets

    string_patterns = {
        "RSA": r'\bRSA\b',
        "ECDSA": r'\bECDSA\b',
        "ECDH": r'\bECDH\b',
        "AES": r'\bAES-\d+\b',
        "DES": r'\bDES\b',
        "MD5": r'\bMD5\b',
        "SHA-1": r'\bSHA-?1\b',
        "SHA-256": r'\bSHA-?256\b',
    }

    for algo_name, pattern in string_patterns.items():
        if re.search(pattern, content, re.IGNORECASE):
            risk = RiskLevel.CRITICAL if algo_name in ["RSA", "ECDSA", "ECDH", "DES"] else RiskLevel.WARNING
            threat = f"{algo_name} detected in firmware strings — assess quantum risk"
            assets.append(CryptoAsset(
                name=f"{algo_name} strings in {file_path.name}",
                type=AssetType.FIRMWARE,
                algorithm=algo_name,
                location=str(file_path),
                risk_level=risk,
                quantum_risk=threat,
                exposure="firmware",
                description=f"Found {algo_name} string pattern in firmware",
            ))

    return assets


def scan_firmware_directory(directory: Path) -> List[CryptoAsset]:
    all_assets = []
    firmware_extensions = {'.bin', '.elf', '.hex', '.img', '.fw', '.trx', '.squashfs'}

    for ext in firmware_extensions:
        for fw_path in directory.rglob(f'*{ext}'):
            all_assets.extend(scan_firmware_binary(fw_path))

    for txt_path in directory.rglob('*.txt'):
        all_assets.extend(scan_firmware_strings(txt_path))

    return all_assets
