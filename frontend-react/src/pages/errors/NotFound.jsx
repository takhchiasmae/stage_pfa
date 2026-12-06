import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#f6f6f6] dark:bg-[#121212] text-[#161616] dark:text-[#f6f6f6] p-6">
      <div className="max-w-md w-full bg-white dark:bg-[#1e1e1e] p-8 rounded-md border border-[#cecece] dark:border-[#333333] border-t-4 border-t-[#000091] shadow-lg text-center space-y-4">
        <div className="w-14 h-14 bg-[#f5f5fe] dark:bg-[#000091]/20 rounded-full flex items-center justify-center mx-auto text-[#000091] dark:text-[#cacafb]">
          <FileQuestion size={28} />
        </div>
        <h1 className="text-4xl font-extrabold text-[#000091] dark:text-[#cacafb] font-mono">404</h1>
        <h2 className="text-base font-bold text-[#161616] dark:text-[#f6f6f6]">Dossier ou Page Introuvable</h2>
        <p className="text-xs text-[#666666] dark:text-[#aaaaaa] leading-relaxed">
          La ressource demandée n'existe pas ou a été déplacée dans le cadre de la réorganisation du référentiel MEE.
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

export default NotFound;
