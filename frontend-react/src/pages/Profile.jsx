import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import apiClient from '../api/axios';
import useUIStore from '../store/useUIStore';
import useAuthStore from '../store/useAuthStore';
import { User, Mail, Shield, Moon, Sun, Save, Lock, Eye, CheckCircle2, Award, FileText, Search, Folder, Download } from 'lucide-react';

const Profile = () => {
  const [profile, setProfile] = useState({ full_name: '', email: '', username: '', roles: [] });
  const [saving, setSaving] = useState(false);
  const isDarkMode = useUIStore((state) => state.isDarkMode);
  const toggleDarkMode = useUIStore((state) => state.toggleDarkMode);
  const storeUser = useAuthStore((state) => state.user);

  useEffect(() => {
    apiClient.get('/api/v1/auth/me')
      .then((response) => setProfile(response.data))
      .catch(console.error);
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await apiClient.patch('/api/v1/auth/me', {
        full_name: profile.full_name,
        email: profile.email,
      });
      setProfile(response.data);
      toast.success('Profil et préférences mis à jour avec succès.');
    } catch (error) {
      toast.error('Erreur lors de la mise à jour du profil.');
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const primaryRole = profile.roles?.[0] || storeUser?.role || 'reader';
  const isReader = primaryRole === 'reader';

  const roleLabel = {
    admin: 'Administrateur Système',
    analyst: 'Analyste Métier',
    reader: 'Agent Lecteur Souverain',
  }[primaryRole] || 'Agent MEE';

  const roleColorClass = {
    admin: 'bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb] border-[#cacafb] dark:border-[#000091]',
    analyst: 'bg-[#e3fdeb] text-[#008941] dark:bg-[#1b3827] dark:text-[#52e396] border-[#bbf7d0] dark:border-[#008941]',
    reader: 'bg-[#f0ebff] text-[#6e44ff] dark:bg-[#2a2440] dark:text-[#9b7bff] border-[#d8b4fe] dark:border-[#6e44ff]',
  }[primaryRole] || 'bg-gray-100 text-gray-700';

  const initials = (profile.full_name || profile.username || profile.email || 'ME')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6 w-full font-sans">
      {/* Header Page */}
      <div className="pb-4 border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-extrabold text-[#000091] dark:text-[#cacafb] tracking-tight">
            Mon Profil {isReader ? 'Lecteur' : 'Utilisateur'} & Habilitations
          </h1>
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isReader ? 'bg-[#f0ebff] text-[#6e44ff]' : 'bg-[#ececfe] text-[#000091]'}`}>
            {isReader ? 'Profil Lecteur' : 'Compte MEE'}
          </span>
        </div>
        <p className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-0.5">
          {isReader 
            ? 'Consultation de vos accès souverains, droits de lecture et préférences visuelles.' 
            : 'Gérez vos identifiants d\'agent, rôles d\'accès RBAC et préférences d\'affichage.'}
        </p>
      </div>

      {/* Profile Banner */}
      <div className="bg-gradient-to-r from-[#000091] to-[#1212ff] dark:from-[#161616] dark:to-[#222238] rounded-md p-6 text-white shadow-md flex flex-col sm:flex-row items-center justify-between gap-6 border border-[#000091] dark:border-[#33334e]">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-white/10 dark:bg-white/5 border-2 border-white/20 flex items-center justify-center text-xl font-black tracking-wider text-white shrink-0 shadow-inner">
            {initials}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight">{profile.full_name || profile.username || 'Agent Lecteur MEE'}</h2>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${roleColorClass}`}>
                {roleLabel}
              </span>
            </div>
            <p className="text-xs text-blue-100 dark:text-zinc-400 flex items-center gap-1.5 font-mono">
              <Mail size={13} /> {profile.email || 'lecteur@equipement.gov.ma'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-white/10 dark:bg-black/40 px-3.5 py-2 rounded text-xs font-mono border border-white/10 text-blue-100 dark:text-zinc-300 shrink-0">
          <Shield size={14} className="text-emerald-400" />
          <span>Accès : Habilité Consultation MEE</span>
        </div>
      </div>

      {/* Reader Specific Rights Banner */}
      {isReader && (
        <div className="bg-white dark:bg-[#1e1e1e] border border-[#d8b4fe] dark:border-[#6e44ff] border-l-4 border-l-[#6e44ff] rounded-md p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-[#6e44ff] dark:text-[#9b7bff] font-bold text-xs">
            <Eye size={16} />
            <span>Périmètre & Habilitations du Profil Lecteur</span>
          </div>
          <p className="text-xs text-[#444444] dark:text-[#cccccc] leading-relaxed">
            En tant qu'Agent Lecteur Souverain, vous disposez des droits complets d'exploration et de consultation du patrimoine documentaire MEE :
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
            <div className="flex items-center gap-2 p-2 bg-[#f0ebff]/50 dark:bg-[#2a2440]/40 rounded text-[#333333] dark:text-[#dddddd]">
              <CheckCircle2 size={13} className="text-[#008941] shrink-0" />
              <span>Consultation des 4 207 marchés publics</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-[#f0ebff]/50 dark:bg-[#2a2440]/40 rounded text-[#333333] dark:text-[#dddddd]">
              <Search size={13} className="text-[#000091] shrink-0" />
              <span>Recherche Plein Texte (FTS) & Filtres</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-[#f0ebff]/50 dark:bg-[#2a2440]/40 rounded text-[#333333] dark:text-[#dddddd]">
              <Download size={13} className="text-[#6e44ff] shrink-0" />
              <span>Exportation des jeux de données (CSV/Excel)</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-[#f0ebff]/50 dark:bg-[#2a2440]/40 rounded text-[#333333] dark:text-[#dddddd]">
              <Folder size={13} className="text-[#008941] shrink-0" />
              <span>Explorateur des archives ZIP & PDF</span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Form */}
        <form onSubmit={save} className="lg:col-span-2 bg-white dark:bg-[#1e1e1e] border border-[#cecece] dark:border-[#333333] border-t-4 border-t-[#000091] rounded-md p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-[#eeeeee] dark:border-[#2a2a2a]">
            <User size={16} className="text-[#000091] dark:text-[#cacafb]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#161616] dark:text-[#f6f6f6]">
              Informations Personnelles du Compte
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1">
                Identifiant Système
              </label>
              <div className="relative">
                <input 
                  disabled 
                  value={profile.username || ''} 
                  className="w-full p-2.5 pl-8 border border-[#dddddd] dark:border-[#333333] rounded bg-[#f6f6f6] dark:bg-[#141414] text-[#888888] font-mono text-xs cursor-not-allowed" 
                />
                <Lock size={13} className="absolute left-2.5 top-3 text-[#aaaaaa]" />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1">
                Habilitation
              </label>
              <div className="p-2.5 border border-[#dddddd] dark:border-[#333333] rounded bg-[#f6f6f6] dark:bg-[#141414] text-xs font-extrabold uppercase tracking-wider text-[#6e44ff] dark:text-[#9b7bff] flex items-center justify-between">
                <span>{roleLabel}</span>
                <Award size={14} className="text-[#6e44ff] dark:text-[#9b7bff]" />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1">
                Nom complet de l'agent
              </label>
              <input 
                value={profile.full_name || ''} 
                onChange={(event) => setProfile({ ...profile, full_name: event.target.value })} 
                placeholder="Ex : Agent Lecteur MEE"
                className="w-full p-2.5 border border-[#dddddd] dark:border-[#333333] rounded bg-white dark:bg-[#181818] text-[#161616] dark:text-[#f6f6f6] text-xs focus:outline-none focus:border-[#000091]" 
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1">
                Email professionnel
              </label>
              <input 
                required 
                type="email" 
                value={profile.email || ''} 
                onChange={(event) => setProfile({ ...profile, email: event.target.value })} 
                placeholder="lecteur@equipement.gov.ma"
                className="w-full p-2.5 border border-[#dddddd] dark:border-[#333333] rounded bg-white dark:bg-[#181818] text-[#161616] dark:text-[#f6f6f6] text-xs focus:outline-none focus:border-[#000091]" 
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#eeeeee] dark:border-[#2a2a2a] flex justify-end">
            <button 
              type="submit" 
              disabled={saving}
              className="bg-[#000091] hover:bg-[#1212ff] disabled:opacity-50 text-white text-xs font-bold px-4 py-2.5 rounded flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              <Save size={14} /> {saving ? 'Enregistrement…' : 'Enregistrer le profil'}
            </button>
          </div>
        </form>

        {/* Right 1 Col: Preferences Visuelles */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#1e1e1e] border border-[#dddddd] dark:border-[#333333] rounded-md p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-[#eeeeee] dark:border-[#2a2a2a]">
              {isDarkMode ? <Moon size={16} className="text-[#cacafb]" /> : <Sun size={16} className="text-amber-500" />}
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#161616] dark:text-[#f6f6f6]">
                Apparence & Thème
              </h2>
            </div>

            <p className="text-[11px] text-[#666666] dark:text-[#aaaaaa] leading-relaxed">
              Basculer entre le mode clair officiel DSFR et le mode sombre.
            </p>

            <button 
              type="button"
              onClick={toggleDarkMode} 
              className="w-full border border-[#dddddd] dark:border-[#333333] hover:bg-[#f6f6f6] dark:hover:bg-[#252525] p-2.5 rounded text-xs font-bold flex items-center justify-center gap-2 text-[#161616] dark:text-[#f6f6f6] transition-colors cursor-pointer shadow-xs"
            >
              {isDarkMode ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-[#000091]" />}
              <span>{isDarkMode ? 'Activer Mode Clair' : 'Activer Mode Sombre'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
