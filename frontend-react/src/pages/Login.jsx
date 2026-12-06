import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import { toast } from 'sonner';
import apiClient from '../api/axios';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import logoMee from '../assets/logo-mee.png';

const loginSchema = z.object({
  email: z.string().min(1, 'L\'email ministériel est requis').email('Format d\'email invalide'),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
});

const Login = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const formBody = new URLSearchParams();
      formBody.append('username', data.email);
      formBody.append('password', data.password);
  
      const response = await apiClient.post('/api/v1/auth/login', formBody, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
  
      if (!response.data) {
        const err = await response.json();
        throw new Error(err.detail || 'Échec de connexion');
      }
  
      const { access_token, role } = response.data;
      const user = { email: data.email, name: data.email.split('@')[0], role };
  
      login(user, access_token);
      toast.success(`Session authentifiée avec succès. Bienvenue, ${user.name}`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || err.message || 'Erreur lors de la connexion');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#f6f6f6] dark:bg-[#121212] px-4 py-8 selection:bg-[#000091] selection:text-white">
      
      {/* Top Banner Souverain */}
      <div className="w-full max-w-md mb-6 text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb] text-[11px] font-bold uppercase tracking-wider mb-3">
          <ShieldCheck size={13} /> Authentification Sécurisée CNDP
        </div>
      </div>

      <div className="w-full max-w-md p-8 bg-white dark:bg-[#1e1e1e] border border-[#cecece] dark:border-[#333333] border-t-4 border-t-[#000091] rounded-md shadow-xl space-y-6">
        
        {/* En-tête avec Logo Officiel */}
        <div className="text-center space-y-3 pb-4 border-b border-[#eeeeee] dark:border-[#2a2a2a]">
          <div className="bg-white p-2.5 rounded border border-[#dddddd] dark:border-[#333333] shadow-xs inline-block mx-auto max-w-full">
            <img 
              src={logoMee} 
              alt="Royaume du Maroc - Ministère de l'Équipement et de l'Eau" 
              className="h-12 sm:h-14 w-auto object-contain mx-auto"
            />
          </div>
          <div>
            <h2 className="text-xs font-extrabold text-[#161616] dark:text-[#f6f6f6] uppercase tracking-wide">
              Espace d'Instruction des Marchés
            </h2>
            <p className="text-[11px] text-[#666666] dark:text-[#aaaaaa] mt-0.5">
              Plateforme Souveraine • Conformité Décret n° 2-22-431
            </p>
          </div>
        </div>
        
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="block text-xs font-bold text-[#161616] dark:text-[#f6f6f6] mb-1">
              Email Ministériel ou Identifiant
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-[#888888]">
                <Mail size={16} />
              </div>
              <input
                type="email"
                {...register('email')}
                className={`block w-full py-2 pl-9 pr-3 border ${
                  errors.email ? 'border-[#e1000f]' : 'border-[#dddddd] dark:border-[#333333]'
                } rounded text-xs bg-[#f6f6f6] dark:bg-[#141414] text-[#161616] dark:text-[#f6f6f6] focus:outline-none focus:border-[#000091]`}
                placeholder="agent@equipement.gov.ma"
              />
            </div>
            {errors.email && <p className="mt-1 text-[11px] font-semibold text-[#e1000f]">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#161616] dark:text-[#f6f6f6] mb-1">
              Mot de passe Sécurisé
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-[#888888]">
                <Lock size={16} />
              </div>
              <input
                type="password"
                {...register('password')}
                className={`block w-full py-2 pl-9 pr-3 border ${
                  errors.password ? 'border-[#e1000f]' : 'border-[#dddddd] dark:border-[#333333]'
                } rounded text-xs bg-[#f6f6f6] dark:bg-[#141414] text-[#161616] dark:text-[#f6f6f6] focus:outline-none focus:border-[#000091]`}
                placeholder="••••••••••••"
              />
            </div>
            {errors.password && <p className="mt-1 text-[11px] font-semibold text-[#e1000f]">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded text-xs font-bold text-white bg-[#000091] hover:bg-[#1212ff] focus:outline-none shadow-sm disabled:opacity-50 transition-all cursor-pointer"
          >
            {isLoading ? 'Authentification en cours…' : 'Accéder à la plateforme'} <ArrowRight size={14} />
          </button>
        </form>

        <div className="text-center pt-2">
          <button 
            type="button" 
            onClick={() => navigate('/')} 
            className="text-[11px] text-[#000091] dark:text-[#cacafb] hover:underline font-semibold"
          >
            ← Retourner à la présentation publique
          </button>
        </div>

      </div>

      <div className="mt-6 text-center text-[10px] text-[#888888] font-mono">
        Conformité Décret n° 2-22-431 • Accès réservé aux agents habilités
      </div>
    </div>
  );
};

export default Login;
