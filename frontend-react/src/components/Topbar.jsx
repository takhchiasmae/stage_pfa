import React, { useState, useEffect, useRef } from 'react';
import { Bell, Moon, Sun, LogOut, ShieldCheck, Eye, CheckCircle2, AlertTriangle, Database, Shield, ChevronRight, X, FileText, Sparkles } from 'lucide-react';
import useUIStore from '../store/useUIStore';
import useAuthStore from '../store/useAuthStore';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';

const Topbar = () => {
  const isDarkMode = useUIStore((state) => state.isDarkMode);
  const toggleDarkMode = useUIStore((state) => state.toggleDarkMode);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'ingestion', 'alerts'
  const notifRef = useRef(null);

  const role = user?.role || 'reader';

  const fetchNotifications = async () => {
    try {
      const res = await apiClient.get('/api/v1/system/notifications');
      const data = res.data || [];
      setNotifications(data);
      setUnreadCount(data.length);
    } catch (err) {
      console.warn("Notifications non disponibles", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);

    const handleRefresh = () => fetchNotifications();
    window.addEventListener('notification-refresh', handleRefresh);

    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      clearInterval(interval);
      window.removeEventListener('notification-refresh', handleRefresh);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNotificationClick = (link) => {
    setNotificationsOpen(false);
    if (link) navigate(link);
  };

  const markAllAsRead = () => {
    setUnreadCount(0);
  };

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'ingestion') return n.category === 'ingestion';
    if (activeTab === 'alerts') return n.category === 'anomaly' || n.category === 'security';
    return true;
  });

  const ingestionCount = notifications.filter(n => n.category === 'ingestion').length;
  const alertsCount = notifications.filter(n => n.category === 'anomaly' || n.category === 'security').length;

  return (
    <header data-testid="topbar" className="h-16 border-b border-[#dddddd] dark:border-[#2a2a2a] bg-[#ffffff] dark:bg-[#1a1a1a] flex items-center justify-between px-8 shadow-xs relative z-40 select-none">
      <div className="flex items-center gap-3">
        <span className="fr-pulse-dot"></span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#008941] dark:text-[#52e396] uppercase tracking-wider">
            Services Opérationnels
          </span>
          <span className="text-xs text-[#dddddd] dark:text-[#444444]">|</span>
          <span className="text-xs text-[#666666] dark:text-[#aaaaaa] hidden sm:inline">
            Instance Souveraine MEE (Décret n° 2-22-431)
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 text-[#666666] dark:text-[#cccccc] relative">
        {role === 'reader' && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#ececfe] dark:bg-[#000091]/30 border border-[#cacafb] dark:border-[#000091] text-[#000091] dark:text-[#cacafb] text-[11px] font-bold">
            <Eye size={13} />
            <span>Mode Consultation (Lecteur)</span>
          </div>
        )}

        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#f5f5fe] dark:bg-[#000091]/30 border border-[#cacafb] dark:border-[#000091] text-[#000091] dark:text-[#cacafb] text-[11px] font-bold">
          <ShieldCheck size={13} />
          <span>Environnement Certifié CNDP</span>
        </div>

        <button 
          aria-label={isDarkMode ? "Passer en mode clair" : "Passer en mode sombre"}
          onClick={toggleDarkMode}
          className="p-1.5 rounded-sm hover:bg-[#f5f5fe] dark:hover:bg-[#252525] hover:text-[#000091] dark:hover:text-white transition-colors cursor-pointer"
        >
          {isDarkMode ? <Sun aria-hidden="true" size={17} /> : <Moon aria-hidden="true" size={17} />}
        </button>

        {/* Bouton Cloche & Badge dynamique de notifications */}
        <div className="relative" ref={notifRef}>
          <button 
            aria-label="Notifications" 
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              if (!notificationsOpen) markAllAsRead();
            }} 
            data-testid="topbar-notifications-btn" 
            className={`p-1.5 rounded-sm transition-colors relative cursor-pointer ${
              notificationsOpen 
                ? 'bg-[#ececfe] text-[#000091] dark:bg-[#000091]/40 dark:text-[#cacafb]' 
                : 'hover:bg-[#f5f5fe] dark:hover:bg-[#252525] hover:text-[#000091] dark:hover:text-white'
            }`}
          >
            <Bell aria-hidden="true" size={17} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#e1000f] text-white text-[9px] font-black flex items-center justify-center shadow-xs">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Menu déroulant des notifications réelles */}
          {notificationsOpen && (
            <div className="absolute right-0 top-12 w-[420px] bg-white dark:bg-[#1e1e1e] border border-[#dddddd] dark:border-[#333333] rounded-md shadow-2xl text-xs z-50 overflow-hidden">
              <div className="flex items-center justify-between p-3.5 border-b border-[#eeeeee] dark:border-[#2a2a2a] bg-[#fcfcfc] dark:bg-[#181818]">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-[#000091] dark:text-[#cacafb]">Notifications Système MEE</span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-[#ececfe] text-[#000091] font-bold">
                    {notifications.length} actives
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={markAllAsRead} 
                    className="text-[10px] text-[#888888] hover:text-[#000091] hover:underline cursor-pointer"
                  >
                    Tout marquer lu
                  </button>
                  <button 
                    onClick={() => setNotificationsOpen(false)}
                    className="p-1 text-[#888888] hover:text-[#161616] dark:hover:text-white cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              {/* Onglets de filtrage */}
              <div className="flex border-b border-[#eeeeee] dark:border-[#2a2a2a] bg-[#f8f8f8] dark:bg-[#161616] px-2 py-1 gap-1 text-[11px]">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                    activeTab === 'all' 
                      ? 'bg-white dark:bg-[#252525] text-[#000091] dark:text-[#cacafb] font-bold shadow-xs' 
                      : 'text-[#666666] dark:text-[#888888] hover:text-[#161616]'
                  }`}
                >
                  Toutes ({notifications.length})
                </button>
                <button
                  onClick={() => setActiveTab('ingestion')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                    activeTab === 'ingestion' 
                      ? 'bg-white dark:bg-[#252525] text-[#008941] dark:text-[#52e396] font-bold shadow-xs' 
                      : 'text-[#666666] dark:text-[#888888] hover:text-[#161616]'
                  }`}
                >
                  <FileText size={11} /> Ingestions ({ingestionCount})
                </button>
                <button
                  onClick={() => setActiveTab('alerts')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                    activeTab === 'alerts' 
                      ? 'bg-white dark:bg-[#252525] text-[#b34000] dark:text-[#ff9574] font-bold shadow-xs' 
                      : 'text-[#666666] dark:text-[#888888] hover:text-[#161616]'
                  }`}
                >
                  <AlertTriangle size={11} /> Alertes ({alertsCount})
                </button>
              </div>

              {/* Liste des notifications */}
              <div className="divide-y divide-[#eeeeee] dark:divide-[#2a2a2a] max-h-88 overflow-y-auto">
                {filteredNotifications.length === 0 ? (
                  <p className="p-6 text-center text-[#888888] text-[11px]">Aucune notification dans cette rubrique.</p>
                ) : (
                  filteredNotifications.map((n) => {
                    const iconMap = {
                      success: <CheckCircle2 size={16} className="text-[#008941] shrink-0" />,
                      warning: <AlertTriangle size={16} className="text-[#b34000] shrink-0" />,
                      security: <Shield size={16} className="text-[#6e44ff] shrink-0" />,
                      info: <Database size={16} className="text-[#000091] shrink-0" />
                    };

                    return (
                      <div 
                        key={n.id} 
                        onClick={() => handleNotificationClick(n.link)}
                        className="p-3 hover:bg-[#f6f6f6] dark:hover:bg-[#252525] transition-colors cursor-pointer flex items-start gap-3"
                      >
                        <div className="mt-0.5">{iconMap[n.type] || iconMap.info}</div>
                        <div className="flex-1 space-y-0.5 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#161616] dark:text-[#f6f6f6] text-[11px] truncate">{n.title}</span>
                            <span className="text-[10px] text-[#888888] font-mono shrink-0">{n.time}</span>
                          </div>
                          <p className="text-[#666666] dark:text-[#aaaaaa] text-[11px] leading-snug line-clamp-2">{n.message}</p>
                        </div>
                        <ChevronRight size={13} className="text-[#aaaaaa] self-center shrink-0" />
                      </div>
                    );
                  })
                )}
              </div>

              <div className="p-2.5 bg-[#f6f6f6] dark:bg-[#161616] border-t border-[#eeeeee] dark:border-[#2a2a2a] text-center">
                <button 
                  onClick={() => { setNotificationsOpen(false); navigate('/audit'); }} 
                  className="text-[11px] font-bold text-[#000091] dark:text-[#cacafb] hover:underline"
                >
                  Consulter tout le journal d'audit & traçabilité →
                </button>
              </div>
            </div>
          )}
        </div>

        <button 
          aria-label="Se déconnecter" 
          onClick={handleLogout} 
          className="p-1.5 rounded-sm hover:bg-[#fee9e5] dark:hover:bg-red-950/40 text-[#666666] hover:text-[#e1000f] transition-colors ml-1 cursor-pointer"
        >
          <LogOut aria-hidden="true" size={17} />
        </button>
      </div>
    </header>
  );
};

export default Topbar;
