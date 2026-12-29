import React, { useState, useEffect, useMemo } from 'react';
import {
    Receipt, Plus, Trash2, TrendingDown, ShoppingBag,
    Home, Zap, Utensils, Wrench, Package, Users,
    ChevronDown, ChevronUp, Calendar, Search,
    PieChart, X, Pencil
} from 'lucide-react';
import {
    getAllExpensesApi,
    saveExpenseApi,
    deleteExpenseApi,
    updateExpenseApi,
    type Expense
} from '../services/expenseService';
import { v4 as uuidv4 } from 'uuid';

/* ─── Categories ────────────────────────────────────────────────────────── */
interface ExpenseCategory {
    id: string;
    label: string;
    icon: React.ElementType;
    color: string;
    textColor: string;
    lightBg: string;
}

const CATEGORIES: ExpenseCategory[] = [
    { id: 'Material',        label: 'Material (Cloth, Lace, Buttons)', icon: ShoppingBag, color: 'bg-purple-600',  textColor: 'text-purple-700',  lightBg: 'bg-purple-50'  },
    { id: 'Karigar Payment', label: 'Karigar Payments',                 icon: Users,       color: 'bg-blue-600',    textColor: 'text-blue-700',    lightBg: 'bg-blue-50'    },
    { id: 'Shop Rent',       label: 'Shop Rent',                        icon: Home,        color: 'bg-orange-600',  textColor: 'text-orange-700',  lightBg: 'bg-orange-50'  },
    { id: 'Electricity',     label: 'Electricity / Bills',              icon: Zap,         color: 'bg-yellow-500',  textColor: 'text-yellow-700',  lightBg: 'bg-yellow-50'  },
    { id: 'Food',            label: 'Food & Staff Meals',               icon: Utensils,    color: 'bg-green-600',   textColor: 'text-green-700',   lightBg: 'bg-green-50'   },
    { id: 'Repair',          label: 'Machine Repair / Maintenance',     icon: Wrench,      color: 'bg-red-600',     textColor: 'text-red-700',     lightBg: 'bg-red-50'     },
    { id: 'Supplies',        label: 'Office / Shop Supplies',           icon: Package,     color: 'bg-indigo-600',  textColor: 'text-indigo-700',  lightBg: 'bg-indigo-50'  },
    { id: 'Misc',            label: 'Miscellaneous',                    icon: Receipt,     color: 'bg-slate-600',   textColor: 'text-slate-700',   lightBg: 'bg-slate-100'  },
];

const getCat = (id: string) => CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

