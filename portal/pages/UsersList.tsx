import { portalFetch } from '../services/portalFetch';
import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { API_BASE_URL } from '../config/api';
import { TokenService } from '../services/tokenService';
import {
    Users, Search, Loader2, UserCircle,
    LayoutDashboard, ShoppingBag, UserSquare2, PlusCircle, Mail, Phone, MapPin
} from 'lucide-react';

interface AppUser {
    id: string;
    name: string;
    email: string;
    phone: string;
    city: string | null;
    profileImage: string | null;
    createdAt: number;
}

export const UsersList: React.FC = () => {
    const location = useLocation();
    const [users, setUsers] = useState<AppUser[]>([]);
    const [filtered, setFiltered] = useState<AppUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await portalFetch(`${API_BASE_URL}?action=getUsers`, {
                    headers: TokenService.getAuthHeader(),
                });
                const json = await res.json();
                if (json.success) {
                    setUsers(json.data.users);
                    setFiltered(json.data.users);
                } else {
                    setError(json.error || 'Failed to load users');
                }
            } catch (e) {
                setError('Network error — could not load users');
            } finally {
                setLoading(false);
            }
        };
        fetchUsers();
    }, []);

    useEffect(() => {
        const q = search.toLowerCase();
        setFiltered(
            users.filter(u =>
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                (u.phone && u.phone.includes(q)) ||
                (u.city && u.city.toLowerCase().includes(q))
            )
        );
    }, [search, users]);

    const getInitials = (name: string) =>
        name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="animate-spin text-yellow-600 w-8 h-8" />
            </div>
        );
    }

    return (
        <div className="bg-slate-50 min-h-screen pb-24 md:pb-10">
            <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                            <Users className="text-yellow-500" size={26} />
                            Registered Users
                        </h1>
                        <p className="text-slate-400 text-sm mt-1">{users.length} total members in Pakistan Fashion Community</p>
                    </div>
                    <div className="relative w-full md:max-w-xs">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="text"
                            placeholder="Search by name, email, phone..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl shadow-sm text-sm outline-none focus:ring-2 ring-yellow-400"
                        />
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">{error}</div>
                )}

                {/* Stat card */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
                        <div className="bg-yellow-50 p-2 w-fit rounded-lg text-yellow-600 mb-2"><Users size={20} /></div>
                        <div className="text-2xl font-black">{users.length}</div>
                        <div className="text-xs text-slate-500 font-bold uppercase">Total Users</div>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
                        <div className="bg-green-50 p-2 w-fit rounded-lg text-green-600 mb-2"><UserCircle size={20} /></div>
                        <div className="text-2xl font-black">
                            {users.filter(u => {
                                const d = new Date(u.createdAt);
                                const now = new Date();
                                return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                            }).length}
                        </div>
                        <div className="text-xs text-slate-500 font-bold uppercase">This Month</div>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm col-span-2 md:col-span-1">
                        <div className="bg-blue-50 p-2 w-fit rounded-lg text-blue-600 mb-2"><MapPin size={20} /></div>
                        <div className="text-2xl font-black">
                            {new Set(users.filter(u => u.city).map(u => u.city)).size}
                        </div>
                        <div className="text-xs text-slate-500 font-bold uppercase">Cities</div>
                    </div>
                </div>

                {/* User Cards Grid */}
                {filtered.length === 0 ? (
                    <div className="text-center py-16 text-slate-400">
                        <Users size={48} className="mx-auto mb-3 opacity-30" />
                        <p className="text-lg font-semibold">No users found</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filtered.map(user => (
                            <div key={user.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col items-center text-center gap-3 hover:shadow-md transition">
                                {/* Avatar */}
                                {user.profileImage ? (
                                    <img
                                        src={user.profileImage}
                                        alt={user.name}
                                        className="w-16 h-16 rounded-full object-cover border-2 border-yellow-400"
                                    />
                                ) : (
                                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center text-black font-black text-xl">
                                        {getInitials(user.name)}
                                    </div>
                                )}

                                {/* Name & City */}
                                <div>
                                    <p className="font-bold text-slate-800 text-base leading-tight">{user.name}</p>
                                    {user.city && (
                                        <p className="text-xs text-slate-400 flex items-center justify-center gap-1 mt-0.5">
                                            <MapPin size={11} /> {user.city}
                                        </p>
                                    )}
                                </div>

                                {/* Contact info */}
                                <div className="w-full space-y-1.5 text-left">
                                    <div className="flex items-center gap-2 text-xs text-slate-500">
                                        <Mail size={12} className="text-yellow-500 shrink-0" />
                                        <span className="truncate">{user.email}</span>
                                    </div>
                                    {user.phone && (
                                        <div className="flex items-center gap-2 text-xs text-slate-500">
                                            <Phone size={12} className="text-yellow-500 shrink-0" />
                                            <span>{user.phone}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Joined date */}
                                <p className="text-[10px] text-slate-300 font-semibold uppercase mt-auto">
                                    Joined {user.createdAt
                                        ? new Date(
                                            typeof user.createdAt === 'number' && user.createdAt > 1e10
                                                ? user.createdAt
                                                : new Date(user.createdAt).getTime()
                                          ).toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' })
                                        : '—'
                                    }
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Mobile Bottom Nav */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex justify-between items-center md:hidden z-50">
                <Link to="/dashboard" className={`flex flex-col items-center gap-1 ${location.pathname === '/dashboard' ? 'text-yellow-600' : 'text-slate-400'}`}>
                    <LayoutDashboard size={20} />
                    <span className="text-[10px] font-bold">Home</span>
                </Link>
                <Link to="/customers" className={`flex flex-col items-center gap-1 ${location.pathname.includes('customers') ? 'text-yellow-600' : 'text-slate-400'}`}>
                    <Users size={20} />
                    <span className="text-[10px] font-bold">Clients</span>
                </Link>
                <Link to="/orders/new" className="bg-black p-3 rounded-2xl -mt-10 shadow-xl border-4 border-slate-50">
                    <PlusCircle size={24} className="text-yellow-500" />
                </Link>
                <Link to="/orders" className={`flex flex-col items-center gap-1 ${location.pathname.includes('orders') ? 'text-yellow-600' : 'text-slate-400'}`}>
                    <ShoppingBag size={20} />
                    <span className="text-[10px] font-bold">Orders</span>
                </Link>
                <Link to="/users-list" className={`flex flex-col items-center gap-1 ${location.pathname.includes('users-list') ? 'text-yellow-600' : 'text-slate-400'}`}>
                    <UserSquare2 size={20} />
                    <span className="text-[10px] font-bold">Users</span>
                </Link>
            </div>
        </div>
    );
};
