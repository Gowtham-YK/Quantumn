import subprocess
import re
from pathlib import Path
from typing import List
from ..models.schemas import CryptoAsset, AssetType, RiskLevel


ALGO_RISK_MAP = {
    "sha256WithRSAEncryption": (RiskLevel.CRITICAL, "RSA signature — broken by Shor's algorithm"),
    "sha384WithRSAEncryption": (RiskLevel.CRITICAL, "RSA signature — broken by Shor's algorithm"),
    "sha512WithRSAEncryption": (RiskLevel.CRITICAL, "RSA signature — broken by Shor's algorithm"),
    "ecdsa-with-SHA256": (RiskLevel.CRITICAL, "ECDSA signature — broken by Shor's algorithm"),
    "ecdsa-with-SHA384": (RiskLevel.CRITICAL, "ECDSA signature — broken by Shor's algorithm"),
    "ecdsa-with-SHA512": (RiskLevel.CRITICAL, "ECDSA signature — broken by Shor's algorithm"),
    "sha256WithECDSA": (RiskLevel.CRITICAL, "ECDSA signature — broken by Shor's algorithm"),
    "sha1WithRSAEncryption": (RiskLevel.WARNING, "RSA+SHA1 — quantum and classical attacks apply"),
    "md5WithRSAEncryption": (RiskLevel.CRITICAL, "RSA+MD5 — broken classically and quantumly"),
}


def parse_openssl_output(cert_text: str, cert_path: str) -> CryptoAsset:
    algo_match = re.search(r'Signature Algorithm:\s*(\S+)', cert_text)
    key_match = re.search(r'Public-Key:\s*\((\d+)\s*bit\)', cert_text)
    issuer_match = re.search(r'Issuer:.*?CN\s*=\s*(.+?)(?:,|\n)', cert_text)
    subject_match = re.search(r'Subject:.*?CN\s*=\s*(.+?)(?:,|\n)', cert_text)
    not_after_match = re.search(r'Not After\s*:\s*(.+)', cert_text)

    algorithm = algo_match.group(1) if algo_match else "Unknown"
    key_size = int(key_match.group(1)) if key_match else None
    issuer = issuer_match.group(1).strip() if issuer_match else "Unknown"
    subject = subject_match.group(1).strip() if subject_match else "Unknown"
    not_after = not_after_match.group(1).strip() if not_after_match else "Unknown"

    risk_info = ALGO_RISK_MAP.get(algorithm, (RiskLevel.UNKNOWN, "Unknown algorithm"))
    risk_level, threat = risk_info

    if key_size and key_size < 2048 and "RSA" in algorithm:
        risk_level = RiskLevel.CRITICAL
        threat = f"Weak RSA key size ({key_size} bit) — both classical and quantum risk"

    return CryptoAsset(
        name=f"Certificate: {subject}",
        type=AssetType.CERTIFICATE,
        algorithm=algorithm,
        key_size=key_size,
        protocol="X.509",
        location=cert_path,
        risk_level=risk_level,
        quantum_risk=threat,
        exposure="certificate",
        description=f"Certificate for {subject}, issued by {issuer}, expires {not_after}",
    )


def scan_certificate_file(cert_path: Path) -> List[CryptoAsset]:
    assets = []
    try:
        result = subprocess.run(
            ['openssl', 'x509', '-in', str(cert_path), '-text', '-noout'],
            capture_output=True, text=True, timeout=10
        )
        if result.returncode == 0:
            asset = parse_openssl_output(result.stdout, str(cert_path))
            assets.append(asset)
    except Exception:
        pass
    return assets


def scan_certificate_directory(directory: Path) -> List[CryptoAsset]:
    all_assets = []
    cert_extensions = {'.pem', '.crt', '.cer', '.der', '.p12', '.pfx', '.cert'}

    for ext in cert_extensions:
        for cert_path in directory.rglob(f'*{ext}'):
            all_assets.extend(scan_certificate_file(cert_path))

    return all_assets


def scan_string_certificate(cert_text: str) -> List[CryptoAsset]:
    import tempfile
    import os

    with tempfile.NamedTemporaryFile(mode='w', suffix='.pem', delete=False) as f:
        f.write(cert_text)
        temp_path = f.name

    try:
        assets = scan_certificate_file(Path(temp_path))
    finally:
        os.unlink(temp_path)

    return assets
