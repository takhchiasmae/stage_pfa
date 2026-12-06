import React, { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import useAuthStore from '../store/useAuthStore';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import Skeleton from './Skeleton';
import { LayoutDashboard, Coins, Calendar, CheckCircle2, Building2, PieChart as PieIcon, BarChart3, Eye } from 'lucide-react';

const Dashboard = () => {
  const user = useAuthStore((state) => state.user);
  const role = user?.role || 'reader';
  const [kpis, setKpis] = useState({ total_appels_offres: 0, volume_financier_total_mad: 0, delai_moyen_execution_mois: 0, taux_reussite_ocr_pct: 0 });
  const [categories, setCategories] = useState([]);
  const [buyers, setBuyers] = useState([]);
  const [loadingKpis, setLoadingKpis] = useState(true);
  const [loadingCharts, setLoadingCharts] = useState(true);


  useEffect(() => {
    // Fetch KPIs
    apiClient.get('/api/v1/analytics/kpis')
      .then(res => {
        setKpis(res.data);
      })
      .catch(() => console.error("API error KPIs"))
      .finally(() => setLoadingKpis(false));

    // Fetch Charts data
    Promise.all([
      apiClient.get('/api/v1/analytics/distribution/categories'),
      apiClient.get('/api/v1/analytics/top-buyers')
    ])
    .then(([catRes, buyersRes]) => {
      const mapped = catRes.data.map(item => ({ name: item.categorie, value: item.count }));
      setCategories(mapped);
      setBuyers(buyersRes.data);
    })
    .catch(() => console.error("API error Charts"))
    .finally(() => setLoadingCharts(false));
  }, []);

  const COLORS = ['#000091', '#008941', '#b34000', '#6e445a', '#3a3a3a'];

  return (
    <div className="p-8 relative min-h-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-[#000091] dark:text-[#cacafb] tracking-tight">
              Tableau de Bord & KPIs Souverains
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#e3fdeb] text-[#008941] uppercase">
              Temps Réel
            </span>
          </div>
          <p className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-0.5">
            Suivi volumétrique et analytique des dossiers de consultation des entreprises (MEE & Décret 2-22-431)
          </p>
        </div>
      </div>

      {/* Bannière de Bienvenue Lecteur */}
      {role === 'reader' && (
        <div className="p-3.5 bg-[#ececfe] dark:bg-[#000091]/20 border border-[#cacafb] dark:border-[#000091] rounded-md text-xs text-[#000091] dark:text-[#cacafb] font-bold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <Eye size={16} className="text-[#000091] dark:text-[#cacafb] shrink-0" />
            <span>Bienvenue {user?.name || user?.email || 'Agent'} · Espace Référentiel MEE (Profil Lecteur Souverain)</span>
          </div>
          <span className="text-[10px] px-2.5 py-0.5 rounded bg-white dark:bg-[#161616] border border-[#cacafb] dark:border-[#000091] font-mono uppercase tracking-wider">
            Consultation Seule
          </span>
        </div>
      )}


      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loadingKpis ? (
          Array(4).fill(0).map((_, i) => (
            <div key={i} className="bg-white dark:bg-[#1e1e1e] p-5 border border-[#cecece] dark:border-[#333333] rounded-md">
              <Skeleton className="h-3 w-20 mb-3" />
              <Skeleton className="h-8 w-16" />
            </div>
          ))
        ) : (
          [
            { 
              label: "Total Marchés Référencés", 
              value: kpis.total_appels_offres.toLocaleString('fr-FR'), 
              icon: LayoutDashboard,
              borderTop: "border-t-[#000091]",
              textColor: "text-[#000091] dark:text-[#cacafb]",
              desc: "Corpus indexé dans la base"
            },
            { 
              label: "Volume Financier Total", 
              value: `${(kpis.volume_financier_total_mad/1000000).toFixed(1)} M`, 
              unit: "MAD",
              icon: Coins,
              borderTop: "border-t-[#008941]",
              textColor: "text-[#008941] dark:text-[#52e396]",
              desc: "Estimations budgétaires consolidées"
            },
            { 
              label: "Délai Moyen d'Exécution", 
              value: `${kpis.delai_moyen_execution_mois}`, 
              unit: "Mois",
              icon: Calendar,
              borderTop: "border-t-[#b34000]",
              textColor: "text-[#b34000] dark:text-[#ff9d70]",
              desc: "Moyenne sur l'ensemble des lots"
            },
            { 
              label: "Fiabilité Globale OCR", 
              value: `${kpis.taux_reussite_ocr_pct} %`, 
              icon: CheckCircle2,
              borderTop: "border-t-[#000091]",
              textColor: "text-[#000091] dark:text-[#cacafb]",
              desc: "Taux de reconnaissance sans erreur"
            },
          ].map((kpi, i) => (
            <div 
              key={i} 
              className={`bg-white dark:bg-[#1e1e1e] p-5 border border-[#dddddd] dark:border-[#333333] border-t-4 ${kpi.borderTop} rounded-md shadow-xs flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] uppercase tracking-wider">{kpi.label}</p>
                <kpi.icon size={16} className="text-[#888888]" />
              </div>
              <div className="my-1">
                <span className={`text-2xl font-extrabold ${kpi.textColor} font-mono`}>{kpi.value}</span>
                {kpi.unit && <span className="text-xs font-bold text-[#666666] dark:text-[#aaaaaa] ml-1.5">{kpi.unit}</span>}
              </div>
              <p className="text-[10px] text-[#888888] dark:text-[#777777] mt-1">{kpi.desc}</p>
            </div>
          ))
        )}
      </div>

      {/* 2 Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Distribution par Branche / Catégorie */}
        <div className="bg-white dark:bg-[#1e1e1e] p-6 border border-[#dddddd] dark:border-[#333333] rounded-md shadow-xs flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#eeeeee] dark:border-[#2a2a2a]">
            <div className="flex items-center gap-2">
              <PieIcon size={16} className="text-[#000091] dark:text-[#cacafb]" />
              <h3 className="text-xs font-bold text-[#161616] dark:text-[#f6f6f6] uppercase tracking-wider">
                Répartition par Branche d'Activité
              </h3>
            </div>
            <span className="text-[10px] text-[#888888]">4 branches Décret 2-22</span>
          </div>

          {loadingCharts ? (
            <Skeleton className="w-full flex-1" />
          ) : (
            <>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie 
                      data={categories} 
                      innerRadius={65} 
                      outerRadius={85} 
                      paddingAngle={3} 
                      dataKey="value" 
                      stroke="none"
                    >
                      {categories.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#ffffff', 
                        borderRadius: '4px', 
                        border: '1px solid #dddddd', 
                        fontSize: '12px',
                        color: '#161616'
                      }} 
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center flex-wrap gap-4 mt-3 text-xs text-[#666666] dark:text-[#aaaaaa] shrink-0 pt-2 border-t border-[#eeeeee] dark:border-[#2a2a2a]">
                {categories.map((c, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-[11px] font-medium">
                    <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                    <span>{c.name} ({c.value})</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        
        {/* Principaux Acheteurs Publics */}
        <div className="bg-white dark:bg-[#1e1e1e] p-6 border border-[#dddddd] dark:border-[#333333] rounded-md shadow-xs flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#eeeeee] dark:border-[#2a2a2a]">
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-[#008941] dark:text-[#52e396]" />
              <h3 className="text-xs font-bold text-[#161616] dark:text-[#f6f6f6] uppercase tracking-wider">
                Top Organismes Acheteurs (MAD)
              </h3>
            </div>
            <span className="text-[10px] text-[#888888]">Volume engagé</span>
          </div>

          {loadingCharts ? (
            <Skeleton className="w-full flex-1" />
          ) : (
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={buyers} layout="vertical" margin={{ top: 0, right: 20, left: 40, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="organisme" 
                    type="category" 
                    width={110} 
                    tick={{ fontSize: 11, fill: '#666666' }} 
                    axisLine={false} 
                    tickLine={false} 
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(0, 0, 145, 0.05)' }} 
                    formatter={(value) => [`${Number(value).toLocaleString('fr-FR')} MAD`, 'Budget']}
                    contentStyle={{ 
                      backgroundColor: '#ffffff', 
                      borderRadius: '4px', 
                      border: '1px solid #dddddd', 
                      fontSize: '12px',
                      color: '#161616'
                    }} 
                  />
                  <Bar dataKey="budget" fill="#000091" radius={[0, 3, 3, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
