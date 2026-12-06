import React, { useState } from 'react';
import apiClient from '../api/axios';
import { Link } from 'react-router-dom';
import { Search, Filter, Download, FileSpreadsheet, ArrowUpDown, Sparkles, Building2, MapPin, Calendar, Coins } from 'lucide-react';
import AdvancedFilters from './AdvancedFilters';
import DOMPurify from 'dompurify';
import * as XLSX from 'xlsx';

const SearchFTS = () => {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({});
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState('pertinence');
  const [orderDir, setOrderDir] = useState('desc');
  const [activeCategory, setActiveCategory] = useState('');
  
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const categories = [
    { id: '', label: 'Toutes branches' },
    { id: 'Travaux', label: '🏗️ Travaux Routiers & BTP' },
    { id: 'Études', label: '📐 Ingénierie & Études' },
    { id: 'Fournitures', label: '📦 Fournitures & Matériels' },
    { id: 'Services', label: '🛠️ Maintenance & Services' },
  ];

  const appendFilters = (params, cat) => {
    if (cat) params.append('categorie', cat);
    ['region', 'ville', 'organisme'].forEach((key) => {
      if (filters[key]) params.append(key, filters[key]);
    });
    if (filters.dateMin) params.append('date_min', filters.dateMin);
    if (filters.dateMax) params.append('date_max', filters.dateMax);
    if (filters.montantMin) params.append('montant_min', filters.montantMin);
    if (filters.montantMax) params.append('montant_max', filters.montantMax);
  };

  const fetchResults = async (p = 1, cat = activeCategory) => {
    setIsLoading(true);
    setHasSearched(true);
    try {
      const params = new URLSearchParams({
        q: query,
        page: p,
        page_size: 10,
        order_by: sortBy,
        order_dir: orderDir,
      });

      appendFilters(params, cat);
      const hasTextQuery = query.trim().length > 0;
      const endpoint = hasTextQuery ? '/api/v1/ged/search' : '/api/v1/ged/appels-offres';
      const res = await apiClient.get(`${endpoint}?${params.toString()}`);
      setResults(hasTextQuery ? (res.data.results || []) : (res.data.items || []));
      setTotal(res.data.total || 0);
      setPage(p);
    } catch (error) {
      console.warn("FTS search fallback to general endpoint", error);
      try {
        const fallbackParams = new URLSearchParams({ q: query, page: p, page_size: 10 });
        appendFilters(fallbackParams, cat);
        const fallbackRes = await apiClient.get(`/api/v1/ged/appels-offres?${fallbackParams.toString()}`);
        setResults(fallbackRes.data.items || []);
        setTotal(fallbackRes.data.total || 0);
        setPage(p);
      } catch (err) {
        console.error("Search failed completely:", err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    fetchResults(1);
  };

  const handleCategoryClick = (catId) => {
    setActiveCategory(catId);
    fetchResults(1, catId);
  };

  const handleReset = () => {
    setQuery('');
    setFilters({});
    setActiveCategory('');
    setSortBy('pertinence');
    setOrderDir('desc');
    setResults([]);
    setHasSearched(false);
    setPage(1);
    setTotal(0);
  };

  const handleExportCSV = () => {
    if (!results || results.length === 0) return;
    const headers = ['Numéro', 'Objet', 'Organisme', 'Ville', 'Catégorie', 'Montant'];
    const csvRows = [headers.join(',')];
    
    results.forEach(res => {
      const values = [
        res.numero_appel_offre || res.numero_ordre || '',
        `"${(res.titre_projet || res.objet || '').replace(/"/g, '""')}"`,
        `"${(res.organisme_acheteur || res.maitre_ouvrage || '').replace(/"/g, '""')}"`,
        `"${(res.ville_execution || res.lieu_ouverture_plis || '').replace(/"/g, '""')}"`,
        `"${(res.categorie_prestation || res.categorie_marche || '').replace(/"/g, '""')}"`,
        res.montant || '',
      ];
      csvRows.push(values.join(','));
    });
    
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'marches_recherche.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (!results || results.length === 0) return;
    const data = results.map(r => ({
      'Numéro': r.numero_appel_offre || r.numero_ordre,
      'Objet': r.titre_projet || r.objet,
      'Organisme': r.organisme_acheteur || r.maitre_ouvrage,
      'Ville': r.ville_execution || r.lieu_ouverture_plis,
      'Catégorie': r.categorie_prestation || r.categorie_marche,
      'Montant (MAD)': r.montant,
      'Score FTS': r.score ? `${(r.score * 100).toFixed(0)}%` : '-',
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Marchés");
    XLSX.writeFile(workbook, "marches_recherche.xlsx");
  };

  const renderHighlight = (res) => {
    if (res.highlight) {
      return (
        <div 
          className="text-xs text-[#161616] dark:text-[#cccccc] bg-[#fef9c3] dark:bg-[#713f12]/30 p-3 rounded border border-[#fde047] dark:border-[#a16207]/40 leading-relaxed font-mono"
          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(res.highlight) }}
        />
      );
    }
    const text = res.titre_projet || res.objet || "Aucune description textuelle disponible";
    return <p className="text-xs text-[#666666] dark:text-[#aaaaaa] leading-relaxed">{text}</p>;
  };

  return (
    <div className="p-8 h-full flex flex-col max-w-7xl mx-auto w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-[#000091] dark:text-[#cacafb] tracking-tight">
              Moteur de Recherche Plein Texte (FTS)
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb]">
              <Sparkles size={12} /> Indexation GIN &lt; 20 ms
            </span>
          </div>
          <p className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-0.5">
            Interrogation plein texte des CPS, RC et avis d'appels d'offres du Ministère de l'Équipement et de l'Eau.
          </p>
        </div>
        
        {results.length > 0 && (
          <div className="flex items-center gap-2">
            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-[#202020] border border-[#dddddd] dark:border-[#333333] text-[#3a3a3a] dark:text-[#cccccc] text-xs font-bold rounded hover:bg-[#f6f6f6] dark:hover:bg-[#252525] shadow-2xs transition-all cursor-pointer"
            >
              <Download size={13} /> Export CSV
            </button>
            <button 
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#e3fdeb] dark:bg-emerald-950/40 border border-[#bbf7d0] dark:border-emerald-800 text-[#008941] dark:text-[#52e396] text-xs font-bold rounded hover:bg-emerald-100 transition-all cursor-pointer"
            >
              <FileSpreadsheet size={13} /> Export Excel
            </button>
          </div>
        )}
      </div>

      {/* Barre de recherche principale */}
      <div className="bg-white dark:bg-[#1e1e1e] p-4 rounded-md border border-[#cecece] dark:border-[#333333] shadow-xs space-y-3">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 text-[#888888]" size={16} />
            <input 
              type="text" 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher par termes : barrage, élargissement RN1, dragage portuaire, surveillance météo..." 
              className="w-full pl-9 pr-4 py-2.5 bg-[#f6f6f6] dark:bg-[#141414] border border-[#dddddd] dark:border-[#333333] rounded text-xs text-[#161616] dark:text-[#f6f6f6] focus:outline-none focus:border-[#000091] dark:focus:border-[#cacafb] placeholder:text-[#888888]"
            />
          </div>
          
          <select 
            className="px-3 py-2 bg-[#f6f6f6] dark:bg-[#141414] border border-[#dddddd] dark:border-[#333333] rounded text-xs text-[#3a3a3a] dark:text-[#cccccc] focus:outline-none focus:border-[#000091]"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="pertinence">Pertinence sémantique</option>
            <option value="date_parution">Date de parution</option>
            <option value="montant">Montant estimatif</option>
          </select>

          <button
            type="button"
            onClick={() => setOrderDir(orderDir === 'asc' ? 'desc' : 'asc')}
            className="p-2.5 bg-[#f6f6f6] dark:bg-[#141414] border border-[#dddddd] dark:border-[#333333] rounded hover:bg-[#eeeeee] dark:hover:bg-[#202020] text-[#666666] dark:text-[#cccccc] cursor-pointer"
            title={orderDir === 'asc' ? 'Ordre croissant' : 'Ordre décroissant'}
          >
            <ArrowUpDown size={15} className={orderDir === 'asc' ? 'text-[#000091]' : 'text-[#888888]'} />
          </button>

          <button 
            type="button" 
            onClick={() => setIsFiltersOpen(!isFiltersOpen)}
            className={`px-3.5 py-2.5 border rounded text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              isFiltersOpen 
                ? 'bg-[#ececfe] border-[#cacafb] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb]' 
                : 'bg-[#f6f6f6] dark:bg-[#141414] border-[#dddddd] dark:border-[#333333] text-[#3a3a3a] dark:text-[#cccccc] hover:bg-[#eeeeee]'
            }`}
          >
            <Filter size={14} /> Filtres
          </button>

          <button 
            type="submit" 
            className="px-6 py-2.5 bg-[#000091] hover:bg-[#1212ff] text-white text-xs font-bold rounded shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search size={14} /> Lancer la recherche
          </button>
        </form>

        {/* Pilules de catégories rapides */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#eeeeee] dark:border-[#2a2a2a]">
          {categories.map(c => (
            <button
              key={c.id}
              onClick={() => handleCategoryClick(c.id)}
              className={`px-3 py-1 text-xs rounded-xs font-semibold transition-all cursor-pointer ${
                activeCategory === c.id 
                  ? 'bg-[#000091] text-white dark:bg-[#cacafb] dark:text-[#000091] shadow-2xs' 
                  : 'bg-[#f6f6f6] dark:bg-[#252525] text-[#666666] dark:text-[#cccccc] hover:bg-[#eeeeee]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <AdvancedFilters 
        filters={filters} 
        setFilters={setFilters} 
        onReset={handleReset} 
        isOpen={isFiltersOpen} 
        setIsOpen={setIsFiltersOpen}
      />

      {/* Zone de résultats */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-12 text-[#666666] dark:text-[#aaaaaa] space-y-3">
          <div className="w-8 h-8 border-4 border-[#000091] dark:border-[#cacafb] border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold">Exécution de la recherche plein texte & scoring...</span>
        </div>
      ) : hasSearched && results.length === 0 ? (
        <div className="bg-white dark:bg-[#1e1e1e] p-8 rounded-md border border-[#dddddd] dark:border-[#333333] text-center">
          <p className="text-sm font-bold text-[#161616] dark:text-[#f6f6f6]">Aucun dossier correspondant trouvé</p>
          <p className="text-xs text-[#666666] dark:text-[#888888] mt-1">Modifiez vos critères de recherche ou réinitialisez les filtres.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-3">
          {results.length > 0 && (
            <div className="flex justify-between items-center px-1">
              <span className="text-xs font-bold text-[#000091] dark:text-[#cacafb] uppercase tracking-wider">
                {total} marché{total > 1 ? 's' : ''} indexé{total > 1 ? 's' : ''}
              </span>
              <span className="text-xs font-mono text-[#888888]">Page {page} sur {Math.ceil(total / 10) || 1}</span>
            </div>
          )}

          {results.map((res, i) => {
            const docId = res.numero_appel_offre || res.numero_ordre;
            const category = res.categorie_prestation || res.categorie_marche || 'Non spécifié';
            const scorePct = res.score ? Math.round(res.score * 100) : null;

            return (
              <div 
                key={i} 
                className="bg-white dark:bg-[#1e1e1e] border border-[#dddddd] dark:border-[#333333] rounded-md p-5 hover:border-[#000091] dark:hover:border-[#cacafb] transition-all shadow-xs hover:shadow-md group"
              >
                <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-2 mb-2">
                  <Link 
                    to={`/document/${encodeURIComponent(docId)}`} 
                    className="text-sm font-bold text-[#000091] dark:text-[#cacafb] group-hover:underline transition-colors leading-snug"
                  >
                    {res.titre_projet || res.objet || `Marché N° ${res.numero_appel_offre || res.numero_ordre}`}
                  </Link>

                  <div className="flex items-center gap-2 shrink-0">
                    {scorePct !== null && (
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb]">
                        Score FTS {scorePct}%
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-[#f6f6f6] dark:bg-[#2a2a2a] text-[#3a3a3a] dark:text-[#cccccc]">
                      {category}
                    </span>
                  </div>
                </div>

                {/* Métadonnées */}
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#666666] dark:text-[#aaaaaa] mb-3 font-medium">
                  <span className="font-mono font-bold text-[#161616] dark:text-[#f6f6f6]">
                    N° {res.numero_appel_offre || res.numero_ordre}
                  </span>
                  {(res.organisme_acheteur || res.maitre_ouvrage) && (
                    <span className="flex items-center gap-1">
                      <Building2 size={13} className="text-[#888888]" />
                      {res.organisme_acheteur || res.maitre_ouvrage}
                    </span>
                  )}
                  {(res.ville_execution || res.lieu_ouverture_plis) && (
                    <span className="flex items-center gap-1">
                      <MapPin size={13} className="text-[#888888]" />
                      {res.ville_execution || res.lieu_ouverture_plis}
                    </span>
                  )}
                  {res.montant && (
                    <span className="flex items-center gap-1 font-bold text-[#008941] dark:text-[#52e396] font-mono">
                      <Coins size={13} />
                      {Number(res.montant).toLocaleString('fr-FR')} MAD
                    </span>
                  )}
                  {res.date_parution && (
                    <span className="flex items-center gap-1 font-mono text-[11px]">
                      <Calendar size={13} className="text-[#888888]" />
                      {res.date_parution}
                    </span>
                  )}
                </div>

                {/* Surlignage du contenu FTS */}
                {renderHighlight(res)}
              </div>
            );
          })}

          {/* Pagination */}
          {total > 10 && (
            <div className="flex justify-between items-center mt-6 pt-4 border-t border-[#dddddd] dark:border-[#333333]">
              <button 
                onClick={() => fetchResults(page - 1)} 
                disabled={page === 1}
                className="px-4 py-2 bg-white dark:bg-[#202020] border border-[#dddddd] dark:border-[#333333] text-[#161616] dark:text-[#f6f6f6] rounded text-xs font-bold disabled:opacity-40 hover:bg-[#f6f6f6] cursor-pointer"
              >
                ← Précédent
              </button>
              <span className="text-xs font-mono font-bold text-[#666666] dark:text-[#aaaaaa]">Page {page}</span>
              <button 
                onClick={() => fetchResults(page + 1)} 
                disabled={page * 10 >= total}
                className="px-4 py-2 bg-white dark:bg-[#202020] border border-[#dddddd] dark:border-[#333333] text-[#161616] dark:text-[#f6f6f6] rounded text-xs font-bold disabled:opacity-40 hover:bg-[#f6f6f6] cursor-pointer"
              >
                Suivant →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchFTS;
