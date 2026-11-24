import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { api } from '../services/api';
import { useTheme } from '../App';
import { Zap, Timer, HardDrive, Award } from 'lucide-react';

const COLORS = ['#6366F1', '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EC4899', '#14B8A6'];

function Benchmarks() {
  const [benchmarks, setBenchmarks] = useState([]);
  const [selectedMetric, setSelectedMetric] = useState('key_gen');
  const { theme } = useTheme();

  useEffect(() => { loadBenchmarks(); }, []);
  const loadBenchmarks = async () => { try { const data = await api.getBenchmarks(); setBenchmarks(data.benchmarks || []); } catch (e) { console.error(e); } };
  const getKeyGenData = () => benchmarks.filter(b => b.key_gen_time_ms > 0).map((b, i) => ({ name: b.algorithm, value: b.key_gen_time_ms, fill: COLORS[i % COLORS.length] }));
  const getKeySizeData = () => benchmarks.filter(b => b.key_size_bytes > 0).map((b, i) => ({ name: b.algorithm, value: b.key_size_bytes, fill: COLORS[i % COLORS.length] }));
  const getSignatureData = () => benchmarks.filter(b => b.signature_size_bytes > 0).map((b, i) => ({ name: b.algorithm, value: b.signature_size_bytes, fill: COLORS[i % COLORS.length] }));
  const getCiphertextData = () => benchmarks.filter(b => b.ciphertext_size_bytes > 0).map((b, i) => ({ name: b.algorithm, value: b.ciphertext_size_bytes, fill: COLORS[i % COLORS.length] }));
  const getChartData = () => {
    switch (selectedMetric) {
      case 'key_gen': return getKeyGenData();
      case 'key_size': return getKeySizeData();
      case 'signature': return getSignatureData();
      case 'ciphertext': return getCiphertextData();
      default: return getKeyGenData();
    }
  };
  const chartData = getChartData();
  const tooltipStyle = theme === 'dark' ? { background: '#1E293B', border: '1px solid #334155', borderRadius: '12px', color: '#F8FAFC' } : { background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', color: '#0F172A', boxShadow: '0 8px 24px rgba(0,0,0,0.08)' };

  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
  const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };

  return (
    <motion.div initial="hidden" animate="show" variants={container} className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Performance Benchmarks</h1>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>Compare classical vs PQC vs hybrid • <span style={{ color: 'var(--text-muted)' }}>Illustrative reference values — not measured on this machine</span></p>
      </motion.div>

      <motion.div variants={item} className="card">
        <div className="mb-4 rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: 'rgba(245,158,11,0.08)', color: 'var(--text-secondary)', border: '1px solid rgba(245,158,11,0.2)' }}>These values are illustrative reference data embedded with the demo. They are not reproducible local measurements; performance varies by implementation, hardware, compiler, and parameter set.</div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <h3 className="font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>
            <div className="w-1 h-5 rounded-full bg-gradient-to-b from-[#6366F1] to-[#06B6D4]" /> Algorithm Comparison
          </h3>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'key_gen', label: 'Key Gen Time' },
              { key: 'key_size', label: 'Key Size' },
              { key: 'signature', label: 'Signature Size' },
              { key: 'ciphertext', label: 'Ciphertext' },
            ].map((m) => (
              <button key={m.key} onClick={() => setSelectedMetric(m.key)} className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 border" style={{ background: selectedMetric === m.key ? 'linear-gradient(135deg, #6366F1, #8B5CF6)' : 'var(--bg-tertiary)', color: selectedMetric === m.key ? 'white' : 'var(--text-secondary)', borderColor: selectedMetric === m.key ? 'transparent' : 'var(--border-color)', boxShadow: selectedMetric === m.key ? '0 4px 12px rgba(99,102,241,0.25)' : 'none' }}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData}>
              <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} angle={-28} textAnchor="end" height={80} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(99,102,241,0.04)' }} />
              <Bar dataKey="value" radius={[8, 8, 0, 0]} animationDuration={900}>
                {chartData.map((e, i) => <Cell key={e.name} fill={e.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[400px] flex items-center justify-center rounded-xl" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>No benchmark data</div>
        )}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={item} className="lg:col-span-2 card">
          <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Algorithm Details</h3>
          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--border-color)' }}>
            <table className="table">
              <thead><tr><th>Algorithm</th><th>Key Size</th><th>Key Gen</th><th>Operation</th></tr></thead>
              <tbody>
                {benchmarks.map((b, i) => (
                  <motion.tr key={b.algorithm} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}>
                    <td className="font-mono text-xs font-semibold">{b.algorithm}</td>
                    <td className="font-mono text-sm">{b.key_size_bytes} B</td>
                    <td>{b.key_gen_time_ms} ms</td>
                    <td className="text-xs" style={{ color: 'var(--text-secondary)' }}>{b.sign_time_ms ? `Sign ${b.sign_time_ms}ms` : b.encaps_time_ms ? `Encaps ${b.encaps_time_ms}ms` : '—'}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        <motion.div variants={item} className="card">
          <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}><Award className="w-4 h-4 text-[#6366F1]" /> Key Insights</h3>
          <div className="space-y-3">
            {[
              { icon: Timer, label: 'Fastest Key Gen', value: benchmarks.reduce((m, b) => b.key_gen_time_ms < m.key_gen_time_ms ? b : m, benchmarks[0] || {})?.algorithm || '—', sub: benchmarks.length ? `${benchmarks.reduce((m, b) => b.key_gen_time_ms < m.key_gen_time_ms ? b : m, benchmarks[0]).key_gen_time_ms} ms (reference)` : 'No data', color: '#06B6D4' },
              { icon: HardDrive, label: 'Smallest Key', value: benchmarks.reduce((m, b) => b.key_size_bytes < m.key_size_bytes ? b : m, benchmarks[0] || {})?.algorithm || '—', sub: benchmarks.length ? `${Math.min(...benchmarks.map(b => b.key_size_bytes))} bytes (reference)` : 'No data', color: '#10B981' },
              { icon: Zap, label: 'Hybrid Overhead', value: '~0.03ms extra', sub: 'X25519+ML-KEM vs X25519', color: '#8B5CF6' },
              { icon: Award, label: 'Recommendation', value: 'ML-KEM-768', sub: 'Best balance security/perf', color: '#6366F1' },
            ].map((insight) => (
              <div key={insight.label} className="p-3 rounded-xl border flex items-start gap-3 hover:translate-x-0.5 transition-transform" style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-color)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${insight.color}15`, color: insight.color }}>
                  <insight.icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold tracking-wide uppercase" style={{ color: 'var(--text-muted)' }}>{insight.label}</p>
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{insight.value}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{insight.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default Benchmarks;
