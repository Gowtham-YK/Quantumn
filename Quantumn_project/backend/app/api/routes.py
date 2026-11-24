from fastapi import APIRouter, HTTPException, UploadFile, File
from typing import Optional
import json
import uuid
import tempfile
import zipfile
import shutil
from pathlib import Path
from datetime import datetime

from ..models.schemas import (
    ScanRequest, ScanResult, CryptoAsset, RiskAssessment,
    MigrationRecommendation, BenchmarkResult, RollbackPlan, AssetType
)
from ..scanners.code_scanner import scan_code_directory
from ..scanners.cert_scanner import scan_certificate_directory, scan_string_certificate
from ..scanners.vpn_scanner import scan_vpn_config, scan_ssh_config, scan_ipsec_config
from ..scanners.firmware_scanner import scan_firmware_directory
from ..core.risk_engine import assess_all_assets, get_risk_summary, assess_risk
from ..core.recommendation_engine import (
    generate_all_recommendations, get_migration_roadmap, generate_rollback_plan
)

router = APIRouter()

inventory_store = {}
scan_history = []

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent.parent
SAMPLE_DATA_DIR = PROJECT_ROOT / "sample_data"


def _resolve_scan_path(target_path: Optional[str], default_subdir: str) -> Path:
    if target_path:
        p = Path(target_path)
        if p.is_absolute():
            return p
        # try relative to project root first, then relative to cwd
        cand = PROJECT_ROOT / p
        if cand.exists():
            return cand
        return p
    return SAMPLE_DATA_DIR / default_subdir


@router.get("/")
async def root():
    return {"message": "PQC Migration Toolkit API", "version": "1.0.0"}


@router.post("/api/scan")
async def start_scan(request: ScanRequest):
    scan_id = str(uuid.uuid4())[:8]
    assets = []
    scan_type = request.scan_type

    if scan_type == "code":
        scan_path = _resolve_scan_path(request.target_path, "code")
        if scan_path.exists():
            assets = scan_code_directory(scan_path)

    elif scan_type == "certificate":
        scan_path = _resolve_scan_path(request.target_path, "certs")
        if scan_path.exists():
            assets = scan_certificate_directory(scan_path)

    elif scan_type == "vpn":
        scan_path = _resolve_scan_path(request.target_path, "vpn")
        if scan_path.exists():
            for config_file in scan_path.glob('*'):
                assets.extend(scan_vpn_config(config_file))
                assets.extend(scan_ssh_config(config_file))
                assets.extend(scan_ipsec_config(config_file))

    elif scan_type == "firmware":
        scan_path = _resolve_scan_path(request.target_path, "firmware")
        if scan_path.exists():
            assets = scan_firmware_directory(scan_path)

    elif scan_type == "all":
        for st, dir_name in [("code", "code"), ("certificate", "certs"), ("vpn", "vpn"), ("firmware", "firmware")]:
            scan_path = SAMPLE_DATA_DIR / dir_name
            if scan_path.exists():
                if st == "code":
                    assets.extend(scan_code_directory(scan_path))
                elif st == "certificate":
                    assets.extend(scan_certificate_directory(scan_path))
                elif st == "vpn":
                    for f in scan_path.glob('*'):
                        assets.extend(scan_vpn_config(f))
                        assets.extend(scan_ssh_config(f))
                        assets.extend(scan_ipsec_config(f))
                elif st == "firmware":
                    assets.extend(scan_firmware_directory(scan_path))

    for asset in assets:
        inventory_store[asset.id] = asset

    scan_result = ScanResult(
        scan_id=scan_id,
        scan_type=scan_type,
        assets_found=len(assets),
        assets=assets,
    )

    scan_history.append({
        "scan_id": scan_id,
        "scan_type": scan_type,
        "timestamp": datetime.now().isoformat(),
        "assets_found": len(assets),
    })

    return scan_result.model_dump()


