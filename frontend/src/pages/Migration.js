import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GitBranch, ChevronRight, Download, Clock, Flag, Layers } from 'lucide-react';
import { api } from '../services/api';

function Migration() {
  const [roadmap, setRoadmap] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedPhase, setSelectedPhase] = useState(1);

  useEffect(() => { loadData(); }, []);
  const loadData = async () => {
    try { const [roadmapData, recsData] = await Promise.all([api.getMigrationRoadmap(), api.getRecommendations()]); setRoadmap(roadmapData); setRecommendations(recsData.recommendations || []); } catch (e) { console.error(e); }
  };
  const phaseNames = { 1: 'Inventory & Crypto-Agility', 2: 'Hybrid Deployment', 3: 'Full PQC Migration', 4: 'Decommission Classical' };
  const totalTasks = recommendations.length;
  const tasksForPhase = (phase) => recommendations.filter(r => r.phase === phase).length;
  const phaseIcons = { 1: Layers, 2: GitBranch, 3: Flag, 4: Clock };
  const currentPhaseRecs = recommendations.filter(r => r.phase === selectedPhase);
  const getPriorityColor = (p) => p === 'HIGH' ? '#EF4444' : p === 'MEDIUM' ? '#F59E0B' : '#10B981';
  const handleExportPlan = async () => {
    try { const data = await api.exportRollbackPlans(); const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'migration-plan.json'; a.click(); URL.revokeObjectURL(url); } catch (e) { console.error(e); }
  };
  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.07 } } };
  const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };

  return (
    <motion.div initial="hidden" animate="show" variants={container} className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Migration Planner</h1>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>Phased roadmap to post-quantum cryptography • {recommendations.length} migrations planned</p>
        </div>
        <motion.button whileHover={{ scale: 1.02, y: -1 }} whileTap={{ scale: 0.98 }} onClick={handleExportPlan} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white font-medium shadow-md" style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}>
          <Download className="w-4 h-4" /> Export Plan
        </motion.button>
      </motion.div>

      <motion.div variants={item} className="card">
        <h3 className="font-semibold mb-6 flex items-center gap-2" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>
          <div className="w-1 h-5 rounded-full bg-gradient-to-b from-[#6366F1] to-[#06B6D4]" /> Migration Roadmap
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((phase) => {
            const Icon = phaseIcons[phase];
            const active = selectedPhase === phase;
            return (
              <motion.div key={phase} whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }} onClick={() => setSelectedPhase(phase)} className="p-4 rounded-xl cursor-pointer transition-all duration-200" style={{ backgroundColor: active ? 'rgba(99,102,241,0.08)' : 'var(--bg-tertiary)', border: `1px solid ${active ? 'rgba(99,102,241,0.25)' : 'var(--border-color)'}`, boxShadow: active ? '0 8px 24px rgba(99,102,241,0.15)' : 'none' }}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: active ? 'linear-gradient(135deg, #6366F1, #8B5CF6)' : 'var(--bg-secondary)', color: active ? 'white' : 'var(--text-muted)' }}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: active ? '#6366F1' : 'var(--text-muted)' }}>Phase {phase}</span>
                  </div>
                  <span className="text-sm font-bold" style={{ color: active ? '#6366F1' : 'var(--text-primary)' }}>{tasksForPhase(phase)} tasks</span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <motion.div initial={{ width: 0 }} animate={{ width: `${totalTasks ? (tasksForPhase(phase) / totalTasks) * 100 : 0}%` }} transition={{ duration: 1, delay: phase * 0.1 }} className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, #6366F1, #8B5CF6, #06B6D4)' }} />
                </div>
                <p className="text-xs font-medium mt-3 leading-snug" style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{phaseNames[phase]}</p>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={item} className="lg:col-span-2 card">
          <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Phase {selectedPhase}: {phaseNames[selectedPhase]}</h3>
          {currentPhaseRecs.length > 0 ? (
            <div className="space-y-3">
              {currentPhaseRecs.map((rec, i) => (
                <motion.div key={rec.asset_id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="p-4 rounded-xl border hover:shadow-md transition-all duration-200 hover:translate-x-1" style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-color)' }}>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs px-2.5 py-1 rounded-lg font-medium border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>{rec.current_algorithm}</span>
                        <ChevronRight className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                        <span className="font-mono text-xs px-2.5 py-1 rounded-lg font-medium border" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.12), rgba(139,92,246,0.12))', borderColor: 'rgba(99,102,241,0.2)', color: '#6366F1' }}>{rec.recommended_algorithm}</span>
                      </div>
                      <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{rec.description}</p>
                      {rec.hybrid_option && <p className="text-xs mt-1.5 px-2 py-1 rounded-full inline-block" style={{ backgroundColor: 'rgba(6,182,214,0.08)', color: '#06B6D4', border: '1px solid rgba(6,182,214,0.15)' }}>Hybrid: {rec.hybrid_option}</p>}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full border" style={{ color: getPriorityColor(rec.priority), backgroundColor: `${getPriorityColor(rec.priority)}14`, borderColor: `${getPriorityColor(rec.priority)}30` }}>{rec.priority}</span>
                      <span className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)', border: '1px solid var(--border-color)' }}>{rec.effort}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 rounded-xl border-2 border-dashed" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-tertiary)' }}>
              <p className="font-medium" style={{ color: 'var(--text-secondary)' }}>No recommendations for this phase</p>
              <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Select another phase</p>
            </div>
          )}
        </motion.div>

        <motion.div variants={item} className="card">
          <h3 className="font-semibold mb-5" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Summary</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
              <div><p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Total Migrations</p><p className="text-2xl font-bold" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>{recommendations.length}</p></div>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] flex items-center justify-center"><Layers className="w-5 h-5 text-white" /></div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl border" style={{ backgroundColor: 'rgba(239,68,68,0.06)', borderColor: 'rgba(239,68,68,0.15)' }}>
              <div><p className="text-xs font-medium" style={{ color: '#991B1B' }}>High Priority</p><p className="text-2xl font-bold" style={{ color: '#EF4444' }}>{recommendations.filter(r => r.priority === 'HIGH').length}</p></div>
              <Flag className="w-5 h-5" style={{ color: '#EF4444' }} />
            </div>
            <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Estimated Timeline</p>
              <p className="text-sm font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>{roadmap?.estimated_timeline || 'N/A'}</p>
            </div>
          </div>
          <div className="mt-6 pt-5 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <h4 className="text-xs font-semibold tracking-widest uppercase mb-3" style={{ color: 'var(--text-muted)' }}>Phase Breakdown</h4>
            {Object.entries(roadmap?.phases || {}).map(([phase, data]) => (
              <div key={phase} className="flex items-center justify-between py-2">
                <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>Phase {phase} • {phaseNames[phase]}</span>
                <span className="text-sm font-semibold px-2 py-1 rounded-full text-xs" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>{data.tasks} tasks</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default Migration;
