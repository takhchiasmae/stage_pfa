import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, Sparkles, ShieldCheck, Database, FileText, Cpu, CheckCircle2, ChevronDown, ChevronUp, Calculator, ExternalLink } from 'lucide-react';
import logoMee from '../assets/logo-mee.png';

const LandingPage = () => {
  const navigate = useNavigate();
  const [activeTourTab, setActiveTourTab] = useState(0);
  const [aoCount, setAoCount] = useState(250);
  const [pagesCount, setPagesCount] = useState(80);
  const [openFaq, setOpenFaq] = useState(0);

  const hoursSaved = Math.round(aoCount * 2.95);

  const tourPanes = [
    {
      badge: 'Pipeline Asynchrone',
      badgeColor: 'bg-[#e3fdeb] text-[#008941]',
      title: 'Ingestion Massive, Décompression ZIP & Déduplication SHA-256',
      desc: 'Déposez des dossiers complets comprenant des dizaines de scans PDF ou archives ZIP. Le système calcule immédiatement une empreinte cryptographique SHA-256 pour garantir l\'intégrité et éliminer les doublons.',
      renderCode: () => (
        <div className="bg-[#1b1b1b] text-[#a3e635] p-5 font-mono text-xs rounded-md leading-relaxed border border-[#333333] shadow-inner">
          <p>&gt; [INGEST] Reception ZIP : CPS_Barrages_2026.zip</p>
          <p className="text-zinc-400">&gt; [HASH] SHA256: e3b0c44298fc1c149afbf4c8996fb924... [UNIQUE]</p>
          <p>&gt; [OCR] Parsing 148 pages PDF... Fiabilité: 98.7%</p>
          <p className="text-amber-400">&gt; [NLP] Détection 4 entités clés (Budget, Caution, Délais, Pénalités)</p>
          <p className="text-emerald-400 font-bold">&gt; [PIPELINE] Document indexé en 1.84s ✓</p>
        </div>
      ),
    },
    {
      badge: 'Indexation Inversée',
      badgeColor: 'bg-[#ececfe] text-[#000091]',
      title: 'Recherche Plein Texte Instantanée (< 20 ms)',
      desc: 'Interrogez l\'ensemble des clauses techniques et administratives avec un surlignage instantané des termes métier (barrages, dragage, assainissement, topographie) couplé à un filtrage multicritères géographique et sectoriel.',
      renderCode: () => (
        <div className="bg-[#f6f6f6] dark:bg-[#202020] border border-[#dddddd] dark:border-[#333333] p-5 rounded-md">
          <div className="flex items-center justify-between mb-2">
            <strong className="text-[#000091] dark:text-[#cacafb] text-sm">AO-MEE-2026-0842 : Travaux RN1 Tiznit-Guelmim</strong>
            <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">Score FTS 98%</span>
          </div>
          <p className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-2 leading-relaxed">
            ...exécution des <mark className="bg-[#fef08a] px-1 py-0.5 rounded font-semibold text-black">travaux d'élargissement et de renforcement</mark> de la chaussée...
          </p>
          <div className="mt-4 flex gap-4 text-xs font-mono text-zinc-500">
            <span>Budget : 48 500 000 MAD</span>
            <span>•</span>
            <span>Délai : 12 mois</span>
          </div>
        </div>
      ),
    },
    {
      badge: 'Audibilité Totale',
      badgeColor: 'bg-[#fee9e5] text-[#b34000]',
      title: 'Traçabilité Documentaire "Click-to-Source"',
      desc: 'Chaque chiffre extrait (budget estimé, délai d\'exécution, montant de la caution provisoire) est directement cliquable et ouvre la preuve textuelle exacte capturée dans le document original scanné.',
      renderCode: () => (
        <div className="bg-[#222436] text-[#edf2f4] p-5 font-mono text-xs rounded-md border border-[#3e4265] shadow-inner leading-relaxed">
          <div className="text-amber-400 font-bold mb-2">[EXTRAIT SOURCE CERTIFIÉ]</div>
          <p className="text-zinc-300">
            "Article 18 du CPS : La caution provisoire est fixée à la somme forfaitaire de <span className="bg-[#fca311] text-black font-bold px-1.5 py-0.5 rounded">720 000,00 DH</span> pour le lot unique."
          </p>
          <div className="mt-3 text-[11px] text-zinc-400 border-t border-zinc-700 pt-2 flex justify-between">
            <span>Source: CPS_Scan_Page_18.pdf</span>
            <span>Confiance: 99.2%</span>
          </div>
        </div>
      ),
    },
    {
      badge: 'Intelligence Artificielle',
      badgeColor: 'bg-[#ececfe] text-[#000091]',
      title: 'Classification Supervisée & Détection d\'Anomalies',
      desc: 'Classifiez automatiquement les marchés dans les 4 branches (Travaux, Fournitures, Services, Études) et détectez instantanément les clauses non conformes au Décret n° 2-22-431 grâce à l\'algorithme Isolation Forest.',
      renderCode: () => (
        <div className="bg-[#f5f5fe] dark:bg-[#1a1a2e] border border-[#cacafb] dark:border-[#333333] p-5 rounded-md space-y-3">
          <div className="flex justify-between items-center text-xs">
            <span className="text-[#666666] dark:text-[#aaaaaa]">Classification ML :</span>
            <strong className="text-[#000091] dark:text-[#cacafb] text-sm">Travaux Routiers (96.4%)</strong>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-[#666666] dark:text-[#aaaaaa]">Détection d'Anomalie :</span>
            <span className="px-2.5 py-0.5 rounded bg-[#e3fdeb] text-[#008941] font-bold text-xs">Dossier Régulier</span>
          </div>
          <div className="w-full bg-[#dddddd] dark:bg-zinc-700 h-2 rounded-full overflow-hidden">
            <div className="bg-[#000091] dark:bg-[#7878ff] h-full rounded-full" style={{ width: '96.4%' }}></div>
          </div>
        </div>
      ),
    },
  ];

  const faqs = [
    {
      q: "Comment l'OCR traite-t-il les documents scannés de mauvaise qualité ?",
      a: "Le moteur intègre un pré-traitement morphologique (redressement d'angle, binarisation adaptative, suppression du bruit de fond) permettant d'atteindre plus de 98.5% de fiabilité même sur des photocopies anciennes ou des impressions monochromes dégradées."
    },
    {
      q: "Où sont stockées les données et quel est le niveau de sécurité ?",
      a: "L'ensemble des données et des modèles d'IA est hébergé en environnement souverain sécurisé au sein du Ministère de l'Équipement et de l'Eau, avec authentification JWT, RBAC multi-rôles, conformité CNDP et journal d'audit immuable UTC."
    },
    {
      q: "Quelle est la conformité avec le Décret n° 2-22-431 des marchés publics ?",
      a: "Le moteur intègre les règles métier du Décret 2-22-431 pour contrôler automatiquement les seuils de caution provisoire, les délais minimaux de publication et la catégorisation réglementaire des prestations."
    },
    {
      q: "Est-il possible d'exporter les résultats et analyses vers Excel ou SIG ?",
      a: "Oui, la plateforme propose des exports instantanés aux formats CSV, Excel normalisé (.xlsx) et flux JSON compatibles avec les outils décisionnels et SIG du Ministère."
    }
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-[#161616] text-[#161616] dark:text-[#f6f6f6] font-sans selection:bg-[#000091] selection:text-white">
      
      {/* 1. Bandeau Gouvernemental Officiel */}
      <div className="bg-[#f6f6f6] dark:bg-[#111111] border-b border-[#dddddd] dark:border-[#2a2a2a] text-[11px] py-1.5 text-[#666666] dark:text-[#aaaaaa]">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-1">
          <div className="flex items-center gap-2 font-medium">
            <span>🇲🇦</span>
            <strong>Royaume du Maroc</strong> — Ministère de l'Équipement et de l'Eau
          </div>
          <div className="font-mono text-[10px] text-[#000091] dark:text-[#cacafb]">
            Plateforme Numérique Souveraine • Décret n° 2-22-431
          </div>
        </div>
      </div>

      {/* 2. Header DSFR */}
      <header className="sticky top-0 z-50 bg-white/95 dark:bg-[#161616]/95 backdrop-blur-md border-b border-[#dddddd] dark:border-[#2a2a2a] shadow-xs">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Logo officiel du Ministère */}
            <div className="bg-white p-2 rounded border border-[#dddddd] dark:border-[#333333] shadow-xs flex items-center shrink-0">
              <img 
                src={logoMee} 
                alt="Royaume du Maroc - Ministère de l'Équipement et de l'Eau" 
                className="h-10 sm:h-12 w-auto object-contain"
              />
            </div>
            <div>
              <div className="text-lg font-extrabold text-[#000091] dark:text-[#cacafb] tracking-tight">GED Intelligente MEE</div>
              <div className="text-xs text-[#666666] dark:text-[#aaaaaa] font-medium hidden lg:block">
                Plateforme Décisionnelle & Intelligence Artificielle des Marchés Publics
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded bg-[#e3fdeb] text-[#008941] font-bold">
              <span className="fr-pulse-dot"></span> FastAPI + React 19
            </span>
            <button 
              onClick={() => navigate('/login')}
              className="bg-[#000091] hover:bg-[#1212ff] text-white px-4 py-2 rounded text-xs font-bold transition-all shadow-sm hover:shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              Espace Agent <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Barre de navigation interne */}
        <nav className="border-t border-[#eeeeee] dark:border-[#222222] bg-[#ffffff] dark:bg-[#1a1a1a]">
          <div className="max-w-7xl mx-auto px-6 flex gap-6 overflow-x-auto text-xs font-semibold py-2">
            <a href="#accueil" className="text-[#000091] dark:text-[#cacafb] hover:underline whitespace-nowrap">Présentation</a>
            <a href="#tour" className="text-[#3a3a3a] dark:text-[#cccccc] hover:text-[#000091] dark:hover:text-white whitespace-nowrap">Démonstration & Modules</a>
            <a href="#impact" className="text-[#3a3a3a] dark:text-[#cccccc] hover:text-[#000091] dark:hover:text-white whitespace-nowrap">Chiffres Clés</a>
            <a href="#simulateur" className="text-[#3a3a3a] dark:text-[#cccccc] hover:text-[#000091] dark:hover:text-white whitespace-nowrap">Calculateur d'Impact</a>
            <a href="#faq" className="text-[#3a3a3a] dark:text-[#cccccc] hover:text-[#000091] dark:hover:text-white whitespace-nowrap">Questions Fréquentes</a>
          </div>
        </nav>
      </header>

      {/* 3. Hero Section Créative avec Laser Scanner */}
      <section id="accueil" className="py-16 md:py-24 bg-gradient-to-b from-[#f5f5fe] via-white to-white dark:from-[#1a1a2e] dark:via-[#161616] dark:to-[#161616] border-b border-[#dddddd] dark:border-[#2a2a2a] relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Colonne Gauche (Texte & Actions) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 rounded text-xs font-bold bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb] uppercase tracking-wide">
                Gouvernance Documentaire & IA
              </span>
              <span className="px-3 py-1 rounded text-xs font-bold bg-[#e3fdeb] text-[#008941] dark:bg-emerald-950/40 dark:text-[#52e396] uppercase tracking-wide">
                Décret n° 2-22-431
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold text-[#000091] dark:text-[#cacafb] leading-[1.15] tracking-tight">
              La Puissance de l'IA pour Décrypter <span className="text-[#161616] dark:text-white">les Appels d'Offres</span>.
            </h1>

            <p className="text-base sm:text-lg text-[#666666] dark:text-[#aaaaaa] leading-relaxed max-w-2xl">
              Transformez des milliers de cahiers des charges scannés (CPS, RC, Avis) en données décisionnelles exploitables en temps réel. Moteur OCR haute fidélité, recherche instantanée (&lt; 20 ms) et détection automatique des anomalies réglementaires.
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <button 
                onClick={() => navigate('/dashboard')}
                className="bg-[#000091] hover:bg-[#1212ff] text-white px-6 py-3 rounded text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer"
              >
                Explorer les Capacités Métier <ArrowRight size={16} />
              </button>
              <a 
                href="#simulateur"
                className="bg-transparent hover:bg-[#f5f5fe] dark:hover:bg-[#202020] border-2 border-[#000091] text-[#000091] dark:text-[#cacafb] px-6 py-3 rounded text-sm font-bold transition-all"
              >
                Calculer le Gain de Temps
              </a>
            </div>
          </div>

          {/* Colonne Droite (Carte Laser OCR Interactive) */}
          <div className="lg:col-span-5">
            <div className="bg-white dark:bg-[#1e1e1e] border border-[#cecece] dark:border-[#333333] border-t-4 border-t-[#000091] rounded-md p-6 shadow-xl relative">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="fr-pulse-dot"></span>
                  <span className="text-xs font-bold text-[#008941] dark:text-[#52e396] uppercase">
                    MOTEUR D'EXTRACTION ACTIF
                  </span>
                </div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb]">
                  AO-MEE-2026-0842
                </span>
              </div>

              {/* Laser Scanner */}
              <div className="fr-laser-scanner mb-4">
                <div className="fr-laser-line"></div>
                <div className="font-mono text-xs text-[#666666] dark:text-[#cccccc] space-y-1.5 leading-relaxed">
                  <p className="text-[11px] text-zinc-400">[OCR SCAN] Extrait CPS n° 14/2026/MEE :</p>
                  <p className="bg-[#fef08a] text-black font-semibold p-1.5 rounded">
                    "Article 18 : La caution provisoire est fixée à la somme de 720 000,00 DH. Délai global des travaux routiers : 12 mois."
                  </p>
                  <p className="text-[#000091] dark:text-[#cacafb] font-bold text-[11px]">
                    → Entités extraites : [Budget: 48.5M MAD, Caution: 720k MAD, Délai: 12m]
                  </p>
                </div>
              </div>

              {/* 2 Badges de statut métriques */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-[#f5f5fe] dark:bg-[#000091]/20 p-3 rounded border-l-4 border-[#000091]">
                  <span className="text-[10px] text-[#666666] dark:text-[#aaaaaa] block font-medium">Classement ML</span>
                  <strong className="text-[#000091] dark:text-[#cacafb] text-xs">Travaux Routiers</strong> <span className="text-[11px] text-zinc-500">(96.8%)</span>
                </div>
                <div className="bg-[#e3fdeb] dark:bg-emerald-950/30 p-3 rounded border-l-4 border-[#008941]">
                  <span className="text-[10px] text-[#666666] dark:text-[#aaaaaa] block font-medium">Décret 2-22-431</span>
                  <strong className="text-[#008941] dark:text-[#52e396] text-xs">100% Conforme</strong>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 4. Chiffres Clés DSFR (Impact Strip) */}
      <section id="impact" className="bg-[#000091] text-white py-12 border-b border-[#000070]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center md:text-left">
            <div>
              <div className="text-4xl font-extrabold tracking-tight mb-1">4 128+</div>
              <div className="text-xs uppercase font-bold text-[#cacafb] tracking-wider">Marchés Référencés</div>
            </div>
            <div>
              <div className="text-4xl font-extrabold tracking-tight mb-1">14.8 Md</div>
              <div className="text-xs uppercase font-bold text-[#cacafb] tracking-wider">Volume Financier (MAD)</div>
            </div>
            <div>
              <div className="text-4xl font-extrabold tracking-tight mb-1">&lt; 20 ms</div>
              <div className="text-xs uppercase font-bold text-[#cacafb] tracking-wider">Recherche Plein Texte</div>
            </div>
            <div>
              <div className="text-4xl font-extrabold tracking-tight mb-1">85.7 %</div>
              <div className="text-xs uppercase font-bold text-[#cacafb] tracking-wider">Précision Modèle ML</div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Visite Guidée des Modules (Tabs) */}
      <section id="tour" className="py-20 bg-[#ffffff] dark:bg-[#161616] border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div className="max-w-7xl mx-auto px-6">
          
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="px-3 py-1 rounded text-xs font-bold bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb] uppercase tracking-wide">
              Visite Guidée des Capacités
            </span>
            <h2 className="text-3xl font-extrabold text-[#000091] dark:text-[#cacafb] mt-3 mb-3">
              Une Suite Complète pour Chaque Étape du Cycle de Marché
            </h2>
            <p className="text-sm text-[#666666] dark:text-[#aaaaaa]">
              Découvrez comment l'architecture FastAPI + React 19 fluidifie le travail des acheteurs et auditeurs.
            </p>
          </div>

          <div className="bg-white dark:bg-[#1e1e1e] border border-[#cecece] dark:border-[#333333] rounded-md shadow-lg overflow-hidden">
            {/* Tab navigation */}
            <div className="grid grid-cols-2 md:grid-cols-4 bg-[#f6f6f6] dark:bg-[#141414] border-b border-[#dddddd] dark:border-[#333333]">
              {['1. Ingestion & OCR', '2. Moteur FTS Rapide', '3. Click-to-Source', '4. Studio IA & Décret'].map((label, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveTourTab(idx)}
                  className={`py-4 px-4 text-xs font-bold text-left transition-all border-b-4 cursor-pointer ${
                    activeTourTab === idx
                      ? 'bg-white dark:bg-[#1e1e1e] text-[#000091] dark:text-[#cacafb] border-b-[#000091]'
                      : 'text-[#666666] dark:text-[#888888] border-b-transparent hover:bg-[#eeeeee] dark:hover:bg-[#1f1f1f]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Tab content pane */}
            <div className="p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded ${tourPanes[activeTourTab].badgeColor}`}>
                  {tourPanes[activeTourTab].badge}
                </span>
                <h3 className="text-xl font-bold text-[#000091] dark:text-[#cacafb]">
                  {tourPanes[activeTourTab].title}
                </h3>
                <p className="text-sm text-[#666666] dark:text-[#aaaaaa] leading-relaxed">
                  {tourPanes[activeTourTab].desc}
                </p>
                <div className="pt-2">
                  <button 
                    onClick={() => navigate('/dashboard')}
                    className="text-xs font-bold text-[#000091] dark:text-[#cacafb] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    Tester ce module en direct →
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                {tourPanes[activeTourTab].renderCode()}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 6. Simulateur de Gain de Productivité & ROI */}
      <section id="simulateur" className="py-20 bg-[#f6f6f6] dark:bg-[#1a1a1a] border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <span className="px-3 py-1 rounded text-xs font-bold bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb] uppercase tracking-wide">
              Outil d'Évaluation
            </span>
            <h2 className="text-3xl font-extrabold text-[#000091] dark:text-[#cacafb] mt-3 mb-3">
              Estimez le Gain de Productivité pour Votre Direction
            </h2>
            <p className="text-sm text-[#666666] dark:text-[#aaaaaa]">
              Simulez le volume d'heures d'analyse et les risques d'omission évités grâce au traitement automatisé.
            </p>
          </div>

          <div className="bg-white dark:bg-[#1e1e1e] border border-[#cecece] dark:border-[#333333] rounded-md shadow-md grid grid-cols-1 md:grid-cols-12 overflow-hidden">
            {/* Inputs sliders */}
            <div className="md:col-span-7 p-8 space-y-6">
              <div>
                <div className="flex justify-between items-center text-xs font-bold mb-2">
                  <span className="text-[#161616] dark:text-[#f6f6f6]">Nombre d'appels d'offres par an :</span>
                  <span className="text-[#000091] dark:text-[#cacafb] font-mono text-sm">{aoCount} AO</span>
                </div>
                <input 
                  type="range" 
                  min="20" 
                  max="1000" 
                  step="10" 
                  value={aoCount}
                  onChange={(e) => setAoCount(parseInt(e.target.value))}
                  className="w-full accent-[#000091] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between items-center text-xs font-bold mb-2">
                  <span className="text-[#161616] dark:text-[#f6f6f6]">Nombre moyen de pages par CPS :</span>
                  <span className="text-[#000091] dark:text-[#cacafb] font-mono text-sm">{pagesCount} Pages</span>
                </div>
                <input 
                  type="range" 
                  min="20" 
                  max="300" 
                  step="10" 
                  value={pagesCount}
                  onChange={(e) => setPagesCount(parseInt(e.target.value))}
                  className="w-full accent-[#000091] cursor-pointer"
                />
              </div>

              <p className="text-[11px] text-[#666666] dark:text-[#888888] italic pt-2">
                * Hypothèse de calcul : 2,95 heures d'analyse humaine économisées par dossier scanné + vérification instantanée des seuils légaux.
              </p>
            </div>

            {/* Results */}
            <div className="md:col-span-5 bg-[#f5f5fe] dark:bg-[#16162a] p-8 border-t md:border-t-0 md:border-l border-[#dddddd] dark:border-[#333333] flex flex-col justify-center space-y-4">
              <div className="bg-white dark:bg-[#202020] p-4 rounded border-l-4 border-[#000091] shadow-xs">
                <div className="text-3xl font-extrabold text-[#000091] dark:text-[#cacafb] font-mono">
                  {hoursSaved.toLocaleString('fr-FR')} h
                </div>
                <div className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-1 font-medium">
                  Temps d'instruction économisé par an
                </div>
              </div>

              <div className="bg-white dark:bg-[#202020] p-4 rounded border-l-4 border-[#008941] shadow-xs">
                <div className="text-3xl font-extrabold text-[#008941] dark:text-[#52e396] font-mono">
                  99.4 %
                </div>
                <div className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-1 font-medium">
                  Taux de détection des anomalies Décret 2-22
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ Accordion */}
      <section id="faq" className="py-20 bg-white dark:bg-[#161616] border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <span className="px-3 py-1 rounded text-xs font-bold bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb] uppercase tracking-wide">
              Foire Aux Questions
            </span>
            <h2 className="text-3xl font-extrabold text-[#000091] dark:text-[#cacafb] mt-3">
              Questions Fréquemment Posées
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div 
                  key={idx} 
                  className="border border-[#dddddd] dark:border-[#333333] rounded-md bg-white dark:bg-[#1e1e1e] overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full p-4 text-left font-bold text-sm text-[#161616] dark:text-[#f6f6f6] flex justify-between items-center hover:bg-[#f6f6f6] dark:hover:bg-[#252525] transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp size={18} className="text-[#000091] dark:text-[#cacafb]" /> : <ChevronDown size={18} className="text-zinc-400" />}
                  </button>
                  {isOpen && (
                    <div className="p-4 pt-0 text-xs text-[#666666] dark:text-[#aaaaaa] leading-relaxed border-t border-[#eeeeee] dark:border-[#2a2a2a]">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Mega Footer DSFR */}
      <footer className="bg-white dark:bg-[#141414] border-t-2 border-t-[#000091] pt-16 pb-8 text-[#161616] dark:text-[#f6f6f6]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            
            {/* Colonne 1 : Ministère */}
            <div className="space-y-3">
              <div className="bg-white p-2 rounded border border-[#dddddd] dark:border-[#333333] shadow-xs inline-block">
                <img 
                  src={logoMee} 
                  alt="Royaume du Maroc - Ministère de l'Équipement et de l'Eau" 
                  className="h-10 w-auto object-contain"
                />
              </div>
              <p className="text-xs text-[#666666] dark:text-[#aaaaaa] leading-relaxed">
                Plateforme numérique souveraine d'analyse, d'instruction et de valorisation des données des marchés publics de l'État marocain.
              </p>
            </div>

            {/* Colonne 2 : Directions */}
            <div className="text-xs space-y-2">
              <h4 className="font-bold uppercase tracking-wider text-[#161616] dark:text-[#ffffff] text-xs">Directions MEE</h4>
              <ul className="space-y-1.5 text-[#666666] dark:text-[#aaaaaa]">
                <li>Direction des Routes</li>
                <li>Direction des Ports & DPMM</li>
                <li>Aménagements Hydrauliques</li>
              </ul>
            </div>

            {/* Colonne 3 : Cadre Légal */}
            <div className="text-xs space-y-2">
              <h4 className="font-bold uppercase tracking-wider text-[#161616] dark:text-[#ffffff] text-xs">Cadre Légal</h4>
              <ul className="space-y-1.5 text-[#666666] dark:text-[#aaaaaa]">
                <li>Décret n° 2-22-431</li>
                <li>Portail des Marchés Publics</li>
                <li>Loi 31-13 Accès à l'Information</li>
              </ul>
            </div>

            {/* Colonne 4 : Support & Accès */}
            <div className="text-xs space-y-2">
              <h4 className="font-bold uppercase tracking-wider text-[#161616] dark:text-[#ffffff] text-xs">Support Technique</h4>
              <ul className="space-y-1.5 text-[#666666] dark:text-[#aaaaaa]">
                <li>
                  <button onClick={() => navigate('/pipeline')} className="hover:text-[#000091] dark:hover:text-[#cacafb] cursor-pointer">
                    Console WebSocket Live
                  </button>
                </li>
                <li>
                  <button onClick={() => navigate('/login')} className="hover:text-[#000091] dark:hover:text-[#cacafb] cursor-pointer">
                    Espace Agent Authentifié
                  </button>
                </li>
              </ul>
            </div>

          </div>

          <div className="border-t border-[#dddddd] dark:border-[#2a2a2a] pt-6 flex flex-col sm:flex-row justify-between items-center gap-2 text-[11px] text-[#666666] dark:text-[#888888]">
            <div>Accessibilité : totalement conforme (RGAA) • CNDP • Décret n° 2-22-431</div>
            <div>GED Intelligente MEE — Version 2.4 (FastAPI + React 19)</div>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default LandingPage; 