@router.post("/api/scan/upload")
async def scan_uploaded_project(file: UploadFile = File(...)):
    """Safely unpack and scan a Python source ZIP. Uploaded code is never executed."""
    if not file.filename or not file.filename.lower().endswith('.zip'):
        raise HTTPException(status_code=400, detail="Upload a .zip archive containing your Python project")
    max_bytes = 50 * 1024 * 1024
    payload = await file.read(max_bytes + 1)
    if len(payload) > max_bytes:
        raise HTTPException(status_code=413, detail="ZIP exceeds the 50 MB upload limit")
    scan_id = str(uuid.uuid4())[:8]
    with tempfile.TemporaryDirectory(prefix="quantumsafe_scan_") as temp:
        archive_path = Path(temp) / "project.zip"
        archive_path.write_bytes(payload)
        extract_dir = Path(temp) / "source"
        extract_dir.mkdir()
        try:
            with zipfile.ZipFile(archive_path) as zf:
                infos = zf.infolist()
                if len(infos) > 5000:
                    raise HTTPException(status_code=413, detail="Archive contains too many files (limit 5000)")
                total = sum(i.file_size for i in infos)
                if total > 200 * 1024 * 1024:
                    raise HTTPException(status_code=413, detail="Uncompressed archive exceeds 200 MB")
                for info in infos:
                    target = (extract_dir / info.filename).resolve()
                    if not target.is_relative_to(extract_dir.resolve()):
                        raise HTTPException(status_code=400, detail="Unsafe ZIP path detected")
                    if info.is_dir(): continue
                    if Path(info.filename).suffix.lower() not in {'.py', '.txt', '.toml', '.lock'}: continue
                    target.parent.mkdir(parents=True, exist_ok=True)
                    with zf.open(info) as src, target.open('wb') as dst:
                        shutil.copyfileobj(src, dst)
        except zipfile.BadZipFile:
            raise HTTPException(status_code=400, detail="The uploaded file is not a valid ZIP archive")
        assets = scan_code_directory(extract_dir)
        # Rewrite temporary paths to stable archive-relative paths before cleanup.
        for asset in assets:
            try: asset.location = str(Path(asset.location.split(':',1)[0]).relative_to(extract_dir)) + ':' + asset.location.split(':',1)[1]
            except Exception: pass
            inventory_store[asset.id] = asset
    scan_history.append({"scan_id":scan_id,"scan_type":"uploaded_python_project","timestamp":datetime.now().isoformat(),"assets_found":len(assets),"filename":Path(file.filename).name})
    return ScanResult(scan_id=scan_id, scan_type="uploaded_python_project", assets_found=len(assets), assets=assets).model_dump()


@router.get("/api/inventory")
async def get_inventory():
    return {
        "total": len(inventory_store),
        "assets": [a.model_dump() for a in inventory_store.values()],
    }


@router.get("/api/inventory/{asset_id}")
async def get_asset(asset_id: str):
    if asset_id not in inventory_store:
        raise HTTPException(status_code=404, detail="Asset not found")
    return inventory_store[asset_id].model_dump()


@router.get("/api/risk/summary")
async def risk_summary():
    assets = list(inventory_store.values())
    return get_risk_summary(assets)


@router.get("/api/risk/assessments")
async def risk_assessments():
    assets = list(inventory_store.values())
    assessments = assess_all_assets(assets)
    return {"assessments": [a.model_dump() for a in assessments]}


@router.get("/api/risk/heatmap")
async def risk_heatmap():
    assets = list(inventory_store.values())
    heatmap = {}
    for asset in assets:
        assessment = assess_risk(asset)
        algo = asset.algorithm
        if algo not in heatmap:
            heatmap[algo] = {"count": 0, "risk_level": assessment.risk_level.value, "assets": []}
        heatmap[algo]["count"] += 1
        heatmap[algo]["assets"].append(asset.id)
    return heatmap


@router.get("/api/recommendations")
async def recommendations():
    assets = list(inventory_store.values())
    recs = generate_all_recommendations(assets)
    return {"recommendations": [r.model_dump() for r in recs]}


