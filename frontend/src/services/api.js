const API_BASE_URL = 'http://localhost:8025';

export const api = {
  async uploadPythonProject(file) {
    const form = new FormData();
    form.append('file', file);
    const response = await fetch(`${API_BASE_URL}/api/scan/upload`, { method: 'POST', body: form });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || 'Project scan failed');
    return data;
  },
  async startScan(scanType, targetPath = null) {
    const response = await fetch(`${API_BASE_URL}/api/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scan_type: scanType, target_path: targetPath }),
    });
    return response.json();
  },

  async getInventory() {
    const response = await fetch(`${API_BASE_URL}/api/inventory`);
    return response.json();
  },

  async getAsset(assetId) {
    const response = await fetch(`${API_BASE_URL}/api/inventory/${assetId}`);
    return response.json();
  },

  async getRiskSummary() {
    const response = await fetch(`${API_BASE_URL}/api/risk/summary`);
    return response.json();
  },

  async getRiskAssessments() {
    const response = await fetch(`${API_BASE_URL}/api/risk/assessments`);
    return response.json();
  },

  async getRiskHeatmap() {
    const response = await fetch(`${API_BASE_URL}/api/risk/heatmap`);
    return response.json();
  },

  async getRecommendations() {
    const response = await fetch(`${API_BASE_URL}/api/recommendations`);
    return response.json();
  },

  async getMigrationRoadmap() {
    const response = await fetch(`${API_BASE_URL}/api/migration/roadmap`);
    return response.json();
  },

  async getRollbackPlan(assetId) {
    const response = await fetch(`${API_BASE_URL}/api/migration/rollback/${assetId}`);
    return response.json();
  },

  async getBenchmarks() {
    const response = await fetch(`${API_BASE_URL}/api/benchmarks`);
    return response.json();
  },

  async getScanHistory() {
    const response = await fetch(`${API_BASE_URL}/api/history`);
    return response.json();
  },

  async exportCBOM() {
    const response = await fetch(`${API_BASE_URL}/api/export/cbom`, {
      method: 'POST',
    });
    return response.json();
  },

  async exportRollbackPlans() {
    const response = await fetch(`${API_BASE_URL}/api/export/rollback-plans`, {
      method: 'POST',
    });
    return response.json();
  },
};
