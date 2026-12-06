import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Search, 
  Folder, 
  UploadCloud, 
  BrainCircuit, 
  Activity, 
  Server, 
  Users as UsersIcon, 
  ShieldCheck 
} from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import logoMee from '../assets/logo-mee.png';

const Sidebar = () => {
  const { user } = useAuthStore();
  const location = useLocation();
  const currentPath = location.pathname;

  const role = user?.role || 'reader';
  const isAdmin = role === 'admin';
  const isAnalyst = role === 'analyst';

  // Construction dynamique du menu selon le rôle
  const menu = [
    { name: 'Vue d\'ensemble', icon: LayoutDashboard, path: '/dashboard', roles: ['reader', 'analyst', 'admin'] },
    { name: 'Recherche FTS', icon: Search, path: '/search', roles: ['reader', 'analyst', 'admin'] },
    { name: 'Explorateur', icon: Folder, path: '/explorer', roles: ['reader', 'analyst', 'admin'] },
    { name: 'Ingestion & OCR', icon: UploadCloud, path: '/upload', roles: ['analyst', 'admin'] },
    { name: 'Studio ML & IA', icon: BrainCircuit, path: '/ml', roles: ['analyst', 'admin'] },
    { name: 'Monitoring', icon: Activity, path: '/monitoring', roles: ['admin'] },
    { name: 'Pipeline Admin', icon: Server, path: '/pipeline', roles: ['admin'] },
  ].filter(item => item.roles.includes(role));

  const roleBadgeLabel = {
    admin: 'Administrateur',
    analyst: 'Analyste Métier',
    reader: 'Lecteur',
  }[role] || 'Agent';

  const userInitials = (user?.name || user?.email || 'ME')
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside 
      data-testid="sidebar"
      className="w-72 bg-white dark:bg-[#1a1a1a] border-r border-[#cecece] dark:border-[#2e2e2e] flex flex-col h-screen select-none font-sans text-xs transition-colors shrink-0 z-20 shadow-xs"
    >
      {/* Official Ministry Brand Header */}
      <div className="p-4 border-b border-[#eeeeee] dark:border-[#2a2a2a] flex flex-col gap-2.5 bg-[#fcfcfc] dark:bg-[#161616]">
        <div className="bg-white p-2 rounded border border-[#dddddd] dark:border-[#333333] shadow-xs flex items-center justify-center">
          <img 
            src={logoMee} 
            alt="Royaume du Maroc - Ministère de l'Équipement et de l'Eau" 
            className="h-12 w-auto object-contain max-w-full"
          />
        </div>
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] font-extrabold text-[#000091] dark:text-[#cacafb] tracking-wider uppercase">
            GED INTELLIGENTE
          </span>
          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#ececfe] dark:bg-[#000091]/30 text-[#000091] dark:text-[#cacafb] font-bold">
            {roleBadgeLabel.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Navigation Métier */}
      <nav aria-label="Menu principal" className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        <p className="px-3 text-[10px] font-bold text-[#666666] dark:text-[#888888] uppercase tracking-wider mb-2">
          Navigation Métier
        </p>
        {menu.map((item, idx) => {
          const isActive = currentPath === item.path;
          return (
            <Link 
              data-testid={`sidebar-link-${item.path.replace('/', '')}`} 
              key={idx} 
              to={item.path} 
              className={`flex items-center gap-3 px-3 py-2 rounded-sm text-xs transition-all ${
                isActive 
                  ? 'bg-[#f5f5fe] dark:bg-[#000091]/20 text-[#000091] dark:text-[#cacafb] font-bold border-l-4 border-[#000091]' 
                  : 'text-[#3a3a3a] dark:text-[#cccccc] hover:bg-[#f6f6f6] dark:hover:bg-[#252525] hover:text-[#000091] dark:hover:text-white font-medium'
              }`}
            >
              <item.icon aria-hidden="true" size={15} strokeWidth={isActive ? 2.5 : 2} className={isActive ? 'text-[#000091] dark:text-[#cacafb]' : 'text-[#666666] dark:text-[#888888]'} />
              {item.name}
            </Link>
          );
        })}

        {/* Administration & Audit (Exclusivement Administrateur) */}
        {isAdmin && (
          <div className="pt-4 mt-4 border-t border-[#eeeeee] dark:border-[#2a2a2a]">
            <p className="px-3 text-[10px] font-bold text-[#666666] dark:text-[#888888] uppercase tracking-wider mb-2">
              Gouvernance & Sécurité
            </p>
            <Link 
              to="/users" 
              className={`flex items-center gap-3 px-3 py-2 rounded-sm text-xs transition-all ${
                currentPath === '/users' 
                  ? 'bg-[#f5f5fe] dark:bg-[#000091]/20 text-[#000091] dark:text-[#cacafb] font-bold border-l-4 border-[#000091]' 
                  : 'text-[#3a3a3a] dark:text-[#cccccc] hover:bg-[#f6f6f6] dark:hover:bg-[#252525] hover:text-[#000091] font-medium'
              }`}
            >
              <UsersIcon size={15} strokeWidth={2} className={currentPath === '/users' ? 'text-[#000091] dark:text-[#cacafb]' : 'text-[#666666] dark:text-[#888888]'} /> 
              Utilisateurs & RBAC
            </Link>
            <Link 
              to="/audit" 
              className={`flex items-center gap-3 px-3 py-2 rounded-sm text-xs transition-all ${
                currentPath === '/audit' 
                  ? 'bg-[#f5f5fe] dark:bg-[#000091]/20 text-[#000091] dark:text-[#cacafb] font-bold border-l-4 border-[#000091]' 
                  : 'text-[#3a3a3a] dark:text-[#cccccc] hover:bg-[#f6f6f6] dark:hover:bg-[#252525] hover:text-[#000091] font-medium'
              }`}
            >
              <ShieldCheck size={15} strokeWidth={2} className={currentPath === '/audit' ? 'text-[#000091] dark:text-[#cacafb]' : 'text-[#666666] dark:text-[#888888]'} /> 
              Audit & Traçabilité
            </Link>
          </div>
        )}
      </nav>

      {/* User Profile Footer */}
      <div className="p-3 border-t border-[#eeeeee] dark:border-[#2a2a2a] bg-[#fafafa] dark:bg-[#161616]">
        <Link 
          to="/profile" 
          data-testid="sidebar-user-profile" 
          className="flex items-center gap-3 hover:bg-[#f0f0ff] dark:hover:bg-[#222222] p-2 rounded-sm transition-colors cursor-pointer"
        >
          <div className="w-8 h-8 rounded-sm bg-[#000091] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
            {userInitials}
          </div>
          <div className="text-xs overflow-hidden flex-1">
            <p className="font-bold text-[#161616] dark:text-[#f6f6f6] truncate">{user?.name || 'Agent'}</p>
            <p className="text-[10px] text-[#666666] dark:text-[#999999] truncate font-mono">{user?.email || 'session'}</p>
          </div>
        </Link>
      </div>
    </aside>
  );
};

export default Sidebar;
