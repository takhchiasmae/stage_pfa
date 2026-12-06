import React, { useEffect, useRef, useState } from 'react';
import { Upload as UploadIcon, File, ShieldCheck, CheckCircle2, AlertCircle, FileArchive, FileText, ArrowRight, RefreshCw, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';

const MAX_UPLOAD_SIZE = 100 * 1024 * 1024;
const STATUS_STEPS = {
  raw_zip: 30,
  extracted: 65,
  ocr_processed: 100,
};

const Upload = () => {
  const navigate = useNavigate();
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [uploadedDocId, setUploadedDocId] = useState(null);
  const [extractedSummary, setExtractedSummary] = useState(null);
  const fileInputRef = useRef(null);
  const pollingRef = useRef(null);

  const stopPolling = () => {
    if (pollingRef.current) {
      window.clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  useEffect(() => stopPolling, []);

  const fetchDocDetails = async (documentId) => {
    try {
      const res = await apiClient.get(`/api/v1/ged/documents/${documentId}/status`);
      setExtractedSummary(res.data);
    } catch (err) {
      console.warn("Impossible de récupérer les détails", err);
    }
  };

  const startPolling = (documentId) => {
    stopPolling();
    pollingRef.current = window.setInterval(async () => {
      try {
        const response = await apiClient.get(`/api/v1/ged/documents/${documentId}/preview`);
        const nextStatus = response.data.status;
        setStatus(nextStatus);

        if (nextStatus === 'failed') {
          stopPolling();
          toast.error('Échec du traitement du fichier.');
          return;
        }

        const nextProgress = STATUS_STEPS[nextStatus] || 30;
        setProgress(nextProgress);
        if (nextStatus === 'ocr_processed') {
          stopPolling();
          toast.success('Traitement terminé : OCR et indexation effectués.');
          fetchDocDetails(documentId);
          window.dispatchEvent(new Event('notification-refresh'));
        }

      } catch (error) {
        stopPolling();
        toast.error('Le statut du traitement ne peut pas être consulté.');
        console.error(error);
      }
    }, 1500);
  };

  const handleUpload = async (selectedFile) => {
    if (!selectedFile) return;
    const nameLower = selectedFile.name.toLowerCase();
    const isAllowed = nameLower.endsWith('.zip') || nameLower.endsWith('.pdf') || nameLower.endsWith('.docx');
    if (!isAllowed) {
      toast.error('Formats acceptés : ZIP, PDF ou DOCX.');
      return;
    }
    if (selectedFile.size > MAX_UPLOAD_SIZE) {
      toast.error('Le fichier dépasse la taille maximale autorisée (100 Mo).');
      return;
    }

    setFile(selectedFile);
    setProgress(5);
    setStatus('upload');
    setExtractedSummary(null);
    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await apiClient.post('/api/v1/ged/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (event) => {
          if (!event.total) return;
          setProgress(Math.min(Math.round((event.loaded * 100) / event.total), 30));
        },
      });

      const docId = response.data.document_id;
      setUploadedDocId(docId);
      const isDone = response.data.status === 'ocr_processed';
      setProgress(isDone ? 100 : 30);
      setStatus(response.data.status);
      toast.success(response.data.message || 'Fichier importé. Traitement en cours…');

      if (isDone) {
        fetchDocDetails(docId);
        window.dispatchEvent(new Event('notification-refresh'));
      } else {

        startPolling(docId);
      }
    } catch (error) {
      setProgress(0);
      setStatus('failed');
      setFile(null);
      const errMsg = error.response?.data?.detail || 'Erreur lors de l’envoi du fichier. Vérifiez votre connexion ou authentification.';
      toast.error(errMsg);
      console.error(error);
    }
  };

  const reset = () => {
    stopPolling();
    setFile(null);
    setProgress(0);
    setStatus('');
    setUploadedDocId(null);
    setExtractedSummary(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="p-8 h-full flex flex-col items-center justify-center space-y-6 max-w-2xl mx-auto w-full font-sans">
      <div className="text-center space-y-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb] text-xs font-bold uppercase tracking-wider mb-2">
          <ShieldCheck size={14} /> Pipeline d'Ingestion, OCR & Extraction NLP
        </div>
        <h1 className="text-2xl font-extrabold text-[#000091] dark:text-[#cacafb] tracking-tight">
          Téléversement & Traitement Intelligent
        </h1>
        <p className="text-xs text-[#666666] dark:text-[#aaaaaa] max-w-md mx-auto">
          Déposez un dossier d'appel d'offres (ZIP, PDF scanné ou DOCX). Le système extrait automatiquement les clauses, montants et garanties.
        </p>
      </div>

      <div className="w-full">
        {!file ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') fileInputRef.current?.click();
            }}
            onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              handleUpload(event.dataTransfer.files[0]);
            }}
            className={`border-2 border-dashed rounded-md p-12 text-center transition-all cursor-pointer shadow-xs ${
              isDragging 
                ? 'border-[#000091] bg-[#f5f5fe] dark:bg-[#000091]/20' 
                : 'border-[#cccccc] dark:border-[#333333] bg-white dark:bg-[#1e1e1e] hover:border-[#000091] dark:hover:border-[#cacafb]'
            }`}
          >
            <UploadIcon size={36} className="mx-auto mb-3 text-[#000091] dark:text-[#cacafb]" strokeWidth={1.75} />
            <p className="text-sm font-bold text-[#161616] dark:text-[#f6f6f6] mb-1">
              Cliquez ou glissez un dossier d'appel d'offres
            </p>
            <p className="text-xs text-[#666666] dark:text-[#aaaaaa]">
              Formats supportés : <strong className="text-[#000091] dark:text-[#cacafb]">ZIP</strong> (multi-fichiers), <strong className="text-[#000091] dark:text-[#cacafb]">PDF</strong> (texte ou scanné), <strong className="text-[#000091] dark:text-[#cacafb]">DOCX</strong>
            </p>
            <div className="mt-4 text-[10px] text-[#888888] font-mono">
              Empreinte cryptographique SHA-256 calculée à la volée • Taille max : 100 Mo
            </div>
            <input 
              ref={fileInputRef} 
              type="file" 
              className="hidden" 
              accept=".zip,.pdf,.docx,application/zip,application/pdf" 
              onChange={(event) => handleUpload(event.target.files?.[0])} 
            />
          </div>
        ) : (
          <div className="bg-white dark:bg-[#1e1e1e] p-6 rounded-md border border-[#cecece] dark:border-[#333333] border-t-4 border-t-[#000091] shadow-md space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#f5f5fe] dark:bg-[#000091]/20 rounded flex items-center justify-center shrink-0">
                {file.name.endsWith('.zip') ? (
                  <FileArchive size={24} className="text-[#000091] dark:text-[#cacafb]" />
                ) : (
                  <File size={24} className="text-[#000091] dark:text-[#cacafb]" />
                )}
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-bold text-[#161616] dark:text-[#f6f6f6] truncate">{file.name}</p>
                <p className="text-xs text-[#666666] dark:text-[#aaaaaa] font-mono">
                  {(file.size / 1024 / 1024).toFixed(2)} Mo {status && `• Statut : ${status}`}
                </p>
              </div>
              <span className="text-sm font-extrabold text-[#000091] dark:text-[#cacafb] font-mono">{progress}%</span>
            </div>

            {/* Stepper bar */}
            <div className="space-y-3">
              {[
                { label: '1. Téléversement & Calcul Hash SHA-256', threshold: 30 },
                { label: '2. Décompression & Extraction OCR / NLP', threshold: 65 },
                { label: '3. Contrôle Décret 2-22 & Indexation FTS', threshold: 100 },
              ].map((step) => {
                const isCompleted = progress >= step.threshold;
                return (
                  <div key={step.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className={isCompleted ? 'text-[#000091] dark:text-[#cacafb]' : 'text-[#888888]'}>
                        {step.label}
                      </span>
                      {isCompleted && <span className="text-[#008941] text-[11px]">✓</span>}
                    </div>
                    <div className="w-full bg-[#eeeeee] dark:bg-[#252525] rounded-full h-1.5 overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-300 ${
                          isCompleted ? 'bg-[#000091] dark:bg-[#7878ff]' : 'bg-transparent'
                        }`} 
                        style={{ width: `${isCompleted ? 100 : 0}%` }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Résumé de l'extraction une fois terminée */}
            {(progress === 100 || status === 'ocr_processed') && (
              <div className="p-4 bg-[#e3fdeb] dark:bg-[#1b3827]/40 border border-[#bbf7d0] dark:border-[#008941] rounded-md space-y-3">
                <div className="flex items-center gap-2 text-[#008941] dark:text-[#52e396] font-bold text-xs">
                  <CheckCircle2 size={16} />
                  <span>Document extrait, analysé par OCR et indexé avec succès !</span>
                </div>
                <p className="text-[11px] text-[#333333] dark:text-[#cccccc]">
                  L'extraction sémantique et la détection d'anomalies ont été exécutées. La fiche de consultation est prête.
                </p>

                {uploadedDocId && (
                  <button 
                    onClick={() => navigate(`/document/${uploadedDocId}`)}
                    className="w-full bg-[#008941] hover:bg-[#007035] text-white text-xs font-bold py-2.5 rounded transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                  >
                    <Eye size={14} /> Consulter la Fiche Extraite du Document →
                  </button>
                )}
              </div>
            )}

            {(progress === 100 || status === 'failed' || status === 'ocr_processed') && (
              <button 
                onClick={reset} 
                className="w-full bg-[#f6f6f6] dark:bg-[#252525] border border-[#dddddd] dark:border-[#333333] hover:bg-[#ececfe] text-[#000091] dark:text-[#cacafb] text-xs font-bold py-2.5 rounded transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw size={13} /> Traiter un autre dossier
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Upload;