/* ─── Component ─────────────────────────────────────────────────────────── */
export const Expenses: React.FC = () => {
    const [expenses, setExpenses]     = useState<Expense[]>([]);
    const [loading, setLoading]       = useState(true);
    const [saving, setSaving]         = useState(false);

    // Modal state
    const [showForm, setShowForm]       = useState(false);
    const [editingId, setEditingId]     = useState<string | null>(null);
    const [selCategory, setSelCategory] = useState(CATEGORIES[0].id);
    const [amount, setAmount]           = useState('');
    const [description, setDescription] = useState('');
    const [expDate, setExpDate]         = useState(() => new Date().toISOString().split('T')[0]);

    // Filters
    const [searchQ, setSearchQ]         = useState('');
    const [filterCat, setFilterCat]     = useState('All');
    const [filterMonth, setFilterMonth] = useState('');

    // Expand/collapse categories in list view
    const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set(CATEGORIES.map(c => c.id)));

    /* ── Load ─────────────────────────────────────────────────────────── */
    const loadExpenses = async () => {
        setLoading(true);
        try {
            const data = await getAllExpensesApi();
            setExpenses(data.sort((a, b) => b.date - a.date));
        } catch (e) {
            console.error('Failed to load expenses', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadExpenses(); }, []);

    /* ── Open modal ───────────────────────────────────────────────────── */
    const openNew = () => {
        setEditingId(null);
        setSelCategory(CATEGORIES[0].id);
        setAmount('');
        setDescription('');
        setExpDate(new Date().toISOString().split('T')[0]);
        setShowForm(true);
    };

    const openEdit = (exp: Expense) => {
        setEditingId(exp.id);
        setSelCategory(exp.category);
        setAmount(String(exp.amount));
        setDescription(exp.description);
        setExpDate(new Date(exp.date).toISOString().split('T')[0]);
        setShowForm(true);
    };

    /* ── Save ─────────────────────────────────────────────────────────── */
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!amount || Number(amount) <= 0) return alert('Enter a valid amount.');
        setSaving(true);
        try {
            const dateTs = expDate ? new Date(expDate).getTime() : Date.now();
            if (editingId) {
                // UPDATE
                const existing = expenses.find(x => x.id === editingId)!;
                await updateExpenseApi({
                    ...existing,
                    category: selCategory,
                    description: description.trim() || getCat(selCategory).label,
                    amount: Number(amount),
                    date: dateTs,
                });
            } else {
                // CREATE
                await saveExpenseApi({
                    id: uuidv4(),
                    category: selCategory,
                    description: description.trim() || getCat(selCategory).label,
                    amount: Number(amount),
                    date: dateTs,
                });
            }
            setShowForm(false);
            await loadExpenses();
        } catch (err: any) {
            alert('Failed to save: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    /* ── Delete ───────────────────────────────────────────────────────── */
    const handleDelete = async (id: string) => {
        if (!window.confirm('Delete this expense?')) return;
        try {
            await deleteExpenseApi(id);
            await loadExpenses();
        } catch (err: any) {
            alert('Delete failed: ' + err.message);
        }
    };

    /* ── Filtering ────────────────────────────────────────────────────── */
    const filtered = useMemo(() => {
        let data = [...expenses];
        if (filterCat !== 'All') data = data.filter(e => e.category === filterCat);
        if (filterMonth) {
            const [y, m] = filterMonth.split('-').map(Number);
            data = data.filter(e => {
                const d = new Date(e.date);
                return d.getFullYear() === y && d.getMonth() + 1 === m;
            });
        }
        if (searchQ.trim()) {
            const q = searchQ.toLowerCase();
            data = data.filter(e =>
                e.description.toLowerCase().includes(q) ||
                e.category.toLowerCase().includes(q)
            );
        }
        return data;
    }, [expenses, filterCat, filterMonth, searchQ]);

    /* ── Totals ───────────────────────────────────────────────────────── */
    const grandTotal = useMemo(() => filtered.reduce((s, e) => s + e.amount, 0), [filtered]);

    const thisMonth = useMemo(() => {
        const now = new Date();
        return expenses
            .filter(e => {
                const d = new Date(e.date);
                return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
            })
            .reduce((s, e) => s + e.amount, 0);
    }, [expenses]);

    const byCategory = useMemo(() => {
        const map: Record<string, number> = {};
        filtered.forEach(e => { map[e.category] = (map[e.category] || 0) + e.amount; });
        return map;
    }, [filtered]);

    const toggleCat = (cat: string) =>
        setExpandedCats(prev => {
            const next = new Set(prev);
            next.has(cat) ? next.delete(cat) : next.add(cat);
            return next;
        });

    /* ── Render ───────────────────────────────────────────────────────── */
    return (
        <div className="space-y-6 pb-20 md:pb-0">

            {/* ── Header ── */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="bg-red-100 p-3 rounded-xl">
                        <TrendingDown className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 uppercase">Expense Ledger</h1>
                        <p className="text-slate-500 text-sm">Track all shop & business expenses.</p>
                    </div>
                </div>
                <button
                    onClick={openNew}
                    className="flex items-center gap-2 px-5 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors shadow-lg shadow-red-200"
                >
                    <Plus className="w-4 h-4" /> Add Expense
                </button>
            </div>

            {/* ── Stats ── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: 'Total (Filtered)',  value: `PKR ${grandTotal.toLocaleString()}`,    color: 'text-red-600'    },
                    { label: 'This Month',        value: `PKR ${thisMonth.toLocaleString()}`,      color: 'text-orange-600' },
                    { label: 'Entries',           value: String(filtered.length),                  color: 'text-slate-800'  },
                    { label: 'Categories Used',   value: String(Object.keys(byCategory).length),   color: 'text-indigo-600' },
                ].map(s => (
                    <div key={s.label} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{s.label}</p>
                        <p className={`text-2xl font-black mt-1 ${s.color}`}>{s.value}</p>
                    </div>
                ))}
            </div>

            {/* ── Bar chart breakdown ── */}
            {Object.keys(byCategory).length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                    <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4 flex items-center gap-2">
                        <PieChart className="w-3.5 h-3.5" /> Breakdown by Category
                    </h3>
                    <div className="space-y-3">
                        {CATEGORIES.filter(c => byCategory[c.id]).map(cat => {
                            const amt = byCategory[cat.id] || 0;
                            const pct = grandTotal > 0 ? (amt / grandTotal) * 100 : 0;
                            const Icon = cat.icon;
                            return (
                                <div key={cat.id} className="flex items-center gap-3">
                                    <div className={`p-1.5 rounded-lg ${cat.lightBg} flex-shrink-0`}>
                                        <Icon className={`w-3.5 h-3.5 ${cat.textColor}`} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-xs font-bold text-slate-700 truncate">{cat.id}</span>
                                            <span className={`text-xs font-black ${cat.textColor} ml-2 flex-shrink-0`}>
                                                PKR {amt.toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full ${cat.color} rounded-full transition-all duration-700`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-bold w-9 text-right flex-shrink-0">
                                        {pct.toFixed(0)}%
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ── Filters ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row gap-3 flex-wrap">
                <div className="relative flex-1 min-w-[180px]">
                    <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <input
                        value={searchQ}
                        onChange={e => setSearchQ(e.target.value)}
                        placeholder="Search description..."
                        className="pl-9 w-full p-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-red-400"
                    />
                </div>
                <select
                    value={filterCat}
                    onChange={e => setFilterCat(e.target.value)}
                    className="p-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-red-400 font-medium"
                >
                    <option value="All">All Categories</option>
                    {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.id}</option>)}
                </select>
                <input
                    type="month"
                    value={filterMonth}
                    onChange={e => setFilterMonth(e.target.value)}
                    className="p-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-red-400"
                />
                {(filterCat !== 'All' || filterMonth || searchQ) && (
                    <button
                        onClick={() => { setFilterCat('All'); setFilterMonth(''); setSearchQ(''); }}
                        className="flex items-center gap-1 px-3 py-2 bg-slate-100 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200"
                    >
                        <X className="w-3 h-3" /> Clear
                    </button>
                )}
            </div>

            {/* ── Expense list grouped by category ── */}
            {loading ? (
                <div className="text-center py-16 text-slate-400 font-bold uppercase text-xs tracking-widest animate-pulse">
                    Loading expenses...
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
                    <TrendingDown className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                    <p className="text-slate-400 font-bold">No expenses found.</p>
                    <p className="text-slate-300 text-sm mt-1">Click "Add Expense" to record your first one.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {CATEGORIES.filter(cat => filtered.some(e => e.category === cat.id)).map(cat => {
                        const catExpenses = filtered.filter(e => e.category === cat.id);
                        const catTotal    = catExpenses.reduce((s, e) => s + e.amount, 0);
                        const Icon        = cat.icon;
                        const isExpanded  = expandedCats.has(cat.id);

                        return (
                            <div key={cat.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                                {/* Category header (toggle) */}
                                <button
                                    type="button"
                                    onClick={() => toggleCat(cat.id)}
                                    className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-xl ${cat.lightBg}`}>
                                            <Icon className={`w-5 h-5 ${cat.textColor}`} />
                                        </div>
                                        <div className="text-left">
                                            <p className="font-black text-slate-800">{cat.id}</p>
                                            <p className="text-[10px] text-slate-400 font-bold">{catExpenses.length} entr{catExpenses.length === 1 ? 'y' : 'ies'}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className={`text-lg font-black ${cat.textColor}`}>
                                            PKR {catTotal.toLocaleString()}
                                        </span>
                                        {isExpanded
                                            ? <ChevronUp className="w-4 h-4 text-slate-400" />
                                            : <ChevronDown className="w-4 h-4 text-slate-400" />
                                        }
                                    </div>
                                </button>

                                {/* Rows */}
                                {isExpanded && (
                                    <div className="border-t border-slate-100">
                                        <table className="w-full text-sm">
                                            <thead className="bg-slate-50 text-[10px] text-slate-500 uppercase font-black tracking-wide">
                                                <tr>
                                                    <th className="p-3 text-left">Date</th>
                                                    <th className="p-3 text-left">Description</th>
                                                    <th className="p-3 text-right">Amount</th>
                                                    <th className="p-3 w-16"></th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-50">
                                                {catExpenses.map(exp => (
                                                    <tr key={exp.id} className="hover:bg-slate-50 transition-colors group">
                                                        <td className="p-3 text-slate-500 text-xs font-medium whitespace-nowrap">
                                                            <Calendar className="inline w-3 h-3 mr-1 text-slate-300" />
                                                            {new Date(exp.date).toLocaleDateString('en-PK', {
                                                                day: '2-digit', month: 'short', year: 'numeric'
                                                            })}
                                                        </td>
                                                        <td className="p-3 text-slate-700 font-medium">{exp.description}</td>
                                                        <td className={`p-3 text-right font-black ${cat.textColor}`}>
                                                            PKR {exp.amount.toLocaleString()}
                                                        </td>
                                                        <td className="p-3 text-right">
                                                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <button
                                                                    onClick={() => openEdit(exp)}
                                                                    className="p-1.5 text-blue-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                                >
                                                                    <Pencil className="w-3.5 h-3.5" />
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDelete(exp.id)}
                                                                    className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot>
                                                <tr className={cat.lightBg}>
                                                    <td colSpan={2} className="p-3 text-xs font-black uppercase text-slate-500 tracking-wider">
                                                        {cat.id} subtotal
                                                    </td>
                                                    <td className={`p-3 text-right font-black text-sm ${cat.textColor}`}>
                                                        PKR {catTotal.toLocaleString()}
                                                    </td>
                                                    <td />
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {/* Grand total */}
                    <div className="bg-slate-900 text-white p-5 rounded-2xl flex justify-between items-center">
                        <span className="font-black uppercase text-xs tracking-widest text-slate-400">Grand Total (Filtered)</span>
                        <span className="text-2xl font-black text-red-400">PKR {grandTotal.toLocaleString()}</span>
                    </div>
                </div>
            )}

            {/* ── Add / Edit Modal ── */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between p-6 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <div className="bg-red-100 p-2 rounded-xl">
                                    <TrendingDown className="w-5 h-5 text-red-600" />
                                </div>
                                <h3 className="font-black text-slate-900 text-lg">
                                    {editingId ? 'Edit Expense' : 'New Expense'}
                                </h3>
                            </div>
                            <button onClick={() => setShowForm(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                                <X className="w-5 h-5 text-slate-500" />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="p-6 space-y-5">
                            {/* Category grid */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Category</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {CATEGORIES.map(cat => {
                                        const Icon   = cat.icon;
                                        const active = selCategory === cat.id;
                                        return (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => setSelCategory(cat.id)}
                                                className={`flex items-center gap-2 p-3 rounded-xl border-2 text-left transition-all
                                                    ${active
                                                        ? `${cat.color} text-white border-transparent shadow-md`
                                                        : `border-slate-200 hover:border-slate-300 ${cat.textColor}`
                                                    }`}
                                            >
                                                <Icon className="w-4 h-4 flex-shrink-0" />
                                                <span className="text-xs font-bold leading-tight">{cat.id}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Date + Amount */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Date</label>
                                    <input
                                        type="date"
                                        value={expDate}
                                        max={new Date().toISOString().split('T')[0]}
                                        onChange={e => setExpDate(e.target.value)}
                                        required
                                        className="w-full p-3 border-2 border-slate-200 rounded-xl text-sm font-medium outline-none focus:border-red-400 transition-colors"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Amount (PKR)</label>
                                    <input
                                        type="number"
                                        min={1}
                                        placeholder="e.g. 1500"
                                        value={amount}
                                        onChange={e => setAmount(e.target.value)}
                                        required
                                        className="w-full p-3 border-2 border-slate-200 rounded-xl text-sm font-bold outline-none focus:border-red-400 transition-colors"
                                    />
                                </div>
                            </div>

                            {/* Description */}
                            <div className="space-y-1">
                                <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">
                                    Description <span className="text-slate-300 normal-case font-normal">(optional)</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder={`e.g. ${getCat(selCategory).label}`}
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    className="w-full p-3 border-2 border-slate-200 rounded-xl text-sm font-medium outline-none focus:border-red-400 transition-colors"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={saving || !amount}
                                className="w-full py-4 bg-red-600 hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-400
                                    text-white font-black uppercase text-sm tracking-widest rounded-2xl transition-all
                                    flex items-center justify-center gap-2 shadow-lg shadow-red-100"
                            >
                                {saving ? 'Saving...' : <><Plus className="w-4 h-4" /> {editingId ? 'Update Expense' : 'Record Expense'}</>}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
