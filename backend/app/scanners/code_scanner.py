"""Python-focused cryptographic inventory scanner. Scanned source is never executed."""
import ast
import re
from pathlib import Path
from typing import List
from ..models.schemas import CryptoAsset, AssetType, RiskLevel
from ..core.risk_engine import classify_algorithm

RULES = {
    "RSA": (r"\bRSA\b|rsa\.generate_private_key|rsa\.generate|PKCS1_OAEP|PKCS1_v1_5", "Shor's algorithm threatens RSA key establishment and signatures."),
    "ECDSA": (r"\bECDSA\b|ec\.generate_private_key|EllipticCurvePrivateKey|ec\.ECDSA", "Shor's algorithm threatens elliptic-curve signatures."),
    "ECDH": (r"\bECDH\b|ec\.exchange\s*\(|\.exchange\(.*ec\.ECDH", "Shor's algorithm threatens elliptic-curve key agreement."),
    "X25519": (r"\bX25519\b|x25519\.X25519PrivateKey", "Shor's algorithm threatens X25519 key agreement."),
    "Ed25519": (r"\bEd25519\b|ed25519\.Ed25519PrivateKey", "Shor's algorithm threatens Ed25519 signatures."),
    "DH": (r"\bDiffieHellman\b|dh\.generate_parameters|DHParameterNumbers", "Shor's algorithm threatens finite-field Diffie-Hellman."),
    "DSA": (r"\bDSA\b|dsa\.generate_private_key", "Shor's algorithm threatens DSA signatures."),
    "AES-128": (r"AES.*128|key_size\s*=\s*128|AES_KEY_SIZE\s*=\s*16", "AES-128 has a reduced generic quantum security margin; prefer AES-256 for long-term use."),
    "AES-256": (r"AES.*256|key_size\s*=\s*256|AES_KEY_SIZE\s*=\s*32", "AES-256 provides a stronger symmetric security margin."),
    "DES": (r"\bDES\b|DES3|TripleDES", "DES/3DES are classically weak and should be replaced."),
    "MD5": (r"hashlib\.md5|\bMD5\b", "MD5 has practical classical collision weaknesses."),
    "SHA-1": (r"hashlib\.sha1|\bSHA.?1\b", "SHA-1 has practical classical collision weaknesses."),
    "SHA-256": (r"hashlib\.sha256|\bSHA-256\b", "SHA-256 retains a useful generic quantum preimage margin; assess use case."),
}
SKIP_DIRS = {'.git', '.venv', 'venv', '__pycache__', 'node_modules', 'dist', 'build'}

def _usage(algo: str, line: str) -> str:
    s = line.lower()
    if algo in {'RSA', 'ECDSA', 'Ed25519', 'DSA'}:
        return 'signature' if any(x in s for x in ('sign', 'signature', 'verify', 'pkcs1v15')) else 'unknown'
    if algo in {'ECDH', 'X25519', 'DH'}:
        return 'key_agreement'
    return 'symmetric_or_hash'

def scan_code_file(file_path: Path) -> List[CryptoAsset]:
    assets = []
    if file_path.suffix.lower() != '.py':
        return assets
    try:
        content = file_path.read_text(encoding='utf-8', errors='ignore')
    except OSError:
        return assets
    try:
        ast.parse(content)
    except SyntaxError:
        pass
    lines = content.splitlines()
    # One finding per (algorithm, source line), preventing overlapping regexes from
    # generating duplicate inventory rows while preserving separate call sites.
    occurrences = {}
    for line_num, line in enumerate(lines, start=1):
        stripped = line.strip()
        if not stripped or stripped.startswith('#'):
            continue
        for algo, (pattern, threat) in RULES.items():
            if not re.search(pattern, line, re.IGNORECASE):
                continue
            occurrences.setdefault(algo, []).append((line_num, stripped[:180], threat))
    for algo, matches in occurrences.items():
        line_num, evidence, threat = matches[0]
        level = classify_algorithm(algo)
        usage = _usage(algo, content)
        lines_found = ', '.join(str(n) for n, _, _ in matches)
        assets.append(CryptoAsset(name=f"{algo} in {file_path.name}", type=AssetType.CODE, algorithm=algo,
            location=f"{file_path}:{line_num}", risk_level=level, quantum_risk=threat,
            exposure="code", description=f"{usage}; occurrences on lines {lines_found}; evidence: {evidence}"))
    return assets

def scan_code_directory(directory: Path) -> List[CryptoAsset]:
    root = Path(directory)
    if not root.exists():
        return []
    files = [p for p in root.rglob('*.py') if not any(part in SKIP_DIRS for part in p.parts)]
    out = []
    for file_path in files:
        out.extend(scan_code_file(file_path))
    return out
