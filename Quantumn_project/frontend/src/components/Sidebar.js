import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Database, AlertTriangle, GitBranch, BarChart3, FileText, Shield, ChevronLeft, Sun, Moon, Zap } from 'lucide-react';
import { useTheme } from '../App';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, desc: 'Overview & scans' },
  { path: '/inventory', label: 'Crypto Inventory', icon: Database, desc: 'All assets' },
  { path: '/risk', label: 'Risk Assessment', icon: AlertTriangle, desc: 'Quantum risk' },
  { path: '/migration', label: 'Migration Planner', icon: GitBranch, desc: 'Roadmap' },
  { path: '/benchmarks', label: 'Benchmarks', icon: BarChart3, desc: 'Performance' },
  { path: '/reports', label: 'Reports & Export', icon: FileText, desc: 'CBOM & plans' },
];

function Sidebar({ collapsed, setCollapsed }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <aside
      className={`fixed left-0 top-0 h-full flex flex-col z-30 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] border-r backdrop-blur-xl ${
        collapsed ? 'w-[72px]' : 'w-64'
      }`}
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderColor: 'var(--border-color)',
        boxShadow: '4px 0 24px rgba(0,0,0,0.04)',
      }}
    >
      {/* Header */}
      <div className="p-4 border-b flex items-center gap-3" style={{ borderColor: 'var(--border-color)' }}>
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6366F1] via-[#8B5CF6] to-[#06B6D4] flex items-center justify-center shadow-glow-indigo flex-shrink-0 animate-pulse-glow">
          <Shield className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="flex-1 min-w-0 animate-fade-in">
            <h1 className="text-[15px] font-bold leading-none" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit' }}>
              PQC Toolkit
            </h1>
            <p className="text-[11px] font-medium tracking-wide" style={{ color: 'var(--text-muted)' }}>
              Quantum-Safe Migration
            </p>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 hover:scale-105 flex-shrink-0"
          style={{
            backgroundColor: 'var(--bg-tertiary)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-color)',
          }}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft className={`w-4 h-4 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 overflow-y-auto">
        <ul className="space-y-1.5">
          {navItems.map((item, idx) => (
            <li key={item.path} className="animate-slide-right" style={{ animationDelay: `${idx * 40}ms` }}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 relative overflow-hidden ${
                    collapsed ? 'justify-center' : ''
                  } ${
                    isActive
                      ? 'text-white shadow-md'
                      : ''
                  }`
                }
                style={({ isActive }) => ({
                  background: isActive
                    ? 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)'
                    : 'transparent',
                  color: isActive ? 'white' : 'var(--text-secondary)',
                  boxShadow: isActive ? '0 4px 16px rgba(99,102,241,0.3)' : 'none',
                })}
                title={collapsed ? item.label : undefined}
              >
                <item.icon className="w-5 h-5 flex-shrink-0 transition-transform duration-200 group-hover:scale-110" />
                {!collapsed && (
                  <div className="flex-1 min-w-0 text-left">
                    <span className="font-medium text-[13.5px] leading-none block">{item.label}</span>
                    <span className="text-[11px] opacity-70 leading-none" style={{ color: 'inherit' }}>
                      {item.desc}
                    </span>
                  </div>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        {!collapsed && (
          <div className="mt-6 mx-1 p-4 rounded-xl animate-slide-up stagger-4" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.06))', border: '1px solid rgba(99,102,241,0.12)' }}>
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-[#6366F1]" />
              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Quantum Ready?</span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              NIST PQC standards are here. Start your migration today.
            </p>
          </div>
        )}
      </nav>

      {/* Footer actions */}
      <div className="p-3 border-t space-y-3" style={{ borderColor: 'var(--border-color)' }}>
        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 hover:scale-[1.02] ${collapsed ? 'justify-center' : ''}`}
          style={{
            backgroundColor: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-secondary)',
          }}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-300" style={{ backgroundColor: theme === 'dark' ? '#1E293B' : '#FEF3C7', color: theme === 'dark' ? '#F59E0B' : '#D97706' }}>
            {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </div>
          {!collapsed && (
            <div className="flex-1 text-left">
              <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </span>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {theme === 'dark' ? 'Quantum dark' : 'Lab light'}
              </p>
            </div>
          )}
          {!collapsed && (
            <div className="w-9 h-5 rounded-full p-0.5 flex items-center transition-colors duration-300" style={{ backgroundColor: theme === 'dark' ? '#6366F1' : '#E2E8F0', justifyContent: theme === 'dark' ? 'flex-end' : 'flex-start' }}>
              <div className="w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300" />
            </div>
          )}
        </button>

        {/* Status */}
        <div className={`rounded-xl p-3 flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`} style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
          <div className="relative flex-shrink-0">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping opacity-30" />
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>All Systems Operational</p>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Passive scan • No changes</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
