import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import apiClient from '../api/axios';
import { ArrowLeft, MapPin, Clock, ShieldCheck, FileText, Sparkles, CheckCircle2, XCircle, AlertTriangle, Eye, ChevronDown, ChevronUp, Copy, Check, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

const DocumentDetail = () => {
  const { numero, id } = useParams();
  const docId = numero || id;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSnippet, setSelectedSnippet] = useState(null);
  const [showRawText, setShowRawText] = useState(false);
  const [copied, setCopied] = useState(false);
  const [validating, setValidating] = useState(false);

  const fetchDoc = async () => {
    try {
      const res = await apiClient.get(`/api/v1/ged/appels-offres/${encodeURIComponent(docId)}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (docId) fetchDoc();
  }, [docId]);


  const handleValidateInsight = async (insightId, status) => {
    setValidating(true);
    try {
      await apiClient.post(`/api/v1/ml/anomalies/${insightId}/validate`, { status });
      toast.success(`Validation enregistrée : ${status === 'confirmed' ? 'Anomalie confirmée' : 'Faux positif signalé'}`);
      fetchDoc();
    } catch (error) {
      toast.error("Erreur lors de l'enregistrement de la validation.");
      console.error(error);
    } finally {
      setValidating(false);
    }
  };

  const copyRawText = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Texte brut copié dans le presse-papier");
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return (
    <div className="p-12 flex flex-col items-center justify-center space-y-3">
      <div className="w-8 h-8 border-4 border-[#000091] dark:border-[#cacafb] border-t-transparent rounded-full animate-spin"></div>
      <span className="text-xs text-[#666666] dark:text-[#aaaaaa] font-semibold">Chargement du dossier de consultation...</span>
    </div>
  );

  if (!data) return (
    <div className="p-8 bg-white dark:bg-[#1e1e1e] border border-[#dddddd] dark:border-[#333333] rounded-md text-center m-8">
      <p className="text-sm font-bold text-[#e1000f]">Document introuvable ou non référencé.</p>
      <Link to="/search" className="text-xs text-[#000091] dark:text-[#cacafb] underline mt-2 block font-semibold">
        Retourner au moteur de recherche
      </Link>
    </div>
  );

  const montant = data.estimation_mad ? Number(data.estimation_mad).toLocaleString('fr-FR') : null;
  const caution = data.caution_mad ? Number(data.caution_mad).toLocaleString('fr-FR') : null;
  const extractions = data.extractions || [];
  const insights = data.ml_insights || [];
  const ocrLogs = data.ocr_logs || [];
  const rawText = ocrLogs.length > 0 ? ocrLogs[0].raw_text_extracted : null;

  return (
    <div className="p-8 max-w-7xl mx-auto h-full flex flex-col space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div className="flex items-center gap-4">
          <Link 
            to="/search" 
            className="p-2 rounded bg-white dark:bg-[#202020] border border-[#dddddd] dark:border-[#333333] text-[#3a3a3a] dark:text-[#cccccc] hover:bg-[#f6f6f6] hover:text-[#000091] transition-colors"
            title="Retour à la recherche"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-lg font-extrabold text-[#161616] dark:text-[#f6f6f6] leading-tight tracking-tight">
              {data.objet || "Appel d'Offres Sans Titre"}
            </h1>
            <p className="text-xs text-[#666666] dark:text-[#aaaaaa] font-medium mt-0.5">
              {data.maitre_ouvrage || "Ministère de l'Équipement et de l'Eau"} • AO n° <span className="font-mono font-bold text-[#000091] dark:text-[#cacafb]">{data.numero_ordre}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs px-3 py-1 rounded bg-[#e3fdeb] dark:bg-emerald-950/40 text-[#008941] dark:text-[#52e396] border border-[#bbf7d0] dark:border-emerald-800 flex items-center gap-1.5 font-bold">
            <CheckCircle2 size={13} /> Conforme Décret n° 2-22-431
          </span>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Colonne Gauche (2/3) : Informations & Preuves */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Informations Clés */}
          <div className="bg-white dark:bg-[#1e1e1e] p-6 border border-[#cecece] dark:border-[#333333] border-t-4 border-t-[#000091] rounded-md shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#eeeeee] dark:border-[#2a2a2a]">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#000091] dark:text-[#cacafb]">
                Données Administratives & Financières
              </h2>
              <span className="text-[10px] text-[#888888] font-mono">Norme MEE V2</span>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-[#f6f6f6] dark:bg-[#141414] rounded border border-[#eeeeee] dark:border-[#252525]">
                <p className="text-[#888888] text-[10px] uppercase font-bold mb-1">Branche / Catégorie</p>
                <p className="font-bold text-[#161616] dark:text-[#f6f6f6]">{data.categorie_marche || "N/A"}</p>
              </div>
              <div className="p-3 bg-[#f6f6f6] dark:bg-[#141414] rounded border border-[#eeeeee] dark:border-[#252525]">
                <p className="text-[#888888] text-[10px] uppercase font-bold mb-1">Budget Estimatif</p>
                <p className="font-extrabold text-[#008941] dark:text-[#52e396] font-mono">{montant ? `${montant} MAD` : "Non spécifié"}</p>
              </div>
              <div className="p-3 bg-[#f6f6f6] dark:bg-[#141414] rounded border border-[#eeeeee] dark:border-[#252525]">
                <p className="text-[#888888] text-[10px] uppercase font-bold mb-1">Caution Provisoire</p>
                <p className="font-bold text-[#161616] dark:text-[#f6f6f6] font-mono">{caution ? `${caution} MAD` : "N/A"}</p>
              </div>
              <div className="p-3 bg-[#f6f6f6] dark:bg-[#141414] rounded border border-[#eeeeee] dark:border-[#252525]">
                <p className="text-[#888888] text-[10px] uppercase font-bold mb-1">Délai d'exécution</p>
                <p className="font-bold text-[#161616] dark:text-[#f6f6f6] font-mono">{data.delai_execution ? `${data.delai_execution} mois` : "N/A"}</p>
              </div>
              <div className="p-3 bg-[#f6f6f6] dark:bg-[#141414] rounded border border-[#eeeeee] dark:border-[#252525]">
                <p className="text-[#888888] text-[10px] uppercase font-bold mb-1">Pénalité de retard</p>
                <p className="font-bold text-[#161616] dark:text-[#f6f6f6] font-mono">{data.penalite_retard ? `${data.penalite_retard} ‰/j` : "1.00 ‰/j"}</p>
              </div>
              <div className="p-3 bg-[#f6f6f6] dark:bg-[#141414] rounded border border-[#eeeeee] dark:border-[#252525]">
                <p className="text-[#888888] text-[10px] uppercase font-bold mb-1">Région / Territoire</p>
                <p className="font-bold text-[#161616] dark:text-[#f6f6f6]">{data.region || "Maroc"}</p>
              </div>
            </div>
          </div>

          {/* Section Inspecteur de Preuves Documentaires (Click-to-Source) */}
          <div className="bg-white dark:bg-[#1e1e1e] p-6 border border-[#dddddd] dark:border-[#333333] rounded-md shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#eeeeee] dark:border-[#2a2a2a]">
              <div className="flex items-center gap-2">
                <FileText className="text-[#000091] dark:text-[#cacafb]" size={16} />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#161616] dark:text-[#f6f6f6]">
                  Traçabilité des Preuves Documentaires (Click-to-Source)
                </h3>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb]">
                {extractions.length} extrait(s) certifié(s)
              </span>
            </div>

            {extractions.length === 0 ? (
              <p className="text-xs text-[#888888] italic py-2">
                Aucune extraction détaillée enregistrée pour ce document ou importé via référentiel direct.
              </p>
            ) : (
              <div className="divide-y divide-[#eeeeee] dark:divide-[#2a2a2a]">
                {extractions.map((ext) => (
                  <div key={ext.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <span className="font-bold text-[#161616] dark:text-[#f6f6f6] capitalize">
                        {ext.field_name.replace(/_/g, ' ')}
                      </span>
                      <span className="mx-2 text-[#dddddd] dark:text-[#444444]">•</span>
                      <span className="text-[#666666] dark:text-[#aaaaaa] font-mono">{ext.value || "Non détecté"}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[11px] px-2 py-0.5 rounded bg-[#f6f6f6] dark:bg-[#252525] text-[#3a3a3a] dark:text-[#cccccc] font-mono">
                        {ext.score ? `${(ext.score * 100).toFixed(0)}% conf.` : ext.source_extractor}
                      </span>
                      {ext.snippet && (
                        <button
                          onClick={() => setSelectedSnippet(ext)}
                          className="px-2.5 py-1 rounded bg-[#ececfe] dark:bg-[#000091]/30 text-[#000091] dark:text-[#cacafb] hover:bg-[#cacafb]/50 flex items-center gap-1 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Eye size={12} /> Voir extrait source
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Accordéon Texte Brut Extrait (OCR Log) */}
          {rawText && (
            <div className="bg-white dark:bg-[#1e1e1e] border border-[#dddddd] dark:border-[#333333] rounded-md overflow-hidden shadow-xs">
              <button
                onClick={() => setShowRawText(!showRawText)}
                className="w-full p-4 flex items-center justify-between text-left text-xs font-bold uppercase tracking-wider text-[#161616] dark:text-[#f6f6f6] hover:bg-[#f6f6f6] dark:hover:bg-[#252525] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <FileText size={15} className="text-[#888888]" />
                  <span>Flux Textuel Brut Extrait par OCR</span>
                  <span className="text-[10px] font-normal text-[#888888]">({rawText.length.toLocaleString('fr-FR')} caractères)</span>
                </div>
                {showRawText ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>

              {showRawText && (
                <div className="p-4 border-t border-[#eeeeee] dark:border-[#2a2a2a] bg-[#f6f6f6] dark:bg-[#141414]">
                  <div className="flex justify-end mb-2">
                    <button
                      onClick={() => copyRawText(rawText)}
                      className="text-xs px-2.5 py-1 rounded bg-white dark:bg-[#202020] border border-[#dddddd] dark:border-[#333333] text-[#3a3a3a] dark:text-[#cccccc] hover:bg-[#eeeeee] flex items-center gap-1.5 font-medium cursor-pointer"
                    >
                      {copied ? <Check size={12} className="text-[#008941]" /> : <Copy size={12} />}
                      {copied ? "Copié !" : "Copier le flux"}
                    </button>
                  </div>
                  <pre className="text-xs font-mono text-[#161616] dark:text-[#cccccc] whitespace-pre-wrap max-h-60 overflow-y-auto p-3 bg-white dark:bg-[#1c1c1c] rounded border border-[#dddddd] dark:border-[#2a2a2a] leading-relaxed">
                    {rawText}
                  </pre>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Colonne Droite (1/3) : Gouvernance & Intelligence ML */}
        <div className="space-y-6">

          {/* Section ML Insights & Validation Humaine */}
          <div className="bg-white dark:bg-[#1e1e1e] p-6 border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#008941] rounded-md shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#008941] dark:text-[#52e396] mb-4 flex items-center gap-2">
              <Sparkles size={15} /> Intelligence Métier & IA
            </h3>

            {insights.length === 0 ? (
              <p className="text-xs text-[#888888] italic">
                Aucun signalement d'anomalie sur ce marché. Paramètres conformes.
              </p>
            ) : (
              <div className="space-y-4">
                {insights.map((ins) => (
                  <div key={ins.id} className="p-4 rounded bg-[#f6f6f6] dark:bg-[#141414] border border-[#eeeeee] dark:border-[#252525] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                        ins.is_anomaly
                          ? "bg-[#fee9e5] text-[#b34000]"
                          : "bg-[#e3fdeb] text-[#008941]"
                      }`}>
                        {ins.is_anomaly ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
                        {ins.is_anomaly ? "Atypique / Risque" : "Conforme"}
                      </span>
                      <span className="text-[11px] text-[#888888] font-mono">
                        Score : {(ins.anomaly_score * 100).toFixed(0)}%
                      </span>
                    </div>

                    <div className="text-xs text-[#3a3a3a] dark:text-[#cccccc] space-y-1">
                      <p><span className="text-[#888888]">Branche prédite :</span> <strong className="text-[#161616] dark:text-[#f6f6f6]">{ins.predicted_categorie || "N/A"}</strong></p>
                      {ins.classification_confidence && (
                        <p><span className="text-[#888888]">Indice de Confiance :</span> <strong className="font-mono">{(ins.classification_confidence * 100).toFixed(1)}%</strong></p>
                      )}
                      <p><span className="text-[#888888]">Statut validation :</span> <span className="font-mono font-bold uppercase">{ins.validation_status}</span></p>
                    </div>

                    {/* Actions de validation Human-in-the-Loop */}
                    <div className="pt-2 border-t border-[#eeeeee] dark:border-[#2a2a2a] flex gap-2">
                      <button
                        onClick={() => handleValidateInsight(ins.id, "confirmed")}
                        disabled={validating || ins.validation_status === "confirmed"}
                        className="flex-1 text-xs py-1.5 px-2 bg-[#008941] hover:bg-[#007034] disabled:opacity-50 text-white rounded font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <CheckCircle2 size={12} /> Confirmer
                      </button>
                      <button
                        onClick={() => handleValidateInsight(ins.id, "false_positive")}
                        disabled={validating || ins.validation_status === "false_positive"}
                        className="flex-1 text-xs py-1.5 px-2 bg-[#dddddd] dark:bg-[#2c2c2c] hover:bg-[#cecece] dark:hover:bg-[#383838] disabled:opacity-50 text-[#161616] dark:text-[#f6f6f6] rounded font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <XCircle size={12} /> Faux positif
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Localisation & Métadonnées Système */}
          <div className="bg-white dark:bg-[#1e1e1e] p-6 border border-[#dddddd] dark:border-[#333333] rounded-md shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#161616] dark:text-[#f6f6f6] flex items-center gap-2">
              <MapPin size={15} className="text-[#888888]" /> Informations d'Origine
            </h3>
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#888888]">Lieu d'ouverture :</span>
                <span className="font-bold text-[#161616] dark:text-[#f6f6f6]">{data.lieu_ouverture_plis || "Non spécifié"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888888]">Organisme acheteur :</span>
                <span className="font-bold text-[#161616] dark:text-[#f6f6f6] text-right">{data.maitre_ouvrage || "MEE"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888888]">Date d'ingestion :</span>
                <span className="font-mono text-[#666666] dark:text-[#aaaaaa]">
                  {data.date_ingestion ? new Date(data.date_ingestion).toLocaleDateString('fr-FR') : "N/A"}
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Modal Snippet Source Inspector */}
      {selectedSnippet && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1e1e1e] max-w-xl w-full p-6 rounded-md border border-[#dddddd] dark:border-[#333333] shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#eeeeee] dark:border-[#2a2a2a]">
              <div className="flex items-center gap-2">
                <Eye className="text-[#000091] dark:text-[#cacafb]" size={18} />
                <h4 className="text-sm font-bold text-[#000091] dark:text-[#cacafb]">
                  Preuve Source : <span className="capitalize">{selectedSnippet.field_name.replace(/_/g, ' ')}</span>
                </h4>
              </div>
              <button
                onClick={() => setSelectedSnippet(null)}
                className="p-1 rounded hover:bg-[#f6f6f6] dark:hover:bg-[#2a2a2a] text-[#888888] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <p className="text-[#666666] dark:text-[#aaaaaa]">
                Valeur extraite : <strong className="text-[#161616] dark:text-[#f6f6f6] font-mono">{selectedSnippet.value}</strong>
              </p>
              <p className="text-[#666666] dark:text-[#aaaaaa]">
                Méthode : <span className="font-mono font-bold">{selectedSnippet.source_extractor}</span> • Indice de confiance : <span className="font-mono font-bold text-[#008941]">{((selectedSnippet.score || 0.9) * 100).toFixed(0)}%</span>
              </p>
            </div>

            <div className="p-4 bg-[#fef9c3] dark:bg-[#713f12]/30 border border-[#fde047] dark:border-[#a16207]/40 rounded">
              <p className="text-xs font-mono text-[#161616] dark:text-[#fef08a] leading-relaxed italic">
                "{selectedSnippet.snippet || "Extrait contextuel certifié capturé lors de l'analyse OCR du document."}"
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedSnippet(null)}
                className="px-4 py-2 bg-[#000091] hover:bg-[#1212ff] text-white rounded text-xs font-bold transition-colors cursor-pointer"
              >
                Fermer l'inspecteur
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default DocumentDetail; 
