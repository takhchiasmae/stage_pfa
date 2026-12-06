import React, { useState, useEffect, useRef } from 'react';
import { Play, Database, FileText, Server, ChevronDown, ChevronRight, Loader2, CheckCircle2, XCircle, Circle } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import apiClient, { API_BASE_URL } from '../api/axios';

// Statuts possibles pour chaque étape du pipeline
const STATUS = {
  IDLE: 'idle',
  RUNNING: 'running',
  DONE: 'done',
  ERROR: 'error',
};

const STEP_LABELS = {
  scrape: '1. Lancer le Scraping (Portail Marchés)',
  extract: '2. Extraire les Données (OCR & Vision NLP)',
  ingest: '3. Ingestion & Indexation Plein Texte FTS',
};

// Regroupement des tables du schéma par domaine fonctionnel, pour que la
// liste (26 tables) soit lisible au lieu d'un flot alphabétique plat.
const SCHEMA_CATEGORIES = [
  {
    label: 'Marchés & documents',
    tables: ['marches', 'documents', 'extractions_nlp', 'ocr_logs', 'version_history', 'criteres_humains'],
  },
  {
    label: 'Référentiels',
    tables: ['agrement', 'qualification', 'type_avis', 'type_procedure', 'etat_avis', 'direction', 'ville', 'source'],
  },
  {
    label: 'Relations',
    tables: ['marche_agrement', 'marche_qualification'],
  },
  {
    label: 'Utilisateurs & sécurité',
    tables: ['users', 'roles', 'permissions', 'role_permission', 'user_role'],
  },
  {
    label: 'Alertes & recherche',
    tables: ['alert', 'alert_delivery', 'saved_search'],
  },
  {
    label: 'IA & analytique',
    tables: ['ml_insights'],
  },
  {
    label: 'Système',
    tables: ['audit_event', 'alembic_version'],
  },
];

// Range chaque table dans sa catégorie ; toute table non reconnue (ex:
// ajoutée plus tard sans mise à jour de la liste ci-dessus) atterrit dans
// "Autres" au lieu de disparaître silencieusement de l'affichage.
function groupSchemaByCategory(schema) {
  const byName = Object.fromEntries(schema.map((t) => [t.table, t]));
  const used = new Set();
  const groups = SCHEMA_CATEGORIES.map((cat) => {
    const tables = cat.tables.map((name) => byName[name]).filter(Boolean);
    tables.forEach((t) => used.add(t.table));
    return { label: cat.label, tables };
  }).filter((g) => g.tables.length > 0);

  const reste = schema.filter((t) => !used.has(t.table));
  if (reste.length > 0) groups.push({ label: 'Autres', tables: reste });
  return groups;
}

// Petit badge visuel qui reflète le statut d'une étape du pipeline
const StatusBadge = ({ status }) => {
  switch (status) {
    case STATUS.RUNNING:
      return <Loader2 size={14} className="animate-spin text-[#fca311]" />;
    case STATUS.DONE:
      return <CheckCircle2 size={14} className="text-[#008941]" />;
    case STATUS.ERROR:
      return <XCircle size={14} className="text-[#e1000f]" />;
    default:
      return <Circle size={14} className="text-zinc-500" />;
  }
};

