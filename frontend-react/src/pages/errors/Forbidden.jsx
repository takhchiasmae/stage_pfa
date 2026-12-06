import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

const Forbidden = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#f6f6f6] dark:bg-[#121212] text-[#161616] dark:text-[#f6f6f6] p-6">
      <div className="max-w-md w-full bg-white dark:bg-[#1e1e1e] p-8 rounded-md border border-[#cecece] dark:border-[#333333] border-t-4 border-t-[#e1000f] shadow-lg text-center space-y-4">
        <div className="w-14 h-14 bg-[#fee2e2] dark:bg-[#e1000f]/20 rounded-full flex items-center justify-center mx-auto text-[#e1000f]">
          <ShieldAlert size={28} />
        </div>
        <h1 className="text-4xl font-extrabold text-[#e1000f] font-mono">403</h1>
        <h2 className="text-base font-bold text-[#161616] dark:text-[#f6f6f6]">Accès Non Autorisé</h2>
        <p className="text-xs text-[#666666] dark:text-[#aaaaaa] leading-relaxed">
          Votre compte agent ne dispose pas des privilèges suffisants (habilitation RBAC requise) pour accéder à cet espace.
        </p>
        <div className="pt-2">
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#000091] hover:bg-[#1212ff] text-white rounded text-xs font-bold transition-colors shadow-xs"
          >
            <ArrowLeft size={14} /> Retour au portail
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Forbidden;
