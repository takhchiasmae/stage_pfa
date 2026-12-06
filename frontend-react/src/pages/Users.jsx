import React, { useEffect, useState } from 'react';
import { CheckCircle, Search, Trash2, UserPlus, XCircle, Shield, Users as UsersIcon } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../api/axios';

const emptyForm = { username: '', email: '', password: '', role: 'reader' };

const Users = () => {
  const [users, setUsers] = useState([]);
  const [term, setTerm] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const res = await apiClient.get('/api/v1/users');
      setUsers(res.data);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erreur de chargement des utilisateurs.");
      console.error(error);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      await apiClient.post('/api/v1/users', {
        username: form.username,
        email: form.email,
        password: form.password,
        roles: [form.role],
      });
      toast.success('Utilisateur créé avec succès.');
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erreur lors de la création de l'utilisateur.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const toggle = async (user) => {
    try {
      await apiClient.patch(`/api/v1/users/${user.id}`, { is_active: !user.is_active });
      toast.success('Statut utilisateur mis à jour.');
      load();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erreur de mise à jour du statut.");
      console.error(error);
    }
  };

  const remove = async (user) => {
    if (!window.confirm(`Voulez-vous vraiment supprimer l'utilisateur ${user.username} ?`)) return;
    try {
      await apiClient.delete(`/api/v1/users/${user.id}`);
      toast.success('Utilisateur supprimé.');
      load();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erreur de suppression.");
      console.error(error);
    }
  };

  const filtered = users.filter((user) =>
    `${user.username} ${user.email}`.toLowerCase().includes(term.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#dddddd] dark:border-[#2a2a2a]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-[#000091] dark:text-[#cacafb] tracking-tight">
              Gestion des Utilisateurs & Contrôle RBAC
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ececfe] text-[#000091] uppercase">
              Administration
            </span>
          </div>
          <p className="text-xs text-[#666666] dark:text-[#aaaaaa] mt-0.5">
            Attribution des droits d'accès, rôles et suivi de l'activité des agents ministériels.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-[#000091] hover:bg-[#1212ff] text-white px-4 py-2 rounded text-xs font-bold flex items-center gap-2 transition-colors shadow-xs cursor-pointer"
        >
          <UserPlus size={14} /> Nouvel agent
        </button>
      </div>

      {showForm && (
        <form onSubmit={create} className="bg-white dark:bg-[#1e1e1e] border border-[#cecece] dark:border-[#333333] border-t-4 border-t-[#000091] p-6 rounded-md space-y-4 shadow-xs animate-in fade-in">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#000091] dark:text-[#cacafb] flex items-center gap-2 pb-2 border-b border-[#eeeeee] dark:border-[#2a2a2a]">
            <Shield size={15} /> Créer une habilitation agent
          </h3>
          <div className="grid md:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1">Identifiant *</label>
              <input
                required
                placeholder="Ex: mohamed_alami"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full border border-[#dddddd] dark:border-[#333333] bg-[#f6f6f6] dark:bg-[#141414] text-[#161616] dark:text-[#f6f6f6] rounded p-2.5 text-xs focus:outline-none focus:border-[#000091]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1">Email Ministériel *</label>
              <input
                required
                type="email"
                placeholder="Ex: m.alami@equipement.gov.ma"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border border-[#dddddd] dark:border-[#333333] bg-[#f6f6f6] dark:bg-[#141414] text-[#161616] dark:text-[#f6f6f6] rounded p-2.5 text-xs focus:outline-none focus:border-[#000091]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1">Mot de passe provisoire *</label>
              <input
                required
                minLength={8}
                type="password"
                placeholder="Ex: Pass1234!"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full border border-[#dddddd] dark:border-[#333333] bg-[#f6f6f6] dark:bg-[#141414] text-[#161616] dark:text-[#f6f6f6] rounded p-2.5 text-xs focus:outline-none focus:border-[#000091]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#666666] dark:text-[#aaaaaa] mb-1">Habilitation / Rôle</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full border border-[#dddddd] dark:border-[#333333] bg-[#f6f6f6] dark:bg-[#141414] text-[#161616] dark:text-[#f6f6f6] rounded p-2.5 text-xs focus:outline-none focus:border-[#000091]"
              >
                <option value="reader">Lecteur (Consultation seule)</option>
                <option value="analyst">Analyste (Upload + Validation IA)</option>
                <option value="admin">Administrateur (Complet)</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 border border-[#dddddd] dark:border-[#333333] text-[#666666] dark:text-[#cccccc] rounded text-xs font-semibold cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-[#000091] hover:bg-[#1212ff] text-white px-4 py-1.5 rounded text-xs font-bold shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? "Création…" : "Enregistrer l'agent"}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-[#1e1e1e] border border-[#cecece] dark:border-[#333333] rounded-md overflow-hidden shadow-xs">
        <div className="p-4 bg-[#f6f6f6] dark:bg-[#141414] border-b border-[#dddddd] dark:border-[#333333] flex items-center justify-between">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-2.5 text-[#888888]" size={15} />
            <input
              placeholder="Filtrer par identifiant ou email…"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="w-full border border-[#dddddd] dark:border-[#333333] rounded p-2 pl-9 text-xs bg-white dark:bg-[#1c1c1c] text-[#161616] dark:text-[#f6f6f6] focus:outline-none focus:border-[#000091]"
            />
          </div>
          <span className="text-xs text-[#888888] font-mono">{filtered.length} compte(s) actif(s)</span>
        </div>

        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-[#666666] dark:text-[#aaaaaa] border-b border-[#dddddd] dark:border-[#333333] bg-[#fcfcfc] dark:bg-[#181818]">
              <th className="p-4 font-bold uppercase tracking-wider">Agent / Utilisateur</th>
              <th className="p-4 font-bold uppercase tracking-wider">Rôles Attribués</th>
              <th className="p-4 font-bold uppercase tracking-wider">Statut</th>
              <th className="p-4 font-bold uppercase tracking-wider">Dernière Session</th>
              <th className="text-right p-4 font-bold uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eeeeee] dark:divide-[#2a2a2a]">
            {filtered.map((user) => (
              <tr key={user.id} className="hover:bg-[#f6f6f6] dark:hover:bg-[#252525] transition-colors">
                <td className="p-4">
                  <span className="font-bold text-[#161616] dark:text-[#f6f6f6]">{user.username}</span>
                  <div className="text-[11px] text-[#888888] font-mono">{user.email}</div>
                </td>
                <td className="p-4">
                  <span className="px-2 py-0.5 rounded bg-[#ececfe] text-[#000091] dark:bg-[#000091]/30 dark:text-[#cacafb] font-mono text-[11px] font-bold">
                    {user.roles.join(', ')}
                  </span>
                </td>
                <td className="p-4">
                  {user.is_active ? (
                    <span className="text-[#008941] flex items-center gap-1 font-bold text-[11px]">
                      <CheckCircle size={13} /> Actif
                    </span>
                  ) : (
                    <span className="text-[#e1000f] flex items-center gap-1 font-bold text-[11px]">
                      <XCircle size={13} /> Inactif
                    </span>
                  )}
                </td>
                <td className="p-4 text-[#666666] dark:text-[#aaaaaa] font-mono text-[11px]">
                  {user.last_login_at ? new Date(user.last_login_at).toLocaleString('fr-FR') : 'Jamais'}
                </td>
                <td className="p-4 text-right">
                  <button
                    onClick={() => toggle(user)}
                    className="mr-3 text-[#000091] dark:text-[#cacafb] hover:underline font-bold text-xs cursor-pointer"
                  >
                    {user.is_active ? 'Désactiver' : 'Activer'}
                  </button>
                  <button
                    onClick={() => remove(user)}
                    className="text-[#e1000f] hover:text-[#b0000b] p-1 cursor-pointer"
                    aria-label={`Supprimer ${user.username}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="p-8 text-center text-xs text-[#888888]">Aucun utilisateur trouvé.</p>
        )}
      </div>
    </div>
  );
};

export default Users;
