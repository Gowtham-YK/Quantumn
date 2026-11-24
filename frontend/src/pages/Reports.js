import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Database, GitBranch, Eye, Sparkles } from 'lucide-react';
import { api } from '../services/api';

function Reports() {
  const [cbom, setCbom] = useState(null);
  const [rollbackPlans, setRollbackPlans] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activePreview, setActivePreview] = useState(null);

  const handleExportCBOM = async () => {
    setLoading(true);
    try { const data = await api.exportCBOM(); setCbom(data); setActivePreview('cbom'); const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'pqc-cbom-cyclonedx.json'; a.click(); URL.revokeObjectURL(url); } catch (e) { console.error(e); } setLoading(false);
  };
  const handleExportRollback = async () => {
    setLoading(true);
    try { const data = await api.exportRollbackPlans(); setRollbackPlans(data); setActivePreview('rollback'); const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'rollback-plans.json'; a.click(); URL.revokeObjectURL(url); } catch (e) { console.error(e); } setLoading(false);
  };
  const handleExportMigrationPlan = async () => {
    setLoading(true);
    try { const data = await api.getMigrationRoadmap(); setCbom(data); setActivePreview('roadmap'); const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'migration-roadmap.json'; a.click(); URL.revokeObjectURL(url); } catch (e) { console.error(e); } setLoading(false);
  };

  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
  const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };

  const previewData = activePreview === 'cbom' ? cbom : activePreview === 'rollback' ? rollbackPlans : activePreview === 'roadmap' ? cbom : null;

  return (
    <motion.div initial="hidden" animate="show" variants={container} className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Reports & Export</h1>
        <p className="mt-1.5 text-sm flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
          <Sparkles className="w-4 h-4 text-[#6366F1]" /> Generate and download assessment reports • <span style={{ color: 'var(--text-muted)' }}>CycloneDX, migration plans, rollback playbooks</span>
        </p>
      </motion.div>

      <motion.div variants={container} className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {[
          { title: 'CBOM Export', desc: 'Cryptographic Bill of Materials in CycloneDX 1.4', icon: Database, grad: 'from-[#6366F1] to-[#06B6D4]', btn: 'Download JSON', action: handleExportCBOM },
          { title: 'Migration Roadmap', desc: 'Phased migration plan with timeline & priorities', icon: GitBranch, grad: 'from-[#8B5CF6] to-[#EC4899]', btn: 'Download JSON', action: handleExportMigrationPlan },
          { title: 'Rollback Plans', desc: 'Auto-generated playbooks for each migration', icon: FileText, grad: 'from-[#F59E0B] to-[#EF4444]', btn: 'Download JSON', action: handleExportRollback },
        ].map((card) => (
          <motion.div key={card.title} variants={item} whileHover={{ y: -4, scale: 1.01 }} whileTap={{ scale: 0.98 }} onClick={card.action} className="card cursor-pointer group text-center">
            <div className={`w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br ${card.grad} flex items-center justify-center mb-4 shadow-md group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
              <card.icon className="w-7 h-7 text-white" />
            </div>
            <h3 className="font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>{card.title}</h3>
            <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{card.desc}</p>
            <button disabled={loading} className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-medium shadow-md group-hover:shadow-lg transition-all" style={{ background: `linear-gradient(135deg, ${card.grad.includes('6366F1') ? '#6366F1, #8B5CF6' : card.grad.includes('8B5CF6') ? '#8B5CF6, #EC4899' : '#F59E0B, #EF4444'})` }}>
              <Download className="w-4 h-4" /> {card.btn}
            </button>
          </motion.div>
        ))}
      </motion.div>

      <motion.div variants={item} className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>
            <Eye className="w-4 h-4 text-[#6366F1]" /> Report Preview
            {previewData && <span className="ml-2 text-xs px-2 py-1 rounded-full font-medium" style={{ backgroundColor: 'rgba(99,102,241,0.1)', color: '#6366F1' }}>{activePreview}</span>}
          </h3>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{previewData ? `${JSON.stringify(previewData).length} chars • JSON` : 'No preview'}</span>
        </div>
        <div className="rounded-xl p-4 font-mono text-xs overflow-auto max-h-[380px] border" style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
          {previewData ? (
            <motion.pre initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="whitespace-pre-wrap break-words">{JSON.stringify(previewData, null, 2)}</motion.pre>
          ) : (
            <div className="text-center py-12 flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                <FileText className="w-6 h-6" style={{ color: 'var(--text-muted)' }} />
              </div>
              <p className="font-medium" style={{ color: 'var(--text-secondary)' }}>Click an export card to preview</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>JSON will appear here and download automatically</p>
            </div>
          )}
        </div>
      </motion.div>

      <motion.div variants={item} className="card">
        <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>About the Reports</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-4 rounded-xl" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
            <h4 className="font-semibold text-sm flex items-center gap-2" style={{ color: 'var(--text-primary)' }}><Database className="w-4 h-4 text-[#6366F1]" /> CBOM (CycloneDX)</h4>
            <ul className="mt-3 space-y-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <li>• CycloneDX 1.4 compatible format</li>
              <li>• Lists all discovered cryptographic assets</li>
              <li>• Includes algorithm, key size, risk level</li>
              <li>• Enterprise-ready for integration</li>
            </ul>
          </div>
          <div className="p-4 rounded-xl" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
            <h4 className="font-semibold text-sm flex items-center gap-2" style={{ color: 'var(--text-primary)' }}><GitBranch className="w-4 h-4 text-[#8B5CF6]" /> Rollback Plans</h4>
            <ul className="mt-3 space-y-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <li>• Step-by-step migration procedures</li>
              <li>• Backup and verification commands</li>
              <li>• Canary deployment strategy</li>
              <li>• Monitoring checklist & triggers</li>
            </ul>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default Reports;