@router.get("/api/migration/roadmap")
async def migration_roadmap():
    assets = list(inventory_store.values())
    recs = generate_all_recommendations(assets)
    roadmap = get_migration_roadmap(recs)
    return roadmap


@router.get("/api/migration/rollback/{asset_id}")
async def rollback_plan(asset_id: str):
    if asset_id not in inventory_store:
        raise HTTPException(status_code=404, detail="Asset not found")
    asset = inventory_store[asset_id]
    rec = generate_all_recommendations([asset])
    if rec:
        plan = generate_rollback_plan(rec[0])
        return plan
    raise HTTPException(status_code=404, detail="No recommendation for this asset")


@router.get("/api/benchmarks")
async def benchmarks():
    return {
        "benchmarks": [
            BenchmarkResult(
                algorithm="RSA-2048",
                key_gen_time_ms=12.5,
                sign_time_ms=0.8,
                verify_time_ms=0.05,
                key_size_bytes=256,
                signature_size_bytes=256,
            ).model_dump(),
            BenchmarkResult(
                algorithm="ECDSA-P256",
                key_gen_time_ms=2.1,
                sign_time_ms=1.2,
                verify_time_ms=3.5,
                key_size_bytes=32,
                signature_size_bytes=64,
            ).model_dump(),
            BenchmarkResult(
                algorithm="ML-KEM-768",
                key_gen_time_ms=0.15,
                encaps_time_ms=0.12,
                decaps_time_ms=0.1,
                key_size_bytes=1184,
                ciphertext_size_bytes=1088,
            ).model_dump(),
            BenchmarkResult(
                algorithm="ML-DSA-65",
                key_gen_time_ms=0.25,
                sign_time_ms=1.8,
                verify_time_ms=0.5,
                key_size_bytes=1952,
                signature_size_bytes=3293,
            ).model_dump(),
            BenchmarkResult(
                algorithm="SLH-DSA-128s",
                key_gen_time_ms=0.08,
                sign_time_ms=35.0,
                verify_time_ms=2.5,
                key_size_bytes=32,
                signature_size_bytes=7856,
            ).model_dump(),
            BenchmarkResult(
                algorithm="X25519+ML-KEM-768",
                key_gen_time_ms=0.18,
                encaps_time_ms=0.15,
                decaps_time_ms=0.12,
                key_size_bytes=1216,
                ciphertext_size_bytes=1120,
            ).model_dump(),
            BenchmarkResult(
                algorithm="AES-256-GCM",
                key_gen_time_ms=0.001,
                key_size_bytes=32,
            ).model_dump(),
        ]
    }


@router.get("/api/history")
async def scan_history_list():
    return {"scans": scan_history}


@router.post("/api/export/cbom")
async def export_cbom():
    assets = list(inventory_store.values())
    cbom = {
        "bomFormat": "CycloneDX",
        "specVersion": "1.6",
        "version": 1,
        "metadata": {
            "timestamp": datetime.now().isoformat(),
            "tools": [{"vendor": "PQC Migration Toolkit", "name": "QuantumSafe Python Scanner", "version": "2.0.0"}],
        },
        "components": [
            {
                "type": "cryptographic-asset",
                "name": a.name,
                "version": "1.0.0",
                "description": a.description or "",
                "properties": [
                    {"name": "algorithm", "value": a.algorithm},
                    {"name": "key_size", "value": str(a.key_size) if a.key_size else "unknown"},
                    {"name": "risk_level", "value": a.risk_level.value},
                    {"name": "quantum_risk", "value": a.quantum_risk or "none"},
                    {"name": "asset_type", "value": a.type.value},
                    {"name": "location", "value": a.location},
                ],
            }
            for a in assets
        ],
    }
    return cbom


@router.post("/api/export/rollback-plans")
async def export_rollback_plans():
    assets = list(inventory_store.values())
    recs = generate_all_recommendations(assets)
    plans = [generate_rollback_plan(r).model_dump() if hasattr(generate_rollback_plan(r), 'model_dump') else generate_rollback_plan(r) for r in recs]
    return {"rollback_plans": plans}
