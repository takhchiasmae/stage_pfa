import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';
import { File, FolderArchive, Folder, ShieldCheck, Search, Filter, HardDrive, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';

const Explorer = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('ALL'); // ALL, INDEXED, ZIP, PDF
  const navigate = useNavigate();

  useEffect(() => {
    apiClient.get('/api/v1/ged/documents')
      .then(res => setDocuments(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  // Calcul des métriques statistiques
  const totalCount = documents.length;
  const indexedCount = documents.filter(d => d.status === 'ocr_processed' || d.status === 'Indexé ✓' || d.status === 'Terminé').length;
  const zipCount = documents.filter(d => d.type === 'Archive' || (d.name && d.name.endsWith('.zip'))).length;
  const successRate = totalCount > 0 ? Math.round((indexedCount / totalCount) * 100) : 100;

  // Filtrage dynamique
  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = searchQuery === '' || 
      (doc.name && doc.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (doc.type && doc.type.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (doc.date && doc.date.includes(searchQuery));

    if (!matchesSearch) return false;

    if (selectedFilter === 'INDEXED') {
      return doc.status === 'ocr_processed' || doc.status === 'Indexé ✓' || doc.status === 'Terminé';
    }
    if (selectedFilter === 'ZIP') {
      return doc.type === 'Archive' || (doc.name && doc.name.endsWith('.zip'));
    }
    if (selectedFilter === 'PDF') {
      return doc.name && (doc.name.endsWith('.pdf') || doc.name.endsWith('.docx') || doc.name.endsWith('.png'));
    }

    return true;
  });

  return (
    <div className="p-8 h-full flex flex-col space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-[#000091] dark:text-[#cacafb] tracking-tight">
              Explorateur Documentaire & Référentiel
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ececfe] text-[#000091] uppercase">
              Gestionnaire de Fichiers
            </span>
          </div>
          <p className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-0.5">
            Suivi et exploration des archives ZIP, documents PDF et pièces analysées par la GED Intelligente.
          </p>
        </div>
      </div>

      {/* 4 Stat Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#000091] rounded-md shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] dark:text-[#aaaaaa]">Total Documents</p>
            <p className="text-2xl font-extrabold text-[#000091] dark:text-[#cacafb] font-mono mt-1">{totalCount}</p>
          </div>
          <div className="p-3 bg-[#ececfe] dark:bg-[#252538] rounded-full text-[#000091] dark:text-[#cacafb]">
            <HardDrive size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#008941] rounded-md shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] dark:text-[#aaaaaa]">Indexés & Recherchables</p>
            <p className="text-2xl font-extrabold text-[#008941] dark:text-[#52e396] font-mono mt-1">{indexedCount}</p>
          </div>
          <div className="p-3 bg-[#e3fdeb] dark:bg-[#1b3827] rounded-full text-[#008941] dark:text-[#52e396]">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#6e44ff] rounded-md shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] dark:text-[#aaaaaa]">Archives ZIP</p>
            <p className="text-2xl font-extrabold text-[#6e44ff] dark:text-[#9b7bff] font-mono mt-1">{zipCount}</p>
          </div>
          <div className="p-3 bg-[#f0ebff] dark:bg-[#2a2440] rounded-full text-[#6e44ff] dark:text-[#9b7bff]">
            <FolderArchive size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-[#1e1e1e] p-4 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#b34000] rounded-md shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] dark:text-[#aaaaaa]">Taux d'Indexation OCR</p>
            <p className="text-2xl font-extrabold text-[#b34000] dark:text-[#ff9d70] font-mono mt-1">{successRate}%</p>
          </div>
          <div className="p-3 bg-[#fff0ea] dark:bg-[#38241c] rounded-full text-[#b34000] dark:text-[#ff9d70]">
            <ShieldCheck size={20} />
          </div>
        </div>
      </div>

      {/* Toolbar : Search input & Filter pills */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-[#1e1e1e] p-4 rounded-md border border-[#dddddd] dark:border-[#333333] shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#888888]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par nom de fichier, format..."
            className="w-full pl-9 pr-4 py-2 bg-[#f6f6f6] dark:bg-[#141414] border border-[#dddddd] dark:border-[#333333] text-[#161616] dark:text-[#f6f6f6] rounded text-xs focus:outline-none focus:border-[#000091]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] flex items-center gap-1 shrink-0">
            <Filter size={12} /> Filtres :
          </span>
          
          <button
            onClick={() => setSelectedFilter('ALL')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              selectedFilter === 'ALL'
                ? 'bg-[#000091] text-white'
                : 'bg-[#f6f6f6] dark:bg-[#252525] text-[#333333] dark:text-[#cccccc] hover:bg-[#ececfe]'
            }`}
          >
            Tous ({documents.length})
          </button>

          <button
            onClick={() => setSelectedFilter('INDEXED')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              selectedFilter === 'INDEXED'
                ? 'bg-[#008941] text-white'
                : 'bg-[#f6f6f6] dark:bg-[#252525] text-[#333333] dark:text-[#cccccc] hover:bg-[#e3fdeb]'
            }`}
          >
            Indexés ({indexedCount})
          </button>

          <button
            onClick={() => setSelectedFilter('ZIP')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              selectedFilter === 'ZIP'
                ? 'bg-[#6e44ff] text-white'
                : 'bg-[#f6f6f6] dark:bg-[#252525] text-[#333333] dark:text-[#cccccc] hover:bg-[#f0ebff]'
            }`}
          >
            Archives ZIP ({zipCount})
          </button>

          <button
            onClick={() => setSelectedFilter('PDF')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              selectedFilter === 'PDF'
                ? 'bg-[#b34000] text-white'
                : 'bg-[#f6f6f6] dark:bg-[#252525] text-[#333333] dark:text-[#cccccc] hover:bg-[#fff0ea]'
            }`}
          >
            Documents PDF ({totalCount - zipCount})
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-[#1e1e1e] border border-[#cecece] dark:border-[#333333] rounded-md flex-1 overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#dddddd] dark:border-[#333333] text-[#666666] dark:text-[#aaaaaa] bg-[#f6f6f6] dark:bg-[#141414]">
              <th className="p-4 font-bold uppercase tracking-wider">Nom du Fichier</th>
              <th className="p-4 font-bold uppercase tracking-wider">Format</th>
              <th className="p-4 font-bold uppercase tracking-wider">Taille</th>
              <th className="p-4 font-bold uppercase tracking-wider">Date d'Ingestion</th>
              <th className="p-4 font-bold uppercase tracking-wider">Statut Pipeline</th>
              <th className="p-4 font-bold uppercase tracking-wider text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eeeeee] dark:divide-[#2a2a2a]">
            {loading ? (
              <tr>
                <td colSpan="6" className="p-8 text-center text-[#666666] dark:text-[#aaaaaa]">
                  Chargement des documents du référentiel...
                </td>
              </tr>
            ) : filteredDocuments.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-8 text-center text-[#888888]">
                  Aucun document ne correspond à vos critères de recherche.
                </td>
              </tr>
            ) : (
              filteredDocuments.map((doc, idx) => {
                const isZip = doc.type === "Archive" || (doc.name && doc.name.endsWith('.zip'));
                return (
                  <tr key={idx} className="hover:bg-[#f6f6f6] dark:hover:bg-[#252525] transition-colors">
                    <td className="p-4 flex items-center gap-3 font-semibold text-[#161616] dark:text-[#f6f6f6]">
                      {isZip ? (
                        <FolderArchive size={16} className="text-[#000091] dark:text-[#cacafb] shrink-0" />
                      ) : (
                        <File size={16} className="text-[#6e44ff] shrink-0" />
                      )}
                      <span className="font-mono text-xs max-w-md truncate" title={doc.name}>
                        {doc.name}
                      </span>
                    </td>
                    <td className="p-4 text-[#666666] dark:text-[#aaaaaa] font-medium">{doc.type || 'Fichier'}</td>
                    <td className="p-4 text-[#666666] dark:text-[#aaaaaa] font-mono">{doc.size || 'N/A'}</td>
                    <td className="p-4 text-[#666666] dark:text-[#aaaaaa] font-mono text-[11px]">{doc.date || 'N/A'}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wide inline-flex items-center gap-1 ${
                        doc.status === 'Échec' || doc.status === 'failed' ? 'bg-[#fee2e2] text-[#e1000f] border border-[#fecaca]' :
                        doc.status === 'En cours' || doc.status === 'extracted' ? 'bg-[#fee9e5] text-[#b34000] border border-[#fed7aa]' :
                        'bg-[#e3fdeb] text-[#008941] border border-[#bbf7d0]'
                      }`}>
                        {doc.status === 'ocr_processed' ? 'Indexé ✓' : doc.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => navigate(`/documents/${doc.id || (idx + 1)}`)}
                        className="px-2.5 py-1 bg-[#ececfe] dark:bg-[#252538] text-[#000091] dark:text-[#cacafb] hover:bg-[#000091] hover:text-white rounded text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                      >
                        <ExternalLink size={12} /> Consulter
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Explorer;