const PipelineAdmin = () => {
  // --- Pipeline (scrape / extract / ingest) ---
  const [logBlocks, setLogBlocks] = useState([]);
  const [dates, setDates] = useState({ start: '2025-01-01', end: '2025-12-31' });
  const [status, setStatus] = useState({ scrape: STATUS.IDLE, extract: STATUS.IDLE, ingest: STATUS.IDLE });
  const [runningAction, setRunningAction] = useState(null); // null = aucune action en cours
  const [collapsed, setCollapsed] = useState({}); // { blockId: true/false }
  const ws = useRef(null);
  const consoleRef = useRef(null);
  const currentBlockId = useRef(null);

  // --- Schéma de la base ---
  const [schema, setSchema] = useState([]);
  const [schemaSearch, setSchemaSearch] = useState('');
  const [collapsedCategories, setCollapsedCategories] = useState({});

  const addSystemMessage = (text) => {
    setLogBlocks(prev => [...prev, { id: `sys-${Date.now()}-${Math.random()}`, action: null, lines: [text], system: true }]);
  };

  useEffect(() => {
    apiClient.get('/api/v1/system/schema')
      .then(res => setSchema(res.data))
      .catch(err => console.error(err));

    const token = useAuthStore.getState().token;
    if (!token) {
      addSystemMessage("Erreur : vous devez être connecté (rôle admin) pour utiliser la console.");
      return;
    }

    const wsBase = API_BASE_URL.replace(/^http/, 'ws');
    ws.current = new WebSocket(`${wsBase}/api/v1/system/ws/console?token=${encodeURIComponent(token)}`);

    ws.current.onmessage = (event) => {
      const line = event.data;

      // Détection du début/fin d'une exécution pour mettre à jour le statut de l'étape concernée
      if (line.startsWith("--- DÉBUT DE L'EXÉCUTION")) {
        setStatus(prev => runningAction ? { ...prev, [runningAction]: STATUS.RUNNING } : prev);
      }
      if (line.startsWith("--- FIN DE L'EXÉCUTION")) {
        const success = line.includes('Code de retour: 0');
        setRunningAction(current => {
          if (current) {
            setStatus(prev => ({ ...prev, [current]: success ? STATUS.DONE : STATUS.ERROR }));
          }
          return null; // libère les boutons
        });
      }

      // On ajoute la ligne au bloc courant s'il existe, sinon on la traite comme un message système
      setLogBlocks(prev => {
        if (currentBlockId.current) {
          return prev.map(b => b.id === currentBlockId.current ? { ...b, lines: [...b.lines, line] } : b);
        }
        return [...prev, { id: `sys-${Date.now()}-${Math.random()}`, action: null, lines: [line], system: true }];
      });
    };

    ws.current.onerror = (err) => {
      console.error("WebSocket Error:", err);
      addSystemMessage("❌ Erreur de connexion WebSocket. Vérifiez que le backend tourne et rechargez la page.");
    };

    ws.current.onclose = (event) => {
      if (event.code === 1008) {
        addSystemMessage("❌ Connexion fermée : Token invalide ou rôle insuffisant (Admin requis).");
      } else {
        addSystemMessage(`⚠️ Connexion WebSocket fermée (code ${event.code}). Rechargez la page pour relancer une commande.`);
      }
      setRunningAction(null);
    };

    return () => {
      if (ws.current) ws.current.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logBlocks]);

  const sendCommand = (action) => {
    if (runningAction) {
      addSystemMessage(`⏳ Patientez : "${STEP_LABELS[runningAction]}" est déjà en cours d'exécution.`);
      return;
    }
    if (action === 'scrape' && (!dates.start || !dates.end || dates.start > dates.end)) {
      addSystemMessage('Dates invalides : vérifiez la période.');
      return;
    }
    if (!window.confirm(`Confirmer l'action : ${STEP_LABELS[action]} ?`)) return;

    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      const blockId = `${action}-${Date.now()}`;
      currentBlockId.current = blockId;
      setRunningAction(action);
      setStatus(prev => ({ ...prev, [action]: STATUS.RUNNING }));
      setLogBlocks(prev => [...prev, { id: blockId, action, lines: [`> Lancement : ${STEP_LABELS[action]}`] }]);
      setCollapsed(prev => ({ ...prev, [blockId]: false }));

      ws.current.send(JSON.stringify({
        action,
        date_debut: dates.start,
        date_fin: dates.end
      }));
    } else {
      addSystemMessage("❌ Connexion WebSocket indisponible. Rechargez la page.");
    }
  };

  const toggleCollapse = (blockId) => {
    setCollapsed(prev => ({ ...prev, [blockId]: !prev[blockId] }));
  };

  const toggleCategory = (label) => {
    setCollapsedCategories(prev => ({ ...prev, [label]: !prev[label] }));
  };

  // Filtre sur le nom de table OU le nom de colonne, insensible à la casse
  const filteredSchema = schemaSearch.trim()
    ? schema
        .map((t) => ({
          ...t,
          columns: t.columns.filter(
            (c) =>
              t.table.toLowerCase().includes(schemaSearch.toLowerCase()) ||
              c.name.toLowerCase().includes(schemaSearch.toLowerCase())
          ),
        }))
        .filter(
          (t) =>
            t.table.toLowerCase().includes(schemaSearch.toLowerCase()) ||
            t.columns.length > 0
        )
    : schema;

  const schemaGroups = groupSchemaByCategory(filteredSchema);

  return (
    <div className="p-8 h-full flex flex-col space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div className="flex items-center gap-2">
          <Server className="text-[#000091] dark:text-[#cacafb]" size={20} />
          <div>
            <h1 className="text-xl font-extrabold text-[#000091] dark:text-[#cacafb] tracking-tight">
              Console d'Administration & Pipeline Système
            </h1>
            <p className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-0.5">
              Pilotage des agents de collecte Playwright, ordonnanceur OCR et inspection du schéma relationnel.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 gap-6 min-h-0">
        {/* Left Column: Controls & Schema */}
        <div className="w-1/2 flex flex-col gap-6 overflow-y-auto pr-2">

          {/* Controls */}
          <div className="bg-white dark:bg-[#1e1e1e] p-5 rounded-md border border-[#cecece] dark:border-[#333333] border-t-4 border-t-[#000091] shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#000091] dark:text-[#cacafb] mb-4">
              Contrôleur de Pipeline d'Ingestion
            </h2>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <div>
                <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1">Date de Début</label>
                <input
                  type="date"
                  value={dates.start}
                  onChange={(e) => setDates({ ...dates, start: e.target.value })}
                  disabled={!!runningAction}
                  className="w-full border border-[#dddddd] dark:border-[#333333] bg-[#f6f6f6] dark:bg-[#141414] text-[#161616] dark:text-[#f6f6f6] rounded px-3 py-1.5 text-xs focus:outline-none focus:border-[#000091] disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1">Date de Fin</label>
                <input
                  type="date"
                  value={dates.end}
                  onChange={(e) => setDates({ ...dates, end: e.target.value })}
                  disabled={!!runningAction}
                  className="w-full border border-[#dddddd] dark:border-[#333333] bg-[#f6f6f6] dark:bg-[#141414] text-[#161616] dark:text-[#f6f6f6] rounded px-3 py-1.5 text-xs focus:outline-none focus:border-[#000091] disabled:opacity-50"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => sendCommand('scrape')}
                disabled={!!runningAction}
                className="flex items-center justify-between gap-2 w-full bg-[#000091] hover:bg-[#1212ff] disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 px-3 rounded text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                <span className="flex items-center gap-2"><Play size={14} /> {STEP_LABELS.scrape}</span>
                <StatusBadge status={status.scrape} />
              </button>
              <button
                onClick={() => sendCommand('extract')}
                disabled={!!runningAction}
                className="flex items-center justify-between gap-2 w-full bg-[#008941] hover:bg-[#007034] disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 px-3 rounded text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                <span className="flex items-center gap-2"><FileText size={14} /> {STEP_LABELS.extract}</span>
                <StatusBadge status={status.extract} />
              </button>
              <button
                onClick={() => sendCommand('ingest')}
                disabled={!!runningAction}
                className="flex items-center justify-between gap-2 w-full bg-[#3a3a3a] hover:bg-[#161616] disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 px-3 rounded text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                <span className="flex items-center gap-2"><Database size={14} /> {STEP_LABELS.ingest}</span>
                <StatusBadge status={status.ingest} />
              </button>
            </div>

            {runningAction && (
              <p className="text-[11px] text-[#fca311] mt-3 flex items-center gap-1.5">
                <Loader2 size={12} className="animate-spin" />
                "{STEP_LABELS[runningAction]}" est en cours — les autres boutons sont désactivés en attendant.
              </p>
            )}
          </div>

          {/* Schema Viewer */}
          <div className="bg-white dark:bg-[#1e1e1e] p-5 rounded-md border border-[#dddddd] dark:border-[#333333] shadow-xs flex-1">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#161616] dark:text-[#f6f6f6]">
                Schéma relationnel (SQLite)
              </h2>
              <span className="text-[10px] text-[#888888]">{schema.length} tables</span>
            </div>

            <input
              type="text"
              placeholder="Rechercher une table ou une colonne..."
              value={schemaSearch}
              onChange={(e) => setSchemaSearch(e.target.value)}
              className="w-full border border-[#dddddd] dark:border-[#333333] bg-[#f6f6f6] dark:bg-[#141414] text-[#161616] dark:text-[#f6f6f6] rounded px-3 py-1.5 text-xs mb-4 focus:outline-none focus:border-[#000091]"
            />

            <div className="space-y-4">
              {schemaGroups.map((group) => {
                const isCollapsed = collapsedCategories[group.label];
                return (
                  <div key={group.label}>
                    <button
                      onClick={() => toggleCategory(group.label)}
                      className="w-full flex items-center justify-between text-left mb-2"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-wide text-[#000091] dark:text-[#cacafb] flex items-center gap-1.5">
                        {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                        {group.label}
                      </span>
                      <span className="text-[10px] text-[#888888]">{group.tables.length} table(s)</span>
                    </button>

                    {!isCollapsed && (
                      <div className="space-y-3 pl-1">
                        {group.tables.map((table, idx) => (
                          <div key={idx} className="border border-[#dddddd] dark:border-[#333333] rounded overflow-hidden">
                            <div className="bg-[#f6f6f6] dark:bg-[#141414] px-3 py-2 border-b border-[#dddddd] dark:border-[#333333] font-bold text-xs text-[#000091] dark:text-[#cacafb] flex justify-between">
                              <span className="font-mono">{table.table}</span>
                              <span className="text-[10px] text-[#888888] font-normal">{table.columns.length} colonnes</span>
                            </div>
                            <div className="p-3 text-xs bg-white dark:bg-[#1c1c1c] text-[#3a3a3a] dark:text-[#cccccc] max-h-36 overflow-y-auto">
                              <ul className="space-y-1">
                                {table.columns.map((col, cidx) => (
                                  <li key={cidx} className="flex justify-between text-[11px]">
                                    <span className={col.primary_key ? 'font-bold text-[#000091] dark:text-[#cacafb]' : ''}>{col.name}</span>
                                    <span className="text-[#888888] font-mono">{col.type}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {schemaGroups.length === 0 && (
                <p className="text-[11px] text-[#888888] text-center py-4">
                  Aucune table ne correspond à "{schemaSearch}".
                </p>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Console Terminal */}
        <div className="w-1/2 bg-[#0d0d0d] rounded-md shadow-xl border border-[#333333] flex flex-col overflow-hidden h-full">
          <div className="bg-[#181818] px-4 py-2 border-b border-[#333333] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#e1000f]"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-[#fca311]"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-[#008941]"></div>
              <span className="ml-2 text-[11px] font-mono text-zinc-400">Terminal WebSocket Live</span>
            </div>
            <span className={`text-[10px] font-mono ${runningAction ? 'text-[#fca311]' : 'text-emerald-400'}`}>
              {runningAction ? 'WS-200 BUSY' : 'WS-200 ACTIVE'}
            </span>
          </div>
          <div
            ref={consoleRef}
            className="flex-1 p-4 font-mono text-xs text-emerald-400 overflow-y-auto whitespace-pre-wrap leading-relaxed break-all bg-[#0a0a0a] space-y-2"
          >
            {logBlocks.map((block) => {
              if (block.system) {
                // Message système simple, sans encadré ni repli
                return <div key={block.id} className="text-zinc-400">{block.lines[0]}</div>;
              }
              const isCollapsed = collapsed[block.id];
              const isRunning = runningAction === block.action && block.id === currentBlockId.current;
              return (
                <div key={block.id} className="border border-[#262626] rounded">
                  <button
                    onClick={() => toggleCollapse(block.id)}
                    className="w-full flex items-center gap-2 px-2 py-1.5 bg-[#161616] hover:bg-[#1f1f1f] text-left"
                  >
                    {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                    <StatusBadge status={isRunning ? STATUS.RUNNING : status[block.action]} />
                    <span className="text-[11px] font-bold text-zinc-300">{STEP_LABELS[block.action] || block.action}</span>
                    <span className="text-[10px] text-zinc-600 ml-auto">{block.lines.length} ligne(s)</span>
                  </button>
                  {!isCollapsed && (
                    <div className="p-2 border-t border-[#262626]">
                      {block.lines.map((l, i) => <div key={i}>{l}</div>)}
                    </div>
                  )}
                </div>
              );
            })}
            {logBlocks.length === 0 && <span className="text-zinc-600">En attente d'ordres d'exécution sur le pipeline…</span>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PipelineAdmin;