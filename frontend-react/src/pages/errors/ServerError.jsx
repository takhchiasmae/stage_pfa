import React from 'react';
import { Link } from 'react-router-dom';
import { ServerCrash, ArrowLeft } from 'lucide-react';

const ServerError = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#f6f6f6] dark:bg-[#121212] text-[#161616] dark:text-[#f6f6f6] p-6">
      <div className="max-w-md w-full bg-white dark:bg-[#1e1e1e] p-8 rounded-md border border-[#cecece] dark:border-[#333333] border-t-4 border-t-[#b34000] shadow-lg text-center space-y-4">
        <div className="w-14 h-14 bg-[#fee9e5] dark:bg-[#b34000]/20 rounded-full flex items-center justify-center mx-auto text-[#b34000]">
          <ServerCrash size={28} />
        </div>
        <h1 className="text-4xl font-extrabold text-[#b34000] font-mono">500</h1>
        <h2 className="text-base font-bold text-[#161616] dark:text-[#f6f6f6]">Erreur Interne du Serveur</h2>
        <p className="text-xs text-[#666666] dark:text-[#aaaaaa] leading-relaxed">
          Le service a rencontré une interruption inattendue. L'événement a été consigné dans le journal d'audit pour investigation technique.
        </p>
        <div className="pt-2">
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#000091] hover:bg-[#1212ff] text-white rounded text-xs font-bold transition-colors shadow-xs"
          >
            <ArrowLeft size={14} /> Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ServerError;
