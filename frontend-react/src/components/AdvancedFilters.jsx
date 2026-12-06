import React from 'react';
import { Filter, X, RotateCcw } from 'lucide-react';

const fields = [
  { name: 'region', label: 'Région / Territoire', placeholder: 'Ex : Casablanca-Settat, Souss-Massa' },
  { name: 'ville', label: 'Ville d\'Exécution', placeholder: 'Ex : Rabat, Tanger, Guelmim' },
  { name: 'organisme', label: 'Organisme Acheteur', placeholder: "Ex : Direction des Routes, ANP" },
  { name: 'dateMin', label: 'Date de Parution (À partir du)', type: 'date' },
  { name: 'dateMax', label: "Date de Parution (Jusqu'au)", type: 'date' },
  { name: 'montantMin', label: 'Montant Minimal (MAD)', type: 'number', placeholder: 'Ex : 500000' },
  { name: 'montantMax', label: 'Montant Maximal (MAD)', type: 'number', placeholder: 'Ex : 10000000' },
];

const AdvancedFilters = ({ filters, setFilters, onReset, isOpen, setIsOpen }) => {
  const handleChange = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  };

  if (!isOpen) return null;

  return (
    <div className="bg-white dark:bg-[#1e1e1e] border border-[#dddddd] dark:border-[#333333] border-t-4 border-t-[#000091] rounded-md p-5 shadow-sm mb-6 animate-in fade-in duration-150">
      <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#eeeeee] dark:border-[#2a2a2a]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#000091] dark:text-[#cacafb] flex items-center gap-2">
          <Filter size={14} /> Filtres Multicritères & Géographiques
        </h3>
        <div className="flex items-center gap-2">
          <button 
            type="button" 
            onClick={onReset} 
            className="text-xs px-2.5 py-1 border border-[#dddddd] dark:border-[#333333] text-[#666666] dark:text-[#cccccc] rounded hover:bg-[#f6f6f6] dark:hover:bg-[#252525] flex items-center gap-1 font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={12} /> Réinitialiser
          </button>
          <button 
            type="button" 
            onClick={() => setIsOpen(false)} 
            aria-label="Fermer les filtres" 
            className="text-[#888888] hover:text-[#161616] dark:hover:text-white p-1 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {fields.map(({ name, label, type = 'text', placeholder }) => (
          <div key={name}>
            <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1" htmlFor={`filter-${name}`}>
              {label}
            </label>
            <input
              id={`filter-${name}`}
              type={type}
              name={name}
              min={type === 'number' ? '0' : undefined}
              placeholder={placeholder}
              value={filters[name] || ''}
              onChange={handleChange}
              className="w-full px-3 py-1.5 bg-[#f6f6f6] dark:bg-[#141414] border border-[#dddddd] dark:border-[#333333] text-[#161616] dark:text-[#f6f6f6] placeholder:text-[#888888] rounded text-xs focus:outline-none focus:border-[#000091]"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdvancedFilters;
