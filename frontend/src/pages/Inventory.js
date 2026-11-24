import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Download, Filter, Database } from 'lucide-react';
import { api } from '../services/api';

function Inventory() {
  const [assets, setAssets] = useState([]);
  const [filteredAssets, setFilteredAssets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterRisk, setFilterRisk] = useState('all');

  useEffect(() => { loadInventory(); }, []);
  useEffect(() => { filterAssets(); }, [assets, searchTerm, filterType, filterRisk]);

  const loadInventory = async () => {
    try { const data = await api.getInventory(); setAssets(data.assets || []); } catch (e) { console.error(e); }
  };
  const filterAssets = () => {
    let f = [...assets];
    if (searchTerm) { const t = searchTerm.toLowerCase(); f = f.filter(a => a.name.toLowerCase().includes(t) || a.algorithm.toLowerCase().includes(t) || a.location.toLowerCase().includes(t)); }
    if (filterType !== 'all') f = f.filter(a => a.type === filterType);
    if (filterRisk !== 'all') f = f.filter(a => a.risk_level === filterRisk);
    setFilteredAssets(f);
  };
  const handleExport = async () => {
    try { const cbom = await api.exportCBOM(); const blob = new Blob([JSON.stringify(cbom, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'pqc-cbom.json'; a.click(); URL.revokeObjectURL(url); } catch (e) { console.error(e); }
  };
  const getRiskBadge = (risk) => {
    const m = { critical: 'badge-critical', warning: 'badge-warning', safe: 'badge-safe', unknown: 'badge' };
    return `badge ${m[risk] || m.unknown} animate-scale-in`;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Crypto Inventory</h1>
          <p className="mt-1 text-sm flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
              <Database className="w-3 h-3" /> {filteredAssets.length} of {assets.length}
            </span>
            assets • {['code','certificate','vpn','config','firmware'].length} scanner types
          </p>
        </div>
        <motion.button whileHover={{ scale: 1.02, y: -1 }} whileTap={{ scale: 0.98 }} onClick={handleExport} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white font-medium shadow-md" style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', boxShadow: '0 8px 20px rgba(99,102,241,0.25)' }}>
          <Download className="w-4 h-4" /> Export CBOM
        </motion.button>
      </div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card">
        <div className="flex flex-col lg:flex-row gap-3 mb-6">
          <div className="flex-1 relative group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors group-focus-within:text-[#6366F1]" style={{ color: 'var(--text-muted)' }} />
            <input type="text" placeholder="Search by name, algorithm, location…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20 transition-all" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }} />
          </div>
          <div className="flex gap-3">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="pl-9 pr-8 py-3 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20 appearance-none" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
                <option value="all">All Types</option>
                <option value="certificate">Certificates</option>
                <option value="code">Source Code</option>
                <option value="vpn">VPN</option>
                <option value="config">Config</option>
                <option value="firmware">Firmware</option>
              </select>
            </div>
            <select value={filterRisk} onChange={(e) => setFilterRisk(e.target.value)} className="px-4 py-3 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
              <option value="all">All Risk</option>
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
              <option value="safe">Safe</option>
            </select>
          </div>
        </div>

        {filteredAssets.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--border-color)' }}>
            <table className="table">
              <thead><tr><th>Name</th><th>Algorithm</th><th>Key Size</th><th>Type</th><th>Risk</th><th>Location</th></tr></thead>
              <tbody>
                {filteredAssets.map((asset, i) => (
                  <motion.tr key={asset.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }} className="group">
                    <td className="font-medium max-w-[220px] truncate" title={asset.name}>{asset.name}</td>
                    <td><span className="font-mono text-xs px-2.5 py-1 rounded-lg font-medium border" style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>{asset.algorithm}</span></td>
                    <td className="font-mono text-sm">{asset.key_size ? `${asset.key_size}-bit` : '—'}</td>
                    <td><span className="capitalize text-xs px-2 py-1 rounded-full" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>{asset.type}</span></td>
                    <td><span className={getRiskBadge(asset.risk_level)}>{asset.risk_level}</span></td>
                    <td className="text-xs max-w-[200px] truncate" style={{ color: 'var(--text-muted)' }} title={asset.location}>{asset.location}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16 rounded-xl border-2 border-dashed" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-tertiary)' }}>
            <div className="w-14 h-14 mx-auto rounded-xl flex items-center justify-center mb-3" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <Database className="w-7 h-7" style={{ color: 'var(--text-muted)' }} />
            </div>
            <p className="font-medium" style={{ color: 'var(--text-secondary)' }}>{assets.length === 0 ? 'No assets found. Run a scan to get started.' : 'No assets match your filters.'}</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Try adjusting search or filters</p>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

export default Inventory;
