from pydantic import BaseModel, Field
from enum import Enum
from typing import Optional
from datetime import datetime
import uuid


class RiskLevel(str, Enum):
    CRITICAL = "critical"
    WARNING = "warning"
    SAFE = "safe"
    UNKNOWN = "unknown"


class AssetType(str, Enum):
    CERTIFICATE = "certificate"
    CODE = "code"
    VPN = "vpn"
    FIRMWARE = "firmware"
    CONFIG = "config"


class CryptoAsset(BaseModel):
    id: str = Field(default_factory=lambda: f"asset-{uuid.uuid4().hex[:8]}")
    name: str
    type: AssetType
    algorithm: str
    key_size: Optional[int] = None
    protocol: Optional[str] = None
    location: str
    risk_level: RiskLevel = RiskLevel.UNKNOWN
    quantum_risk: Optional[str] = None
    exposure: Optional[str] = None
    description: Optional[str] = None
    discovered_at: datetime = Field(default_factory=datetime.now)


class ScanResult(BaseModel):
    scan_id: str
    scan_type: str
    timestamp: datetime = Field(default_factory=datetime.now)
    assets_found: int
    assets: list[CryptoAsset]


class RiskAssessment(BaseModel):
    asset_id: str
    algorithm: str
    risk_level: RiskLevel
    quantum_threat: str
    impact: str
    recommendation: str
    confidence: float


class MigrationRecommendation(BaseModel):
    asset_id: str
    current_algorithm: str
    recommended_algorithm: str
    hybrid_option: Optional[str] = None
    priority: str
    phase: int
    effort: str
    description: str


class BenchmarkResult(BaseModel):
    algorithm: str
    key_gen_time_ms: float
    sign_time_ms: Optional[float] = None
    verify_time_ms: Optional[float] = None
    encaps_time_ms: Optional[float] = None
    decaps_time_ms: Optional[float] = None
    key_size_bytes: int
    ciphertext_size_bytes: Optional[int] = None
    signature_size_bytes: Optional[int] = None


class ScanRequest(BaseModel):
    scan_type: str
    target_path: Optional[str] = None


class RollbackPlan(BaseModel):
    asset_id: str
    steps: list[dict]
    backup_checksum: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.now)
