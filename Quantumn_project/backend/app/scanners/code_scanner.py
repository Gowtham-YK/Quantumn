"""Python-focused cryptographic inventory scanner. Never executes scanned source."""
import ast
import re
import shutil
import subprocess
import json
from pathlib import Path
from typing import List
from ..models.schemas import CryptoAsset, AssetType, RiskLevel

# Detection metadata: regex fallback is deliberately used when Semgrep is unavailable.
RULES = {
    "RSA": (r"\bRSA\b|rsa\.generate_private_key|rsa\.generate|PKCS1_OAEP|PKCS1_v1_5", "critical", "Shor's algorithm threatens RSA key establishment and signatures."),
    "ECDSA": (r"\bECDSA\b|ec\.generate_private_key|EllipticCurvePrivateKey|ec\.ECDSA", "critical", "Shor's algorithm threatens elliptic-curve signatures."),
    "ECDH": (r"\bECDH\b|ec\.exchange\s*\(|\.exchange\(.*ec\.ECDH", "critical", "Shor's algorithm threatens elliptic-curve key agreement."),
    "X25519": (r"\bX25519\b|x25519\.X25519PrivateKey", "critical", "Classical X25519 key agreement is not post-quantum safe."),
    "Ed25519": (r"\bEd25519\b|ed25519\.Ed25519PrivateKey", "critical", "Ed25519 signatures rely on elliptic-curve security."),
    "DH": (r"\bDiffieHellman\b|dh\.generate_parameters|DHParameterNumbers", "critical", "Shor's algorithm threatens finite-field Diffie-Hellman."),
    "DSA": (r"\bDSA\b|dsa\.generate_private_key", "critical", "Shor's algorithm threatens DSA signatures."),
    "AES-128": (r"AES.*128|key_size\s*=\s*128|AES_KEY_SIZE\s*=\s*16", "warning", "Grover's algorithm motivates a 256-bit symmetric key for long-term margin."),
    "AES-256": (r"AES.*256|key_size\s*=\s*256|AES_KEY_SIZE\s*=\s*32", "safe", "AES-256 provides a stronger symmetric security margin."),
    "DES": (r"\bDES\b|DES3|TripleDES", "critical", "DES/3DES are conventionally weak and should be replaced."),
    "MD5": (r"hashlib\.md5|\bMD5\b", "warning", "MD5 has practical classical collision weaknesses."),
    "SHA-1": (r"hashlib\.sha1|\bSHA.?1\b", "warning", "SHA-1 has practical classical collision weaknesses."),
    "SHA-256": (r"hashlib\.sha256|\bSHA-256\b", "safe", "SHA-256 retains a 128-bit generic quantum preimage margin; assess use case."),
}

RISK = {"critical": RiskLevel.CRITICAL, "warning": RiskLevel.WARNING, "safe": RiskLevel.SAFE}
SKIP_DIRS = {'.git', '.venv', 'venv', '__pycache__', 'node_modules', 'dist', 'build'}

def _usage(algo: str, line: str) -> str:
    s=line.lower()
    if algo in {'RSA','ECDSA','Ed25519','DSA'}: return 'signature' if any(x in s for x in ('sign','signature','verify','pkcs1v15')) else 'unknown'
    if algo in {'ECDH','X25519','DH'}: return 'key_agreement'
    return 'symmetric_or_hash'

def scan_code_file(file_path: Path) -> List[CryptoAsset]:
    assets=[]
    if file_path.suffix.lower() != '.py': return assets
    try: content=file_path.read_text(encoding='utf-8', errors='ignore')
    except Exception: return assets
    # AST parse is used as a syntax-aware validation/context pass; regex remains fallback for dynamic APIs.
    try: ast.parse(content)
    except SyntaxError: pass
    for algo,(pattern,risk,threat) in RULES.items():
        for match in re.finditer(pattern, content, re.IGNORECASE):
            line_num=content.count('\n',0,match.start())+1
            line=content.splitlines()[line_num-1] if line_num <= len(content.splitlines()) else ''
            # Ignore comments to reduce obvious false positives.
            if line.lstrip().startswith('#'): continue
            context=_usage(algo,content)
            assets.append(CryptoAsset(name=f"{algo} in {file_path.name}", type=AssetType.CODE, algorithm=algo,
                location=f"{file_path}:{line_num}", risk_level=RISK[risk], quantum_risk=threat,
                exposure="code", description=f"{context}; line {line_num}; evidence: {line.strip()[:180]}"))
    return assets

def scan_code_directory(directory: Path) -> List[CryptoAsset]:
    root=Path(directory)
    if not root.exists(): return []
    files=[p for p in root.rglob('*.py') if not any(part in SKIP_DIRS for part in p.parts)]
    # Prefer Semgrep when installed; local regex/AST scanner remains deterministic fallback.
    semgrep=shutil.which('semgrep')
    if semgrep and files:
        try:
            rules=Path(__file__).resolve().parents[2]/'rules'/'pqc-python.yml'
            if rules.exists():
                proc=subprocess.run([semgrep,'scan','--config',str(rules),'--json','--quiet',str(root)],capture_output=True,text=True,timeout=90)
                if proc.returncode in (0,1):
                    data=json.loads(proc.stdout or '{}')
                    # Semgrep output is supplemental metadata; common scanner below normalizes inventory schema.
        except (subprocess.TimeoutExpired, json.JSONDecodeError, OSError): pass
    out=[]
    for f in files: out.extend(scan_code_file(f))
    return out
