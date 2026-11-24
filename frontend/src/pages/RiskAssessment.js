import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Shield, AlertCircle, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { api } from '../services/api';
import { useTheme } from '../App';

const COLORS = { critical: '#EF4444', warning: '#F59E0B', safe: '#10B981' };

function RiskAssessment() {
  const [riskSummary, setRiskSummary] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [heatmap, setHeatmap] = useState({});
  const { theme } = useTheme();

  useEffect(() => { loadData(); }, []);
  const loadData = async () => {
    try {
      const [summary, assessmentsData, heatmapData] = await Promise.all([api.getRiskSummary(), api.getRiskAssessments(), api.getRiskHeatmap()]);
      setRiskSummary(summary); setAssessments(assessmentsData.assessments || []); setHeatmap(heatmapData);
    } catch (e) { console.error(e); }
  };
  const chartData = Object.entries(heatmap).map(([algo, data]) => ({ algorithm: algo, count: data.count, risk: data.risk_level }));
  const criticalAssets = assessments.filter(a => a.risk_level === 'critical');
  const tooltipStyle = theme === 'dark' ? { background: '#1E293B', border: '1px solid #334155', borderRadius: '12px', color: '#F8FAFC' } : { background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', color: '#0F172A', boxShadow: '0 8px 24px rgba(0,0,0,0.08)' };

  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
  const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { type: 'spring', damping: 20, stiffness: 300 } } };

  return (
    <motion.div initial="hidden" animate="show" variants={container} className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Risk Assessment</h1>
        <p className="mt-1.5 text-sm flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
          <Activity className="w-4 h-4" /> Quantum vulnerability analysis • <span style={{ color: 'var(--text-muted)' }}>Harvest-Now-Decrypt-Later risk</span>
        </p>
      </motion.div>

      <motion.div variants={container} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[
          { title: 'Quantum-Broken', count: riskSummary?.risk_counts.critical || 0, desc: 'RSA, ECC, DH, Ed25519, X25519 — Shor-vulnerable', icon: AlertTriangle, cls: 'critical', grad: 'from-red-500 to-rose-400', bg: 'rgba(239,68,68,0.08)' },
          { title: 'Quantum-Weakened', count: riskSummary?.risk_counts.warning || 0, desc: 'AES-128 and legacy weak algorithms; SHA-256 is not classified as weak', icon: AlertCircle, cls: 'warning', grad: 'from-amber-500 to-orange-400', bg: 'rgba(245,158,11,0.08)' },
          { title: 'Quantum-Safe', count: riskSummary?.risk_counts.safe || 0, desc: 'AES-256, SHA-256/384/512 and NIST PQC', icon: Shield, cls: 'safe', grad: 'from-emerald-500 to-teal-400', bg: 'rgba(16,185,129,0.08)' },
        ].map(card => (
          <motion.div key={card.title} variants={item} className={`stat-card ${card.cls} group`}>
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.grad} flex items-center justify-center shadow-md group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 flex-shrink-0`}>
                <card.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>{card.title}</p>
                <p className="text-3xl font-bold tracking-tight" style={{ color: card.cls === 'critical' ? '#EF4444' : card.cls === 'warning' ? '#F59E0B' : '#10B981', fontFamily: 'Outfit' }}>{card.count}</p>
              </div>
            </div>
            <p className="text-xs mt-3.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{card.desc}</p>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={item} className="card">
          <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>
            <div className="w-1 h-5 rounded-full bg-gradient-to-b from-[#6366F1] to-[#8B5CF6]" /> Risk by Algorithm
          </h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} layout="vertical">
                <XAxis type="number" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="algorithm" stroke="var(--text-muted)" fontSize={12} width={110} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(99,102,241,0.04)' }} />
                <Bar dataKey="count" radius={[0, 10, 10, 0]} animationDuration={900}>
                  {chartData.map((e) => <Cell key={e.algorithm} fill={COLORS[e.risk] || COLORS.safe} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex flex-col items-center justify-center gap-3 rounded-xl" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No risk data available — run a scan</p>
            </div>
          )}
        </motion.div>

        <motion.div variants={item} className="card flex flex-col">
          <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>
            <div className="w-1 h-5 rounded-full bg-gradient-to-b from-[#06B6D4] to-[#6366F1]" /> Quantum Risk Score
          </h3>
          <div className="flex-1 flex flex-col items-center justify-center py-4">
            <div className="relative">
              <svg className="w-48 h-48 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="var(--border-color)" strokeWidth="8" />
                <motion.circle
                  cx="50" cy="50" r="45" fill="none"
                  stroke={riskSummary?.risk_score > 0.7 ? '#EF4444' : riskSummary?.risk_score > 0.4 ? '#F59E0B' : '#10B981'}
                  strokeWidth="8" strokeLinecap="round"
                  initial={{ strokeDasharray: '0 283' }}
                  animate={{ strokeDasharray: `${(riskSummary?.risk_score || 0) * 283} 283` }}
                  transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
                  style={{ filter: 'drop-shadow(0 0 6px rgba(99,102,241,0.2))' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6, type: 'spring' }} className="text-4xl font-bold" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>{riskSummary?.risk_score ?? 0}</motion.span>
                <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>out of 1.0</span>
              </div>
            </div>
            <p className="mt-4 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              {riskSummary?.risk_score > 0.7 ? 'High exposure — act now' : riskSummary?.risk_score > 0.4 ? 'Moderate exposure — plan migration' : 'Low exposure — maintain'}
            </p>
          </div>
        </motion.div>
      </div>

      <motion.div variants={item} className="card">
        <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>
          <AlertTriangle className="w-4 h-4 text-[#EF4444]" /> Critical Findings
          {criticalAssets.length > 0 && <span className="ml-auto text-xs px-2.5 py-1 rounded-full font-medium" style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: '#EF4444' }}>{criticalAssets.length} urgent</span>}
        </h3>
        {criticalAssets.length > 0 ? (
          <div className="space-y-3">
            {criticalAssets.slice(0, 5).map((asset, i) => (
              <motion.div key={asset.asset_id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }} className="p-4 rounded-xl border-l-[3px] transition-all duration-200 hover:translate-x-1 hover:shadow-md" style={{ backgroundColor: 'var(--bg-tertiary)', borderLeftColor: '#EF4444', borderTop: '1px solid var(--border-color)', borderRight: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{asset.algorithm}</p>
                    <p className="text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{asset.quantum_threat}</p>
                  </div>
                  <span className="badge badge-critical flex-shrink-0">{asset.risk_level}</span>
                </div>
                <p className="text-xs mt-2.5 px-2.5 py-1.5 rounded-lg inline-block" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)', border: '1px solid var(--border-color)' }}>
                  Impact: {asset.impact}
                </p>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 rounded-xl border-2 border-dashed flex flex-col items-center gap-2" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-tertiary)' }}>
            <Shield className="w-8 h-8" style={{ color: '#10B981' }} />
            <p className="font-medium" style={{ color: 'var(--text-secondary)' }}>No critical findings</p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Run a scan to assess risk</p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

export default RiskAssessment;
