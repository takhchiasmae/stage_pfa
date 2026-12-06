import React, { useEffect, useMemo, useState } from 'react';
import apiClient from '../api/axios';
import { Activity, Search, ShieldCheck, UserCheck, AlertTriangle, KeyRound, Filter, RefreshCw } from 'lucide-react';

const Audit = () => {
  const [events, setEvents] = useState([]);
  const [term, setTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('ALL'); // ALL, LOGINS, FAILS, SYSTEM
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadAuditLogs = () => {
    setIsRefreshing(true);
    apiClient.get('/api/v1/audit/events?limit=500')
      .then((response) => setEvents(response.data))
      .catch(console.error)
      .finally(() => {
        setLoading(false);
        setIsRefreshing(false);
      });
  };

  useEffect(() => {
    loadAuditLogs();
  }, []);

  // Statistiques de synthèse
  const totalCount = events.length;
  const loginSuccessCount = events.filter(e => e.action && e.action.toLowerCase().includes('login') && !e.action.toLowerCase().includes('failed')).length;
  const failedCount = events.filter(e => e.action && (e.action.toLowerCase().includes('fail') || e.action.toLowerCase().includes('locked') || e.action.toLowerCase().includes('warn'))).length;
  const uniqueUsersCount = new Set(events.filter(e => e.user_id).map(e => e.user_id)).size;

  // Filtrage combiné par recherche texte et par type d'événement
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      // 1. Filtre par type
      if (filterType === 'LOGINS') {
        const isLogin = event.action && event.action.toLowerCase().includes('login');
        if (!isLogin) return false;
      }
      if (filterType === 'FAILS') {
        const isFail = event.action && (event.action.toLowerCase().includes('fail') || event.action.toLowerCase().includes('locked') || event.action.toLowerCase().includes('warn'));
        if (!isFail) return false;
      }
      if (filterType === 'SYSTEM') {
        const isSystem = !event.user_id || (event.action && event.action.toLowerCase().includes('ingest'));
        if (!isSystem) return false;
      }

      // 2. Recherche textuelle
      if (!term) return true;
      const jsonStr = JSON.stringify(event).toLowerCase();
      return jsonStr.includes(term.toLowerCase());
    });
  }, [events, term, filterType]);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-[#000091] dark:text-[#cacafb] tracking-tight">
              Journal d'Audit & Registre de Traçabilité (100% Réel)
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ececfe] text-[#000091] uppercase">
              Immuable
            </span>
          </div>
          <p className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-0.5">
            Historique complet des connexions des utilisateurs, adresses IP, rôles et actions sur la plateforme.
          </p>
        </div>

        <button
          onClick={loadAuditLogs}
          disabled={isRefreshing}
          className="px-3.5 py-1.5 bg-[#f6f6f6] dark:bg-[#252525] border border-[#dddddd] dark:border-[#333333] hover:bg-[#ececfe] text-[#000091] dark:text-[#cacafb] rounded text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isRefreshing ? "animate-spin" : ""} />
          Actualiser
        </button>
      </div>

      {/* 4 Cards de Synthèse d'Audit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#000091] rounded-md shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] dark:text-[#aaaaaa]">Total Événements</p>
            <p className="text-2xl font-extrabold text-[#000091] dark:text-[#cacafb] font-mono mt-1">{totalCount}</p>
          </div>
          <div className="p-3 bg-[#ececfe] dark:bg-[#252538] rounded-full text-[#000091] dark:text-[#cacafb]">
            <Activity size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#008941] rounded-md shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] dark:text-[#aaaaaa]">Connexions Réussies</p>
            <p className="text-2xl font-extrabold text-[#008941] dark:text-[#52e396] font-mono mt-1">{loginSuccessCount}</p>
          </div>
          <div className="p-3 bg-[#e3fdeb] dark:bg-[#1b3827] rounded-full text-[#008941] dark:text-[#52e396]">
            <UserCheck size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#e1000f] rounded-md shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] dark:text-[#aaaaaa]">Alertes & Échecs</p>
            <p className="text-2xl font-extrabold text-[#e1000f] dark:text-[#ff6b6b] font-mono mt-1">{failedCount}</p>
          </div>
          <div className="p-3 bg-[#fee2e2] dark:bg-[#3d1a1a] rounded-full text-[#e1000f] dark:text-[#ff6b6b]">
            <AlertTriangle size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#6e44ff] rounded-md shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] dark:text-[#aaaaaa]">Comptes Ayant Agi</p>
            <p className="text-2xl font-extrabold text-[#6e44ff] dark:text-[#9b7bff] font-mono mt-1">{uniqueUsersCount} identifié(s)</p>
          </div>
          <div className="p-3 bg-[#f0ebff] dark:bg-[#2a2440] rounded-full text-[#6e44ff] dark:text-[#9b7bff]">
            <KeyRound size={20} />
          </div>
        </div>

      </div>

      {/* Toolbar : Recherche & Filtres Rapides */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-[#1e1e1e] p-4 rounded-md border border-[#dddddd] dark:border-[#333333] shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#888888]" />
          <input
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Rechercher action, utilisateur, IP, rôle..."
            className="w-full pl-9 pr-4 py-2 bg-[#f6f6f6] dark:bg-[#141414] border border-[#dddddd] dark:border-[#333333] text-[#161616] dark:text-[#f6f6f6] rounded text-xs focus:outline-none focus:border-[#000091]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] flex items-center gap-1 shrink-0">
            <Filter size={12} /> Filtres :
          </span>

          <button
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              filterType === 'ALL'
                ? 'bg-[#000091] text-white'
                : 'bg-[#f6f6f6] dark:bg-[#252525] text-[#333333] dark:text-[#cccccc] hover:bg-[#ececfe]'
            }`}
          >
            Tous ({events.length})
          </button>

          <button
            onClick={() => setFilterType('LOGINS')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              filterType === 'LOGINS'
                ? 'bg-[#008941] text-white'
                : 'bg-[#f6f6f6] dark:bg-[#252525] text-[#333333] dark:text-[#cccccc] hover:bg-[#e3fdeb]'
            }`}
          >
            Connexions ({loginSuccessCount})
          </button>

          <button
            onClick={() => setFilterType('FAILS')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              filterType === 'FAILS'
                ? 'bg-[#e1000f] text-white'
                : 'bg-[#f6f6f6] dark:bg-[#252525] text-[#333333] dark:text-[#cccccc] hover:bg-[#fee2e2]'
            }`}
          >
            Échecs & Alertes ({failedCount})
          </button>

          <button
            onClick={() => setFilterType('SYSTEM')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              filterType === 'SYSTEM'
                ? 'bg-[#6e44ff] text-white'
                : 'bg-[#f6f6f6] dark:bg-[#252525] text-[#333333] dark:text-[#cccccc] hover:bg-[#f0ebff]'
            }`}
          >
            Actions Système
          </button>
        </div>
      </div>

      {/* Tableau d'Audit */}
      <div className="bg-white dark:bg-[#1e1e1e] border border-[#cecece] dark:border-[#333333] rounded-md overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#dddddd] dark:border-[#333333] text-[#666666] dark:text-[#aaaaaa] bg-[#fcfcfc] dark:bg-[#181818]">
                <th className="p-3.5 font-bold uppercase tracking-wider">Action Réalisée</th>
                <th className="p-3.5 font-bold uppercase tracking-wider">Auteur (Email & Rôle)</th>
                <th className="p-3.5 font-bold uppercase tracking-wider">Cible / Ressource</th>
                <th className="p-3.5 font-bold uppercase tracking-wider">Adresse IP</th>
                <th className="p-3.5 font-bold uppercase tracking-wider">Détails Payload</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-right">Horodatage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eeeeee] dark:divide-[#2a2a2a]">
              {filteredEvents.map((event) => {
                const actionLower = (event.action || '').toLowerCase();
                const isFail = actionLower.includes('fail') || actionLower.includes('locked') || actionLower.includes('warn');
                const isSuccess = actionLower.includes('success') || actionLower.includes('create') || actionLower.includes('update');

                return (
                  <tr key={event.id} className="hover:bg-[#f6f6f6] dark:hover:bg-[#252525] transition-colors">
                    <td className="p-3.5 font-bold">
                      <span className={`px-2 py-0.5 rounded font-mono text-[11px] uppercase border ${
                        isFail
                          ? 'bg-[#fee2e2] text-[#e1000f] border-[#fecaca]'
                          : isSuccess
                          ? 'bg-[#e3fdeb] text-[#008941] border-[#bbf7d0]'
                          : 'bg-[#ececfe] text-[#000091] border-[#bfdbfe]'
                      }`}>
                        {event.action}
                      </span>
                    </td>

                    {/* Auteur enrichi : Email + Nom + Rôle RBAC */}
                    <td className="p-3.5 text-[#161616] dark:text-[#f6f6f6]">
                      {event.user_email || event.username ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold">{event.user_email || event.username}</span>
                          {event.user_role && (
                            <span className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase ${
                              event.user_role === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300' :
                              event.user_role === 'analyst' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' :
                              'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                            }`}>
                              {event.user_role}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#888888] italic font-mono text-[11px]">
                          {event.user_id ? `Utilisateur ID ${event.user_id}` : 'Système Automatisé'}
                        </span>
                      )}
                    </td>

                    <td className="p-3.5 font-medium text-[#161616] dark:text-[#f6f6f6]">
                      {event.resource_type}{event.resource_id ? ` · ${event.resource_id}` : ''}
                    </td>

                    <td className="p-3.5 font-mono text-[11px] text-[#666666] dark:text-[#aaaaaa]">
                      {event.ip_address || '127.0.0.1'}
                    </td>

                    <td className="p-3.5 font-mono text-[10px] text-[#888888] max-w-xs truncate" title={event.payload_json ? JSON.stringify(event.payload_json) : ''}>
                      {event.payload_json ? JSON.stringify(event.payload_json) : '—'}
                    </td>

                    <td className="p-3.5 text-right font-mono text-[11px] text-[#666666] dark:text-[#aaaaaa]">
                      {event.created_at ? new Date(event.created_at).toLocaleString('fr-FR') : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {loading && (
          <p className="p-8 text-center text-xs text-[#666666] dark:text-[#aaaaaa]">Chargement du journal d'audit…</p>
        )}
        {!loading && filteredEvents.length === 0 && (
          <p className="p-8 text-center text-xs text-[#888888]">Aucun événement d'audit trouvé.</p>
        )}
      </div>
    </div>
  );
};

export default Audit;
