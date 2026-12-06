import React, { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { Activity, Server, Database, ShieldCheck, Terminal, Cpu, HardDrive, Users, RefreshCw } from 'lucide-react';

const Monitoring = () => {
  const [data, setData] = useState({
    api_uptime: "...",
    api_status: "...",
    db_index: "...",
    db_status: "...",
    cpu_percent: 0,
    ram_percent: 0,
    ram_used_mb: 0,
    ram_total_mb: 0,
    disk_free_gb: 0,
    db_size_mb: 0,
    marches_count: 0,
    documents_count: 0,
    users_count: 0,
    logs: []
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = () => {
    setIsRefreshing(true);
    apiClient.get('/api/v1/system/monitoring')
      .then(res => setData(res.data))
      .catch(err => console.error(err))
      .finally(() => setIsRefreshing(false));
  };

  useEffect(() => {
    loadData();
    const timer = window.setInterval(loadData, 5000);
    return () => window.clearInterval(timer);
  }, []);

  // Détection si le serveur backend a besoin d'un redémarrage (anciennes données reçues)
  const isOldBackend = data.cpu_percent === undefined;

  return (
    <div className="p-8 h-full flex flex-col space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-[#000091] dark:text-[#cacafb] tracking-tight">
              Supervision de l'Infrastructure & Santé Système
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#e3fdeb] text-[#008941] uppercase flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#008941] animate-ping"></span>
              Données Réelles en Direct
            </span>
          </div>
          <p className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-0.5">
            Surveillance réelle du matériel (CPU, RAM, Disque), de la base de données ged.db et des événements d'audit.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={isRefreshing}
          className="px-3.5 py-1.5 bg-[#f6f6f6] dark:bg-[#252525] border border-[#dddddd] dark:border-[#333333] hover:bg-[#ececfe] text-[#000091] dark:text-[#cacafb] rounded text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw size={13} className={isRefreshing ? "animate-spin" : ""} />
          Actualiser
        </button>
      </div>

      {/* Alerte si le backend doit être redémarré */}
      {isOldBackend && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-md text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-2">
            <span className="font-bold">⚠️ Redémarrage du serveur Backend nécessaire :</span>
            <span>Le serveur Python tourne encore avec l'ancien code. Veuillez relancer Uvicorn dans votre terminal.</span>
          </div>
        </div>
      )}

      {/* 4 Real Infrastructure Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1 : CPU & RAM matériels */}
        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#000091] rounded-md shadow-xs space-y-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-1.5">
              <Cpu size={16} className="text-[#000091] dark:text-[#cacafb]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#161616] dark:text-[#f6f6f6]">
                Processeur & RAM
              </h3>
            </div>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#ececfe] text-[#000091]">
              CPU: {data.cpu_percent ?? 0}%
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-mono text-[#666666] dark:text-[#aaaaaa]">
              <span>RAM utilisée :</span>
              <span className="font-bold text-[#161616] dark:text-[#f6f6f6]">{data.ram_percent ?? 0}%</span>
            </div>
            <div className="w-full bg-[#eeeeee] dark:bg-[#333333] h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${(data.ram_percent ?? 0) > 85 ? 'bg-red-500' : 'bg-[#000091] dark:bg-[#7878ff]'}`}
                style={{ width: `${Math.min(data.ram_percent ?? 0, 100)}%` }}
              />
            </div>
            <p className="text-[10px] text-[#888888] font-mono">
              {data.ram_used_mb ?? 0} Mo / {data.ram_total_mb ?? 0} Mo
            </p>
          </div>
        </div>

        {/* Card 2 : Base de Données ged.db */}
        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#008941] rounded-md shadow-xs space-y-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-1.5">
              <Database size={16} className="text-[#008941] dark:text-[#52e396]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#161616] dark:text-[#f6f6f6]">
                Base ged.db
              </h3>
            </div>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#e3fdeb] text-[#008941]">
              {data.db_status || 'Connecté'}
            </span>
          </div>

          <p className="text-2xl font-extrabold text-[#008941] dark:text-[#52e396] font-mono">
            {data.db_size_mb ?? 0} <span className="text-xs font-normal">Mo</span>
          </p>
          <p className="text-[10px] text-[#888888] font-mono">
            {data.marches_count ? data.marches_count.toLocaleString('fr-FR') : 0} marchés indexés
          </p>
        </div>

        {/* Card 3 : Espace Disque Serveur */}
        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#6e44ff] rounded-md shadow-xs space-y-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-1.5">
              <HardDrive size={16} className="text-[#6e44ff] dark:text-[#9b7bff]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#161616] dark:text-[#f6f6f6]">
                Espace Disque
              </h3>
            </div>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#f0ebff] text-[#6e44ff]">
              Libre
            </span>
          </div>

          <p className="text-2xl font-extrabold text-[#6e44ff] dark:text-[#9b7bff] font-mono">
            {data.disk_free_gb ?? 0} <span className="text-xs font-normal">Go</span>
          </p>
          <p className="text-[10px] text-[#888888] font-mono">
            Uptime FastAPI : {data.api_uptime ?? "0h 0m 0s"}
          </p>
        </div>

        {/* Card 4 : Comptes Utilisateurs */}
        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#b34000] rounded-md shadow-xs space-y-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-1.5">
              <Users size={16} className="text-[#b34000] dark:text-[#ff9d70]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#161616] dark:text-[#f6f6f6]">
                Comptes & Sécurité
              </h3>
            </div>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#fff0ea] text-[#b34000]">
              RBAC Actif
            </span>
          </div>

          <p className="text-2xl font-extrabold text-[#b34000] dark:text-[#ff9d70] font-mono">
            {data.users_count ?? 0} <span className="text-xs font-normal">utilisateurs</span>
          </p>
          <p className="text-[10px] text-[#888888] font-mono">
            {data.documents_count ?? 0} document(s) téléversé(s)
          </p>
        </div>

      </div>

      {/* Real Audit Event Terminal Stream */}
      <div className="bg-[#111111] dark:bg-black rounded-md p-6 font-mono text-xs flex-1 flex flex-col border border-[#333333] shadow-inner">
        <div className="text-zinc-400 mb-4 pb-2 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal size={14} className="text-[#008941]" />
            <span>~ Flux réel des événements d'audit & sécurité (Table audit_events)</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-bold">Mise à jour en direct (5s)</span>
        </div>

        <div className="space-y-2 flex-1 overflow-y-auto text-zinc-300 leading-relaxed">
          {data.logs && data.logs.length > 0 ? (
            data.logs.map((log, i) => (
              <p key={i} className="flex items-start gap-2">
                <span className={log.level === 'WARN' ? 'text-amber-400 font-bold shrink-0' : log.level === 'SUCC' ? 'text-emerald-400 font-bold shrink-0' : 'text-cyan-400 shrink-0'}>
                  [{log.time}] {log.level}:
                </span>
                <span className="text-zinc-200">{log.msg}</span>
              </p>
            ))
          ) : (
            <p className="text-zinc-500 italic">Aucun événement répertorié pour le moment.</p>
          )}
          <p className="animate-pulse text-[#008941] mt-2">_</p>
        </div>
      </div>
    </div>
  );
};

export default Monitoring;
