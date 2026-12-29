import { portalFetch } from '../services/portalFetch';
import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../config/api';
import { TokenService } from '../services/tokenService';
import { Shield, Plus, Trash2, Mail, User } from 'lucide-react';

interface AdminUser {
    id: number;
    name: string;
    email: string;
    role: 'super_admin' | 'admin';
    created_at: string;
}

export const AdminManagement: React.FC = () => {
    const [admins, setAdmins] = useState<AdminUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'admin' });
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        fetchAdmins();
    }, []);

    const fetchAdmins = async () => {
        try {
            const res = await portalFetch(`${API_BASE_URL}?action=getAllAdmins`, {
                headers: TokenService.getAuthHeader()
            });
            const json = await res.json();
            if (json.success) {
                setAdmins(json.data);
            }
        } catch (error) {
            console.error("Failed to fetch admins", error);
            setMessage("Failed to load admin users");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm("Are you sure you want to delete this admin?")) return;
        
        try {
            const res = await portalFetch(`${API_BASE_URL}?action=deleteAdmin&id=${id}`, {
                method: 'POST',
                headers: TokenService.getAuthHeader()
            });
            const json = await res.json();
            if (json.success) {
                setMessage("Admin deleted successfully");
                fetchAdmins();
            } else {
                setMessage(json.error || "Failed to delete admin");
            }
        } catch (error) {
            setMessage("An error occurred");
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await portalFetch(`${API_BASE_URL}?action=createAdmin`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...TokenService.getAuthHeader()
                },
                body: JSON.stringify(formData)
            });
            const json = await res.json();
            if (json.success) {
                setMessage("Admin created successfully");
                setShowModal(false);
                setFormData({ name: '', email: '', password: '', role: 'admin' });
                fetchAdmins();
            } else {
                setMessage(json.error || "Failed to create admin");
            }
        } catch (error) {
            setMessage("An error occurred");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="text-white p-6">Loading...</div>;

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-6">
            <div className="flex justify-between items-center bg-slate-900 p-6 rounded-2xl border border-slate-800">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                        <Shield className="w-8 h-8 text-yellow-500" />
                        Admin Management
                    </h1>
                    <p className="text-slate-400 mt-1">Manage system administrators and access levels</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="bg-yellow-600 text-black px-4 py-2 rounded-xl font-medium hover:bg-yellow-500 transition-colors flex items-center gap-2"
                >
                    <Plus className="w-5 h-5" />
                    Add Admin
                </button>
            </div>

            <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
                {message && (
                    <div className="bg-yellow-900/20 text-yellow-500 p-4 border-b border-yellow-900/50 flex justify-between items-center">
                        {message}
                        <button onClick={() => setMessage('')} className="text-yellow-500 hover:text-yellow-400">
                            ✕
                        </button>
                    </div>
                )}
                <table className="w-full text-left text-white">
                    <thead className="bg-slate-800/50 text-slate-400 text-sm">
                        <tr>
                            <th className="p-4 font-medium">Name</th>
                            <th className="p-4 font-medium">Email</th>
                            <th className="p-4 font-medium">Role</th>
                            <th className="p-4 font-medium text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                        {admins.map((admin) => (
                            <tr key={admin.id} className="hover:bg-slate-800/20 transition-colors">
                                <td className="p-4 font-medium flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center">
                                        <User className="w-4 h-4 text-slate-400" />
                                    </div>
                                    {admin.name}
                                </td>
                                <td className="p-4 text-slate-300">{admin.email}</td>
                                <td className="p-4">
                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                        admin.role === 'super_admin' ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'
                                    }`}>
                                        {admin.role.replace('_', ' ').toUpperCase()}
                                    </span>
                                </td>
                                <td className="p-4 text-right">
                                    {admin.role !== 'super_admin' && (
                                        <button 
                                            onClick={() => handleDelete(admin.id)}
                                            className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {admins.length === 0 && (
                            <tr>
                                <td colSpan={4} className="p-8 text-center text-slate-400">
                                    No admins found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Create Admin Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
                    <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold text-white mb-6">Create New Admin</h2>
                        
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Full Name</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.name}
                                    onChange={e => setFormData({...formData, name: e.target.value})}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none"
                                    placeholder="Enter full name"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Email Address</label>
                                <input
                                    required
                                    type="email"
                                    value={formData.email}
                                    onChange={e => setFormData({...formData, email: e.target.value})}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none"
                                    placeholder="admin@example.com"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Password</label>
                                <input
                                    required
                                    type="password"
                                    value={formData.password}
                                    onChange={e => setFormData({...formData, password: e.target.value})}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none"
                                    placeholder="Secure password"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Role</label>
                                <select
                                    value={formData.role}
                                    onChange={e => setFormData({...formData, role: e.target.value})}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none"
                                >
                                    <option value="admin">Standard Admin</option>
                                    <option value="super_admin">Super Admin</option>
                                </select>
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-slate-400 hover:text-white font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="bg-yellow-600 text-black px-6 py-2 rounded-xl font-bold hover:bg-yellow-500 disabled:opacity-50"
                                >
                                    {submitting ? 'Creating...' : 'Create Admin'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
