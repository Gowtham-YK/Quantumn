import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, CheckCircle, Clock, Scan, Sparkles, ArrowRight, Database, FileKey, Lock } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../services/api';
import { useTheme } from '../App';

const COLORS = {
  critical: '#EF4444',
  warning: '#F59E0B',
  safe: '#10B981',
};

function Dashboard() {
  const [riskSummary, setRiskSummary] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const { theme } = useTheme();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [summary, history] = await Promise.all([
        api.getRiskSummary(),
        api.getScanHistory(),
      ]);
      setRiskSummary(summary);
      setScanHistory(history.scans || []);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const handleScan = async (type) => {
    // A full scan must be based on a user-uploaded project, never bundled demo data.
    if (type === 'all') {
      setUploadMessage('Please upload your Python project ZIP first. No scan was started.');
      return;
    }

    setScanning(true);
    try {
      const result = await api.startScan(type);
      if (!result || result.detail) throw new Error(result?.detail || 'Scan failed');
      await loadData();
    } catch (error) {
      console.error('Scan failed:', error);
      setUploadMessage(error.message || 'Scan failed');
    } finally {
      setScanning(false);
    }
  };

  const handleProjectUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setUploadMessage('Scanning uploaded Python project…');
    try {
      const result = await api.uploadPythonProject(file);
      setUploadMessage(`Scan complete: ${result.assets_found} cryptographic findings in ${file.name}`);
      await loadData();
    } catch (error) {
      setUploadMessage(error.message || 'Upload scan failed');
    } finally {
      setScanning(false);
      event.target.value = '';
    }
  };

  const pieData = riskSummary ? [
    { name: 'Critical', value: riskSummary.risk_counts.critical },
    { name: 'Warning', value: riskSummary.risk_counts.warning },
    { name: 'Safe', value: riskSummary.risk_counts.safe },
  ].filter(d => d.value > 0) : [];

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.08 } }
  };
  const item = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', damping: 20, stiffness: 300 } }
  };

  const tooltipStyle = theme === 'dark'
    ? { background: '#1E293B', border: '1px solid #334155', borderRadius: '12px', color: '#F8FAFC' }
    : { background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', color: '#0F172A', boxShadow: '0 8px 24px rgba(0,0,0,0.08)' };

  return (
    <motion.div initial="hidden" animate="show" variants={container} className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>
              Dashboard
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: 'white' }}>
              <Sparkles className="w-3 h-3" /> Quantum-Safe
            </span>
          </div>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Post-Quantum Cryptography Migration Overview • <span style={{ color: 'var(--text-muted)' }}>{riskSummary?.total_assets || 0} assets tracked</span>
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02, y: -1 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleScan('all')}
          disabled={scanning}
          className="group flex items-center gap-2.5 px-5 py-3 rounded-xl text-white font-medium shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 btn-glow"
          style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 50%, #06B6D4 100%)', boxShadow: '0 8px 24px rgba(99,102,241,0.3)' }}
        >
          <Scan className={`w-4 h-4 ${scanning ? 'animate-spin' : 'group-hover:rotate-12 transition-transform'}`} />
          {scanning ? 'Scanning…' : 'Run Full Scan'}
          <ArrowRight className="w-4 h-4 opacity-70 group-hover:translate-x-0.5 transition-transform" />
        </motion.button>
      </motion.div>

      {/* Stat Cards */}
      <motion.div variants={container} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Assets', value: riskSummary?.total_assets || 0, icon: Database, cls: 'neutral', sub: 'Across all scanners', grad: 'from-[#6366F1] to-[#8B5CF6]' },
          { label: 'Critical Risk', value: riskSummary?.risk_counts.critical || 0, icon: AlertTriangle, cls: 'critical', sub: 'Shor-vulnerable public-key crypto', grad: 'from-[#EF4444] to-[#F87171]' },
          { label: 'Warning', value: riskSummary?.risk_counts.warning || 0, icon: Clock, cls: 'warning', sub: 'Weak legacy crypto / reduced margin', grad: 'from-[#F59E0B] to-[#FBBF24]' },
          { label: 'Quantum Safe', value: riskSummary?.risk_counts.safe || 0, icon: CheckCircle, cls: 'safe', sub: 'PQC & AES-256', grad: 'from-[#10B981] to-[#34D399]' },
        ].map((card, i) => (
          <motion.div key={card.label} variants={item} className={`stat-card ${card.cls} group cursor-default`}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-xs font-semibold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>{card.label}</p>
                <p className="text-3xl font-bold mt-2 tracking-tight" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>{card.value}</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{card.sub}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.grad} flex items-center justify-center shadow-md group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                <card.icon className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="mt-4 h-1 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
              <motion.div initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1, delay: 0.5 + i * 0.1, ease: 'easeOut' }} className={`h-full bg-gradient-to-r ${card.grad} rounded-full`} />
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={item} className="card">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Risk Distribution</h3>
            <span className="text-xs px-2.5 py-1 rounded-full font-medium" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>Live</span>
          </div>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={68} outerRadius={96} paddingAngle={4} dataKey="value" stroke="none" animationDuration={900}>
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={COLORS[entry.name.toLowerCase()]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-5 mt-4">
                {pieData.map((entry) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[entry.name.toLowerCase()], boxShadow: `0 0 8px ${COLORS[entry.name.toLowerCase()]}60` }} />
                    <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>{entry.name}: {entry.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[260px] flex flex-col items-center justify-center gap-3 rounded-xl" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px dashed var(--border-color)' }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <Shield className="w-6 h-6" style={{ color: 'var(--text-muted)' }} />
              </div>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Run a scan to see risk distribution</p>
            </div>
          )}
        </motion.div>

        <motion.div variants={item} className="card">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Scan History</h3>
            <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Last {Math.min(scanHistory.length, 5)} scans</span>
          </div>
          {scanHistory.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={scanHistory.slice(-5)}>
                <XAxis dataKey="scan_type" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(99,102,241,0.04)' }} />
                <Bar dataKey="assets_found" fill="#6366F1" radius={[8, 8, 0, 0]} animationDuration={900} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex flex-col items-center justify-center gap-3 rounded-xl" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px dashed var(--border-color)' }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <Clock className="w-6 h-6" style={{ color: 'var(--text-muted)' }} />
              </div>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No scan history yet</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Python project upload */}
      <motion.div variants={item} className="card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Scan Your Python Repository</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Upload a ZIP file. QuantumSafe scans source files without executing your code.</p>
          {uploadMessage && <p className="text-xs mt-2" role="status" style={{ color: 'var(--text-secondary)' }}>{uploadMessage}</p>}
        </div>
        <label className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-white font-medium cursor-pointer disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}>
          <FileKey className="w-4 h-4" /> {scanning ? 'Scanning…' : 'Upload Python ZIP'}
          <input type="file" accept=".zip,application/zip" className="hidden" disabled={scanning} onChange={handleProjectUpload} />
        </label>
      </motion.div>

      {/* Quick Actions */}
      <motion.div variants={item} className="card">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6366F1] to-[#06B6D4] flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <h3 className="font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Quick Actions</h3>
          <span className="ml-auto text-xs" style={{ color: 'var(--text-muted)' }}>Passive • Read-only</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { k: 'code', title: 'Scan Source Code', desc: 'Python, JS, Java, Go', icon: FileKey, grad: 'from-violet-500 to-indigo-500' },
            { k: 'certificate', title: 'Scan Certificates', desc: 'X.509 analysis', icon: Shield, grad: 'from-cyan-500 to-blue-500' },
            { k: 'vpn', title: 'Scan VPN Configs', desc: 'OpenVPN, IPsec, SSH', icon: Lock, grad: 'from-fuchsia-500 to-violet-500' },
            { k: 'firmware', title: 'Scan Firmware', desc: 'Binary signatures', icon: Database, grad: 'from-emerald-500 to-teal-500' },
          ].map((a) => (
            <motion.button
              key={a.k}
              whileHover={{ y: -3, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleScan(a.k)}
              disabled={scanning}
              className="group text-left p-4 rounded-xl border transition-all duration-200 hover:shadow-lg disabled:opacity-60"
              style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
            >
              <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${a.grad} flex items-center justify-center mb-3 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-sm`}>
                <a.icon className="w-4 h-4 text-white" />
              </div>
              <p className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>{a.title}</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{a.desc}</p>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

export default Dashboard;
