import React, { useState, useEffect, useMemo } from 'react';
import {
    TrendingUp, TrendingDown, Wallet, DollarSign, ArrowUpRight, ArrowDownRight,
    Receipt, Users, Home, Zap, Utensils, Wrench, Package, ShoppingBag,
    Plus, Trash2, Pencil, ChevronDown, ChevronUp, Calendar, Search,
    PieChart, X, UserCog, Scissors, Clock
} from 'lucide-react';
import { getAllOrdersApi } from '../services/orderService';
import { getAllExpensesApi, saveExpenseApi, updateExpenseApi, deleteExpenseApi, type Expense } from '../services/expenseService';
import { getStaffTransactionsApi, saveStaffTransactionApi } from '../services/staffTransactionService';
import { getAllStaffApi, saveStaffApi, deleteStaffApi } from '../services/staffService';
import { v4 as uuidv4 } from 'uuid';
import type { Staff, StaffTransaction, StaffRole, TransactionType } from '../types';

/* ─── Expense categories ─────────────────────────────────────────────────── */
interface ExpenseCat { id: string; label: string; icon: React.ElementType; color: string; textColor: string; lightBg: string; }
const CATEGORIES: ExpenseCat[] = [
    { id: 'Material',        label: 'Material (Cloth, Lace, Buttons)', icon: ShoppingBag, color: 'bg-purple-600', textColor: 'text-purple-700', lightBg: 'bg-purple-50'  },
    { id: 'Karigar Payment', label: 'Karigar Payments',                 icon: Users,       color: 'bg-blue-600',   textColor: 'text-blue-700',   lightBg: 'bg-blue-50'    },
    { id: 'Shop Rent',       label: 'Shop Rent',                        icon: Home,        color: 'bg-orange-600', textColor: 'text-orange-700', lightBg: 'bg-orange-50'  },
    { id: 'Electricity',     label: 'Electricity / Bills',              icon: Zap,         color: 'bg-yellow-500', textColor: 'text-yellow-700', lightBg: 'bg-yellow-50'  },
    { id: 'Food',            label: 'Food & Staff Meals',               icon: Utensils,    color: 'bg-green-600',  textColor: 'text-green-700',  lightBg: 'bg-green-50'   },
    { id: 'Repair',          label: 'Machine Repair / Maintenance',     icon: Wrench,      color: 'bg-red-600',    textColor: 'text-red-700',    lightBg: 'bg-red-50'     },
    { id: 'Supplies',        label: 'Office / Shop Supplies',           icon: Package,     color: 'bg-indigo-600', textColor: 'text-indigo-700', lightBg: 'bg-indigo-50'  },
    { id: 'Misc',            label: 'Miscellaneous',                    icon: Receipt,     color: 'bg-slate-600',  textColor: 'text-slate-700',  lightBg: 'bg-slate-100'  },
];
const getCat = (id: string) => CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
const staffRoles: StaffRole[] = ['Master', 'Tailor', 'Helper', 'Manager'];

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════════════════════════════ */
export const Finance: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'overview' | 'expenses' | 'staff' | 'karigar'>('overview');
    const [loading,   setLoading]   = useState(true);

    /* ── Raw data ──────────────────────────────────────────────────────── */
    const [orders,       setOrders]       = useState<any[]>([]);
    const [expenses,     setExpenses]     = useState<Expense[]>([]);
    const [staffTxs,     setStaffTxs]     = useState<any[]>([]);
    const [staffList,    setStaffList]    = useState<Staff[]>([]);

    const loadAll = async () => {
        setLoading(true);
        try {
            const [o, e, tx, s] = await Promise.all([
                getAllOrdersApi(),
                getAllExpensesApi(),
                getStaffTransactionsApi(),
                getAllStaffApi(),
            ]);
            setOrders(o);
            setExpenses(e.sort((a: Expense, b: Expense) => b.date - a.date));
            setStaffTxs(tx.sort((a: any, b: any) => Number(b.date) - Number(a.date)));
            setStaffList(s);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    useEffect(() => { loadAll(); }, []);

    /* ── Financial calculations ────────────────────────────────────────── */
    const cashIn = useMemo(() =>
        orders
            .filter(o => o.status !== 'Cancelled')
            .reduce((s: number, o: any) => s + (Number(o.paidAmount) || 0), 0),
        [orders]
    );

    const totalExpenses = useMemo(() =>
        expenses.reduce((s, e) => s + e.amount, 0),
        [expenses]
    );

    // Staff costs = Payments + Expenses to staff (NOT Work Credit which is earnings record)
    const staffCosts = useMemo(() =>
        staffTxs
            .filter((t: any) => t.type === 'Payment' || t.type === 'Expense')
            .reduce((s: number, t: any) => s + (Number(t.amount) || 0), 0),
        [staffTxs]
    );

    const totalOutflow = totalExpenses + staffCosts;
    const netProfit    = cashIn - totalOutflow;

    const thisMonth = useMemo(() => {
        const now = new Date();
        const m = now.getMonth(), y = now.getFullYear();
        const inThis  = orders.filter(o => { const d = new Date(Number(o.updatedAt)); return d.getMonth()===m && d.getFullYear()===y && o.status!=='Cancelled'; }).reduce((s:number,o:any)=>s+Number(o.paidAmount||0),0);
        const expThis = expenses.filter(e => { const d = new Date(e.date); return d.getMonth()===m && d.getFullYear()===y; }).reduce((s,e)=>s+e.amount,0);
        const stfThis = staffTxs.filter((t:any) => { const d = new Date(Number(t.date)); return d.getMonth()===m && d.getFullYear()===y && (t.type==='Payment'||t.type==='Expense'); }).reduce((s:number,t:any)=>s+Number(t.amount||0),0);
        return { in: inThis, exp: expThis + stfThis, net: inThis - expThis - stfThis };
    }, [orders, expenses, staffTxs]);

    /* ── Expense tab state ─────────────────────────────────────────────── */
    const [showExpForm,  setShowExpForm]  = useState(false);
    const [editingExpId, setEditingExpId] = useState<string|null>(null);
    const [selCat,       setSelCat]       = useState(CATEGORIES[0].id);
    const [expAmt,       setExpAmt]       = useState('');
    const [expDesc,      setExpDesc]      = useState('');
    const [expDate,      setExpDate]      = useState(() => new Date().toISOString().split('T')[0]);
    const [expSearch,    setExpSearch]    = useState('');
    const [expFilterCat, setExpFilterCat] = useState('All');
    const [expFilterMon, setExpFilterMon] = useState('');
    const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set(CATEGORIES.map(c=>c.id)));
    const [savingExp,    setSavingExp]    = useState(false);

    /* ── Staff tab state ───────────────────────────────────────────────── */
    const [staffView,       setStaffView]       = useState<'list'|'detail'>('list');
    const [selectedStaff,   setSelectedStaff]   = useState<Staff|null>(null);
    const [showStaffForm,   setShowStaffForm]   = useState(false);
    const [newName,         setNewName]         = useState('');
    const [newPhone,        setNewPhone]        = useState('');
    const [newRole,         setNewRole]         = useState<StaffRole>('Tailor');
    const [showTxForm,      setShowTxForm]      = useState(false);
    const [txType,          setTxType]          = useState<TransactionType>('Expense');
    const [txAmount,        setTxAmount]        = useState('');
    const [txDesc,          setTxDesc]          = useState('');
    const [txDate,          setTxDate]          = useState(() => new Date().toISOString().split('T')[0]);

    /* ─────────────────────────────── EXPENSE HELPERS ───────────────────── */
    const filteredExp = useMemo(() => {
        let d = [...expenses];
        if (expFilterCat !== 'All') d = d.filter(e => e.category === expFilterCat);
        if (expFilterMon) { const [y,m]=expFilterMon.split('-').map(Number); d=d.filter(e=>{const dt=new Date(e.date);return dt.getFullYear()===y&&dt.getMonth()+1===m;}); }
        if (expSearch.trim()) { const q=expSearch.toLowerCase(); d=d.filter(e=>e.description.toLowerCase().includes(q)||e.category.toLowerCase().includes(q)); }
        return d;
    }, [expenses, expFilterCat, expFilterMon, expSearch]);

    const filteredExpTotal = useMemo(() => filteredExp.reduce((s,e)=>s+e.amount,0), [filteredExp]);
    const expByCategory    = useMemo(() => { const m:Record<string,number>={}; filteredExp.forEach(e=>{m[e.category]=(m[e.category]||0)+e.amount;}); return m; }, [filteredExp]);

    const openNewExp = () => { setEditingExpId(null); setSelCat(CATEGORIES[0].id); setExpAmt(''); setExpDesc(''); setExpDate(new Date().toISOString().split('T')[0]); setShowExpForm(true); };
    const openEditExp = (exp: Expense) => { setEditingExpId(exp.id); setSelCat(exp.category); setExpAmt(String(exp.amount)); setExpDesc(exp.description); setExpDate(new Date(exp.date).toISOString().split('T')[0]); setShowExpForm(true); };

    const handleSaveExp = async (ev: React.FormEvent) => {
        ev.preventDefault();
        if (!expAmt || Number(expAmt)<=0) return alert('Enter valid amount');
        setSavingExp(true);
        try {
            const dateTs = expDate ? new Date(expDate).getTime() : Date.now();
            if (editingExpId) {
                await updateExpenseApi({ id: editingExpId, category: selCat, description: expDesc.trim()||getCat(selCat).label, amount: Number(expAmt), date: dateTs });
            } else {
                await saveExpenseApi({ id: uuidv4(), category: selCat, description: expDesc.trim()||getCat(selCat).label, amount: Number(expAmt), date: dateTs });
            }
            setShowExpForm(false);
            const e = await getAllExpensesApi();
            setExpenses(e.sort((a,b)=>b.date-a.date));
        } catch(err:any) { alert('Failed: '+err.message); }
        finally { setSavingExp(false); }
    };

    const handleDeleteExp = async (id: string) => {
        if (!window.confirm('Delete this expense?')) return;
        await deleteExpenseApi(id);
        setExpenses(prev => prev.filter(e => e.id !== id));
    };

    const toggleCat = (cat: string) => setExpandedCats(prev => { const n=new Set(prev); n.has(cat)?n.delete(cat):n.add(cat); return n; });

    /* ─────────────────────────────── STAFF HELPERS ─────────────────────── */
    const calcBalance = (staffId: string) => {
        const txs = staffTxs.filter((t:any) => t.staffId === staffId);
        let bal = 0;
        txs.forEach((t:any) => {
            const a = Number(t.amount)||0;
            if (t.type==='Work Credit') bal+=a;
            if (t.type==='Payment'||t.type==='Expense') bal-=a;
        });
        return bal;
    };

    const handleAddStaff = async (ev: React.FormEvent) => {
        ev.preventDefault();
        const s: Staff = { id: uuidv4(), name: newName, phone: newPhone, role: newRole, salaryType: 'PerPiece', currentBalance: 0, joinedAt: Date.now() };
        await saveStaffApi(s);
        setNewName(''); setNewPhone(''); setShowStaffForm(false);
        const ns = await getAllStaffApi(); setStaffList(ns);
    };

    const handleDeleteStaff = async (id: string) => {
        if (!window.confirm('Delete staff member?')) return;
        await deleteStaffApi(id);
        if (selectedStaff?.id===id) { setSelectedStaff(null); setStaffView('list'); }
        const ns = await getAllStaffApi(); setStaffList(ns);
    };

    const handleAddTx = async (ev: React.FormEvent) => {
        ev.preventDefault();
        if (!selectedStaff) return;
        const ts = txDate ? new Date(txDate).getTime() : Date.now();
        const tx: StaffTransaction = { id: uuidv4(), staffId: selectedStaff.id, type: txType, amount: parseFloat(txAmount), description: txDesc, date: ts };
        await saveStaffTransactionApi(tx);
        setTxAmount(''); setTxDesc(''); setTxDate(new Date().toISOString().split('T')[0]); setShowTxForm(false);
        const ntx = await getStaffTransactionsApi(); setStaffTxs(ntx.sort((a:any,b:any)=>Number(b.date)-Number(a.date)));
    };

    /* ═══════════════════════════════════════════════════════════════════════
       RENDER
    ═══════════════════════════════════════════════════════════════════════ */
    return (
        <div className="space-y-6 pb-20 md:pb-0">

            {/* ── Page header ── */}
            <div className="flex items-center gap-3">
                <div className="bg-emerald-100 p-3 rounded-xl">
                    <DollarSign className="w-6 h-6 text-emerald-700" />
                </div>
                <div>
                    <h1 className="text-2xl font-black text-slate-900 uppercase">Finance Dashboard</h1>
                    <p className="text-slate-500 text-sm">Complete cash flow — income, expenses & net profit.</p>
                </div>
            </div>

            {/* ── Summary KPI Cards ── */}
            {loading ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[...Array(4)].map((_,i) => <div key={i} className="h-28 bg-slate-100 rounded-2xl animate-pulse" />)}
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Cash In */}
                    <div className="bg-emerald-600 text-white p-5 rounded-2xl shadow-lg shadow-emerald-100 relative overflow-hidden">
                        <ArrowUpRight className="absolute right-3 top-3 w-8 h-8 opacity-20" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-100">Cash In</p>
                        <p className="text-2xl font-black mt-2">PKR {cashIn.toLocaleString()}</p>
                        <p className="text-[10px] text-emerald-200 mt-1">From paid invoices</p>
                    </div>
                    {/* Total Expenses */}
                    <div className="bg-red-600 text-white p-5 rounded-2xl shadow-lg shadow-red-100 relative overflow-hidden">
                        <ArrowDownRight className="absolute right-3 top-3 w-8 h-8 opacity-20" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-red-100">Total Expenses</p>
                        <p className="text-2xl font-black mt-2">PKR {totalExpenses.toLocaleString()}</p>
                        <p className="text-[10px] text-red-200 mt-1">Shop & business costs</p>
                    </div>
                    {/* Staff Costs */}
                    <div className="bg-orange-500 text-white p-5 rounded-2xl shadow-lg shadow-orange-100 relative overflow-hidden">
                        <Users className="absolute right-3 top-3 w-8 h-8 opacity-20" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-orange-100">Staff Costs</p>
                        <p className="text-2xl font-black mt-2">PKR {staffCosts.toLocaleString()}</p>
                        <p className="text-[10px] text-orange-200 mt-1">Payments + advances</p>
                    </div>
                    {/* Net Profit */}
                    <div className={`${netProfit >= 0 ? 'bg-slate-900' : 'bg-rose-900'} text-white p-5 rounded-2xl relative overflow-hidden`}>
                        <TrendingUp className="absolute right-3 top-3 w-8 h-8 opacity-20" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Net Profit</p>
                        <p className={`text-2xl font-black mt-2 ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            PKR {netProfit.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-1">Cash In − All Expenses</p>
                    </div>
                </div>
            )}

            {/* ── This Month mini strip ── */}
            {!loading && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                        { label: 'This Month Income',   value: thisMonth.in,  color: 'text-emerald-600' },
                        { label: 'This Month Expenses', value: thisMonth.exp, color: 'text-red-600'     },
                        { label: 'This Month Net',      value: thisMonth.net, color: thisMonth.net>=0?'text-emerald-600':'text-rose-600' },
                    ].map(s => (
                        <div key={s.label} className="text-center">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{s.label}</p>
                            <p className={`text-xl font-black ${s.color} mt-1`}>PKR {s.value.toLocaleString()}</p>
                        </div>
                    ))}
                </div>
            )}

            {/* ── Tab navigation ── */}
            <div className="flex gap-2 bg-slate-100 p-1 rounded-2xl overflow-x-auto">
                {([
                    { key: 'overview',  label: 'Overview',  icon: PieChart  },
                    { key: 'expenses',  label: 'Expenses',  icon: TrendingDown },
                    { key: 'staff',     label: 'Staff & Pay', icon: UserCog  },
                    { key: 'karigar',   label: 'Karigar Report', icon: Clock  },
                ] as const).map(tab => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all
                                ${activeTab === tab.key
                                    ? 'bg-black text-white shadow-md'
                                    : 'text-slate-500 hover:text-slate-800'}`}
                        >
                            <Icon className="w-4 h-4" /> {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* ════════════════════════ OVERVIEW TAB ════════════════════════ */}
            {activeTab === 'overview' && !loading && (
                <div className="space-y-6">
                    {/* Cash flow formula card */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <h3 className="text-xs font-black uppercase text-slate-400 tracking-widest mb-5">Cash Flow Summary</h3>
                        <div className="space-y-3">
                            {[
                                { label: 'Total Revenue (invoices)',  value: cashIn,         sign: '+', color: 'text-emerald-600' },
                                { label: 'Shop Expenses',             value: totalExpenses,  sign: '−', color: 'text-red-600'     },
                                { label: 'Staff Costs (paid)',        value: staffCosts,     sign: '−', color: 'text-orange-600'  },
                            ].map(r => (
                                <div key={r.label} className="flex justify-between items-center py-3 border-b border-slate-100">
                                    <span className="text-sm font-medium text-slate-600">{r.label}</span>
                                    <span className={`font-black text-base ${r.color}`}>
                                        {r.sign} PKR {r.value.toLocaleString()}
                                    </span>
                                </div>
                            ))}
                            <div className={`flex justify-between items-center py-3 mt-2 rounded-xl px-4
                                ${netProfit>=0?'bg-emerald-50':'bg-rose-50'}`}>
                                <span className="font-black text-slate-800 uppercase text-sm tracking-wide">Net Profit</span>
                                <span className={`font-black text-2xl ${netProfit>=0?'text-emerald-600':'text-rose-600'}`}>
                                    PKR {netProfit.toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Recent paid orders */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="p-4 bg-slate-50 border-b font-black text-xs text-slate-500 uppercase tracking-widest">
                            Recent Payments Received
                        </div>
                        <table className="w-full text-sm">
                            <thead className="text-[10px] text-slate-400 uppercase bg-slate-50 border-b">
                                <tr>
                                    <th className="p-3 text-left">Customer</th>
                                    <th className="p-3 text-left">Description</th>
                                    <th className="p-3 text-right">Paid</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {orders.filter(o=>Number(o.paidAmount)>0&&o.status!=='Cancelled').slice(0,8).map((o:any)=>(
                                    <tr key={o.id} className="hover:bg-slate-50">
                                        <td className="p-3 font-bold text-slate-800">{o.customerName}</td>
                                        <td className="p-3 text-slate-500 text-xs truncate max-w-[180px]">{o.description}</td>
                                        <td className="p-3 text-right font-black text-emerald-600">PKR {Number(o.paidAmount).toLocaleString()}</td>
                                    </tr>
                                ))}
                                {orders.filter(o=>Number(o.paidAmount)>0).length===0&&(
                                    <tr><td colSpan={3} className="p-10 text-center text-slate-300">No payments yet</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ════════════════════════ EXPENSES TAB ════════════════════════ */}
            {activeTab === 'expenses' && (
                <div className="space-y-5">
                    {/* Expense header */}
                    <div className="flex justify-between items-center">
                        <p className="text-sm font-black text-slate-600 uppercase tracking-widest">Shop &amp; Business Expenses</p>
                        <button onClick={openNewExp}
                            className="flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm transition-colors shadow-md shadow-red-100">
                            <Plus className="w-4 h-4" /> Add Expense
                        </button>
                    </div>

                    {/* Expense bar chart */}
                    {Object.keys(expByCategory).length > 0 && (
                        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4 flex items-center gap-2"><PieChart className="w-3.5 h-3.5"/> Breakdown</h3>
                            <div className="space-y-3">
                                {CATEGORIES.filter(c=>expByCategory[c.id]).map(cat=>{
                                    const amt=expByCategory[cat.id]||0;
                                    const pct=filteredExpTotal>0?(amt/filteredExpTotal)*100:0;
                                    const Icon=cat.icon;
                                    return (
                                        <div key={cat.id} className="flex items-center gap-3">
                                            <div className={`p-1.5 rounded-lg ${cat.lightBg} flex-shrink-0`}><Icon className={`w-3.5 h-3.5 ${cat.textColor}`}/></div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between mb-1">
                                                    <span className="text-xs font-bold text-slate-700 truncate">{cat.id}</span>
                                                    <span className={`text-xs font-black ${cat.textColor} ml-2 flex-shrink-0`}>PKR {amt.toLocaleString()}</span>
                                                </div>
                                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                                    <div className={`h-full ${cat.color} rounded-full transition-all duration-700`} style={{width:`${pct}%`}}/>
                                                </div>
                                            </div>
                                            <span className="text-[10px] text-slate-400 font-bold w-9 text-right flex-shrink-0">{pct.toFixed(0)}%</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Expense filters */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap gap-3">
                        <div className="relative flex-1 min-w-[160px]">
                            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400"/>
                            <input value={expSearch} onChange={e=>setExpSearch(e.target.value)} placeholder="Search..." className="pl-9 w-full p-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-red-400"/>
                        </div>
                        <select value={expFilterCat} onChange={e=>setExpFilterCat(e.target.value)} className="p-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-red-400 font-medium">
                            <option value="All">All Categories</option>
                            {CATEGORIES.map(c=><option key={c.id} value={c.id}>{c.id}</option>)}
                        </select>
                        <input type="month" value={expFilterMon} onChange={e=>setExpFilterMon(e.target.value)} className="p-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-red-400"/>
                        {(expFilterCat!=='All'||expFilterMon||expSearch)&&(
                            <button onClick={()=>{setExpFilterCat('All');setExpFilterMon('');setExpSearch('');}} className="flex items-center gap-1 px-3 py-2 bg-slate-100 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200">
                                <X className="w-3 h-3"/> Clear</button>
                        )}
                    </div>

                    {/* Expense list */}
                    {filteredExp.length === 0 ? (
                        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
                            <TrendingDown className="w-10 h-10 text-slate-200 mx-auto mb-2"/>
                            <p className="text-slate-400 font-bold">No expenses found.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {CATEGORIES.filter(cat=>filteredExp.some(e=>e.category===cat.id)).map(cat=>{
                                const catRows=filteredExp.filter(e=>e.category===cat.id);
                                const catTotal=catRows.reduce((s,e)=>s+e.amount,0);
                                const Icon=cat.icon;
                                const expanded=expandedCats.has(cat.id);
                                return (
                                    <div key={cat.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                                        <button type="button" onClick={()=>toggleCat(cat.id)} className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-xl ${cat.lightBg}`}><Icon className={`w-5 h-5 ${cat.textColor}`}/></div>
                                                <div className="text-left">
                                                    <p className="font-black text-slate-800">{cat.id}</p>
                                                    <p className="text-[10px] text-slate-400">{catRows.length} entr{catRows.length===1?'y':'ies'}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className={`text-lg font-black ${cat.textColor}`}>PKR {catTotal.toLocaleString()}</span>
                                                {expanded?<ChevronUp className="w-4 h-4 text-slate-400"/>:<ChevronDown className="w-4 h-4 text-slate-400"/>}
                                            </div>
                                        </button>
                                        {expanded&&(
                                            <div className="border-t border-slate-100">
                                                <table className="w-full text-sm">
                                                    <thead className="bg-slate-50 text-[10px] text-slate-500 uppercase font-black">
                                                        <tr><th className="p-3 text-left">Date</th><th className="p-3 text-left">Description</th><th className="p-3 text-right">Amount</th><th className="p-3 w-16"/></tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-50">
                                                        {catRows.map(exp=>(
                                                            <tr key={exp.id} className="hover:bg-slate-50 group">
                                                                <td className="p-3 text-xs text-slate-500 whitespace-nowrap"><Calendar className="inline w-3 h-3 mr-1 text-slate-300"/>{new Date(exp.date).toLocaleDateString('en-PK',{day:'2-digit',month:'short',year:'numeric'})}</td>
                                                                <td className="p-3 text-slate-700 font-medium">{exp.description}</td>
                                                                <td className={`p-3 text-right font-black ${cat.textColor}`}>PKR {exp.amount.toLocaleString()}</td>
                                                                <td className="p-3">
                                                                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                        <button onClick={()=>openEditExp(exp)} className="p-1.5 text-blue-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"><Pencil className="w-3.5 h-3.5"/></button>
                                                                        <button onClick={()=>handleDeleteExp(exp.id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-3.5 h-3.5"/></button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                    <tfoot>
                                                        <tr className={cat.lightBg}>
                                                            <td colSpan={2} className="p-3 text-xs font-black uppercase text-slate-500">{cat.id} subtotal</td>
                                                            <td className={`p-3 text-right font-black ${cat.textColor}`}>PKR {catTotal.toLocaleString()}</td>
                                                            <td/>
                                                        </tr>
                                                    </tfoot>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                            <div className="bg-slate-900 text-white p-5 rounded-2xl flex justify-between items-center">
                                <span className="font-black uppercase text-xs tracking-widest text-slate-400">Total Expenses (Filtered)</span>
                                <span className="text-2xl font-black text-red-400">PKR {filteredExpTotal.toLocaleString()}</span>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ════════════════════════ STAFF TAB ════════════════════════ */}
            {activeTab === 'staff' && (
                <div className="space-y-5">
                    {staffView === 'list' ? (
                        <>
                            {/* Staff list header */}
                            <div className="flex justify-between items-center">
                                <p className="text-sm font-black text-slate-600 uppercase tracking-widest">Staff Members</p>
                                <button onClick={()=>setShowStaffForm(!showStaffForm)}
                                    className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors shadow-md shadow-indigo-100">
                                    <Plus className="w-4 h-4"/> Add Staff
                                </button>
                            </div>

                            {/* Add staff form */}
                            {showStaffForm&&(
                                <form onSubmit={handleAddStaff} className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm space-y-4">
                                    <h3 className="font-bold text-slate-800 text-sm uppercase tracking-widest">New Staff Member</h3>
                                    <div className="grid grid-cols-3 gap-3">
                                        <input required placeholder="Name" value={newName} onChange={e=>setNewName(e.target.value)} className="p-3 border rounded-xl text-sm w-full outline-none focus:border-indigo-400"/>
                                        <input required placeholder="Phone" value={newPhone} onChange={e=>setNewPhone(e.target.value)} className="p-3 border rounded-xl text-sm w-full outline-none focus:border-indigo-400"/>
                                        <select value={newRole} onChange={e=>setNewRole(e.target.value as any)} className="p-3 border rounded-xl text-sm w-full outline-none focus:border-indigo-400">
                                            {staffRoles.map(r=><option key={r} value={r}>{r}</option>)}
                                        </select>
                                    </div>
                                    <div className="flex justify-end gap-2">
                                        <button type="button" onClick={()=>setShowStaffForm(false)} className="px-4 py-2 text-slate-500 font-bold text-sm">Cancel</button>
                                        <button type="submit" className="px-5 py-2 bg-indigo-600 text-white font-bold rounded-xl text-sm hover:bg-indigo-700">Save Staff</button>
                                    </div>
                                </form>
                            )}

                            {/* Staff grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {staffList.map(staff=>{
                                    const bal=calcBalance(staff.id);
                                    return (
                                        <div key={staff.id} onClick={()=>{setSelectedStaff(staff);setStaffView('detail');}}
                                            className="bg-white p-5 rounded-2xl border border-slate-200 hover:shadow-md cursor-pointer relative group transition-shadow">
                                            <div className="flex justify-between items-start mb-3">
                                                <div>
                                                    <h3 className="font-black text-slate-900">{staff.name}</h3>
                                                    <p className="text-xs text-slate-500 font-mono">{staff.phone}</p>
                                                </div>
                                                <span className="bg-slate-100 text-slate-600 text-[10px] font-black px-2 py-1 rounded uppercase">{staff.role}</span>
                                            </div>
                                            <div className="border-t border-slate-100 pt-3 flex justify-between items-end">
                                                <div>
                                                    <p className="text-[10px] uppercase font-black text-slate-400">Balance</p>
                                                    <p className={`font-black text-lg ${bal>=0?'text-green-600':'text-red-500'}`}>{bal.toLocaleString()}</p>
                                                </div>
                                                <button onClick={e=>{e.stopPropagation();handleDeleteStaff(staff.id);}}
                                                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all">
                                                    <Trash2 className="w-4 h-4"/>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                                {staffList.length===0&&<div className="col-span-full py-12 text-center text-slate-300"><UserCog className="w-10 h-10 mx-auto mb-2 opacity-30"/><p>No staff members yet.</p></div>}
                            </div>
                        </>
                    ) : (
                        /* Staff detail */
                        (() => {
                            if (!selectedStaff) return null;
                            const sTxs=staffTxs.filter((t:any)=>t.staffId===selectedStaff.id);
                            const bal=calcBalance(selectedStaff.id);
                            const earned=sTxs.filter((t:any)=>t.type==='Work Credit').reduce((s:number,t:any)=>s+Number(t.amount||0),0);
                            const paid=sTxs.filter((t:any)=>t.type==='Payment').reduce((s:number,t:any)=>s+Number(t.amount||0),0);
                            const exp=sTxs.filter((t:any)=>t.type==='Expense').reduce((s:number,t:any)=>s+Number(t.amount||0),0);
                            return (
                                <div className="space-y-5">
                                    {/* Detail header */}
                                    <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                                        <div className="flex items-center gap-3">
                                            <button onClick={()=>setStaffView('list')} className="bg-slate-100 px-3 py-1.5 rounded-lg font-bold text-sm hover:bg-slate-200">← Back</button>
                                            <div>
                                                <h2 className="text-lg font-black text-slate-900">{selectedStaff.name}</h2>
                                                <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-2 py-0.5 rounded uppercase">{selectedStaff.role}</span>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black uppercase text-slate-400">Balance</p>
                                            <p className={`text-2xl font-black ${bal>=0?'text-green-600':'text-red-600'}`}>PKR {bal.toLocaleString()}</p>
                                        </div>
                                    </div>

                                    {/* Stats */}
                                    <div className="grid grid-cols-3 gap-4">
                                        {[{l:'Total Earned',v:earned,c:'text-green-600'},{l:'Total Paid',v:paid,c:'text-blue-600'},{l:'Expenses/Advance',v:exp,c:'text-orange-600'}].map(s=>(
                                            <div key={s.l} className="bg-white p-4 rounded-xl border border-slate-200">
                                                <p className="text-[10px] font-black uppercase text-slate-400">{s.l}</p>
                                                <p className={`text-xl font-black ${s.c} mt-1`}>{s.v.toLocaleString()}</p>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Transaction form */}
                                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                                        {!showTxForm?(
                                            <div className="flex gap-3">
                                                {[{t:'Expense' as TransactionType,l:'Record Expense',cls:'bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200'},
                                                  {t:'Payment' as TransactionType,l:'Add Payment',cls:'bg-green-100 text-green-800 border-green-200 hover:bg-green-200'},
                                                  {t:'Work Credit' as TransactionType,l:'Work Credit',cls:'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200'}].map(btn=>(
                                                    <button key={btn.t} onClick={()=>{setTxType(btn.t);setShowTxForm(true);}} className={`flex-1 py-2.5 ${btn.cls} font-bold rounded-xl border text-sm transition-colors`}>{btn.l}</button>
                                                ))}
                                            </div>
                                        ):(
                                            <form onSubmit={handleAddTx} className="space-y-4">
                                                <div className="flex justify-between items-center">
                                                    <h3 className="font-black text-slate-800 text-sm">Add {txType}</h3>
                                                    <button type="button" onClick={()=>setShowTxForm(false)} className="text-xs text-red-500 font-bold">Cancel</button>
                                                </div>
                                                <div className="grid grid-cols-3 gap-3">
                                                    <div className="flex flex-col gap-1">
                                                        <label className="text-[10px] font-black text-slate-500 uppercase">Date</label>
                                                        <input type="date" required value={txDate} max={new Date().toISOString().split('T')[0]} onChange={e=>setTxDate(e.target.value)} className="p-3 border border-slate-200 rounded-xl bg-white outline-none focus:ring-2 focus:ring-black text-sm"/>
                                                    </div>
                                                    <div className="flex flex-col gap-1">
                                                        <label className="text-[10px] font-black text-slate-500 uppercase">Amount (PKR)</label>
                                                        <input type="number" placeholder="e.g. 500" required min="1" value={txAmount} onChange={e=>setTxAmount(e.target.value)} className="p-3 border border-slate-200 rounded-xl bg-white outline-none focus:ring-2 focus:ring-black text-sm"/>
                                                    </div>
                                                    <div className="flex flex-col gap-1">
                                                        <label className="text-[10px] font-black text-slate-500 uppercase">Description</label>
                                                        <input type="text" placeholder="e.g. Advance" required value={txDesc} onChange={e=>setTxDesc(e.target.value)} className="p-3 border border-slate-200 rounded-xl bg-white outline-none focus:ring-2 focus:ring-black text-sm"/>
                                                    </div>
                                                </div>
                                                <button type="submit" className="w-full bg-black text-white font-black py-3 rounded-xl hover:bg-slate-800 transition-colors text-sm">Save Transaction</button>
                                            </form>
                                        )}
                                    </div>

                                    {/* Transaction history */}
                                    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                                        <div className="p-4 bg-slate-50 border-b font-black text-xs text-slate-500 uppercase tracking-widest">Transaction History</div>
                                        <div className="max-h-96 overflow-y-auto">
                                            <table className="w-full text-sm">
                                                <thead className="bg-slate-50 text-[10px] text-slate-500 uppercase font-black sticky top-0">
                                                    <tr><th className="p-3 text-left">Date</th><th className="p-3">Type</th><th className="p-3 text-left">Description</th><th className="p-3 text-right">Amount</th></tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50">
                                                    {sTxs.map((tx:any)=>(
                                                        <tr key={tx.id} className="hover:bg-slate-50">
                                                            <td className="p-3 text-slate-500 text-xs whitespace-nowrap">
                                                                {(()=>{const d=new Date(Number(tx.date));return isNaN(d.getTime())?'N/A':d.toLocaleDateString();})()}
                                                            </td>
                                                            <td className="p-3 text-center">
                                                                <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${tx.type==='Work Credit'?'bg-blue-100 text-blue-800':tx.type==='Payment'?'bg-green-100 text-green-800':'bg-orange-100 text-orange-800'}`}>{tx.type}</span>
                                                            </td>
                                                            <td className="p-3 text-slate-700">{tx.description}</td>
                                                            <td className={`p-3 text-right font-black font-mono ${tx.type==='Work Credit'?'text-green-600':'text-red-600'}`}>
                                                                {tx.type==='Work Credit'?'+':'−'} {Number(tx.amount).toLocaleString()}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {sTxs.length===0&&<tr><td colSpan={4} className="p-10 text-center text-slate-300">No transactions yet.</td></tr>}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()
                    )}
                </div>
            )}

            {/* ════════════════════════ KARIGAR REPORT TAB ════════════════════════ */}
            {activeTab === 'karigar' && (() => {
                const now = new Date();
                const getWeekStart = (d: Date) => { const s = new Date(d); s.setDate(s.getDate() - s.getDay()); s.setHours(0,0,0,0); return s; };
                const periods = [
                    { label: 'This Week',     start: getWeekStart(now).getTime(),                                  end: now.getTime() },
                    { label: 'Last Week',     start: getWeekStart(new Date(now.getTime()-7*86400000)).getTime(),   end: getWeekStart(now).getTime()-1 },
                    { label: 'This Month',    start: new Date(now.getFullYear(),now.getMonth(),1).getTime(),       end: now.getTime() },
                    { label: 'Last Month',    start: new Date(now.getFullYear(),now.getMonth()-1,1).getTime(),     end: new Date(now.getFullYear(),now.getMonth(),1).getTime()-1 },
                    { label: 'Last 3 Months', start: new Date(now.getFullYear(),now.getMonth()-3,1).getTime(),     end: now.getTime() },
                    { label: 'All Time',      start: 0,                                                            end: now.getTime() },
                ];
                const KarigarReport = () => {
                    const [pIdx, setPIdx] = React.useState(2);
                    const period = periods[pIdx];
                    const periodTxs = staffTxs.filter((t:any) => Number(t.date) >= period.start && Number(t.date) <= period.end);
                    const totalPaid   = periodTxs.filter((t:any)=>t.type==='Payment').reduce((s:number,t:any)=>s+Number(t.amount||0),0);
                    const totalEarned = periodTxs.filter((t:any)=>t.type==='Work Credit').reduce((s:number,t:any)=>s+Number(t.amount||0),0);
                    const totalAdv    = periodTxs.filter((t:any)=>t.type==='Expense').reduce((s:number,t:any)=>s+Number(t.amount||0),0);
                    return (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm gap-3">
                                <div>
                                    <h2 className="font-black text-slate-900 uppercase text-sm tracking-widest">Karigar Payment Report</h2>
                                    <p className="text-slate-400 text-xs mt-0.5">Track payments made & work done per karigar for any period</p>
                                </div>
                                <div className="flex gap-2 flex-wrap">
                                    {periods.map((p,i) => (
                                        <button key={i} onClick={() => setPIdx(i)}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all border ${pIdx===i?'bg-black text-white border-black':'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}>
                                            {p.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                {[
                                    {l:'Work Credits',v:totalEarned,c:'bg-blue-600'},
                                    {l:'Cash Paid Out',v:totalPaid,c:'bg-green-600'},
                                    {l:'Advances / Exp',v:totalAdv,c:'bg-orange-500'},
                                ].map(s=>(
                                    <div key={s.l} className={`${s.c} text-white p-5 rounded-2xl shadow-lg relative overflow-hidden`}>
                                        <p className="text-[10px] font-black uppercase tracking-widest opacity-80">{s.l}</p>
                                        <p className="text-2xl font-black mt-1">PKR {s.v.toLocaleString()}</p>
                                        <p className="text-[10px] opacity-60 mt-0.5">{period.label}</p>
                                    </div>
                                ))}
                            </div>
                            {staffList.length === 0 ? (
                                <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 text-slate-300">
                                    <UserCog className="w-10 h-10 mx-auto mb-2 opacity-30"/><p className="font-bold">No staff added yet.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {staffList.map(staff => {
                                        const sTx = staffTxs.filter((t:any) => t.staffId===staff.id && Number(t.date)>=period.start && Number(t.date)<=period.end);
                                        if (sTx.length === 0) return null;
                                        const paid    = sTx.filter((t:any)=>t.type==='Payment').reduce((s:number,t:any)=>s+Number(t.amount||0),0);
                                        const earned  = sTx.filter((t:any)=>t.type==='Work Credit').reduce((s:number,t:any)=>s+Number(t.amount||0),0);
                                        const advance = sTx.filter((t:any)=>t.type==='Expense').reduce((s:number,t:any)=>s+Number(t.amount||0),0);
                                        return (
                                            <div key={staff.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                                                <div className="p-4 bg-slate-50 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="bg-indigo-100 p-2 rounded-xl"><UserCog className="w-5 h-5 text-indigo-700"/></div>
                                                        <div>
                                                            <h3 className="font-black text-slate-900">{staff.name}</h3>
                                                            <span className="text-[10px] font-black bg-slate-200 text-slate-600 px-2 py-0.5 rounded uppercase">{staff.role} · {sTx.length} transactions</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-4 text-right">
                                                        <div><p className="text-[10px] uppercase font-black text-slate-400">Earned</p><p className="font-black text-blue-600">PKR {earned.toLocaleString()}</p></div>
                                                        <div><p className="text-[10px] uppercase font-black text-slate-400">Paid</p><p className="font-black text-green-600">PKR {paid.toLocaleString()}</p></div>
                                                        <div><p className="text-[10px] uppercase font-black text-slate-400">Balance</p><p className={`font-black ${earned-paid-advance>=0?'text-orange-500':'text-red-600'}`}>PKR {(earned-paid-advance).toLocaleString()}</p></div>
                                                    </div>
                                                </div>
                                                <table className="w-full text-sm">
                                                    <thead className="bg-slate-50 text-[10px] text-slate-500 uppercase font-black">
                                                        <tr><th className="p-3 text-left">Date</th><th className="p-3 text-left">Type</th><th className="p-3 text-left">Description</th><th className="p-3 text-right">Amount</th></tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-50">
                                                        {sTx.map((tx:any)=>(
                                                            <tr key={tx.id} className="hover:bg-slate-50">
                                                                <td className="p-3 text-xs text-slate-500 whitespace-nowrap"><Calendar className="inline w-3 h-3 mr-1 text-slate-300"/>{new Date(Number(tx.date)).toLocaleDateString('en-PK',{day:'2-digit',month:'short',year:'2-digit'})}</td>
                                                                <td className="p-3"><span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${tx.type==='Work Credit'?'bg-blue-100 text-blue-800':tx.type==='Payment'?'bg-green-100 text-green-800':'bg-orange-100 text-orange-800'}`}>{tx.type}</span></td>
                                                                <td className="p-3 text-slate-600 text-xs">{tx.description}</td>
                                                                <td className={`p-3 text-right font-black font-mono ${tx.type==='Work Credit'?'text-blue-600':tx.type==='Payment'?'text-green-600':'text-orange-600'}`}>PKR {Number(tx.amount).toLocaleString()}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        );
                                    }).filter(Boolean)}
                                    {staffList.every(staff => staffTxs.filter((t:any)=>t.staffId===staff.id&&Number(t.date)>=period.start&&Number(t.date)<=period.end).length===0) && (
                                        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
                                            <Clock className="w-10 h-10 text-slate-200 mx-auto mb-2"/>
                                            <p className="text-slate-400 font-bold">No karigar transactions for this period.</p>
                                            <p className="text-slate-300 text-xs mt-1">Try selecting a wider time range.</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                };
                return <KarigarReport />;
            })()}

            {/* ════════ EXPENSE MODAL ════════ */}
            {showExpForm&&(
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between p-6 border-b border-slate-100">
                            <h3 className="font-black text-slate-900 text-lg flex items-center gap-2"><TrendingDown className="w-5 h-5 text-red-600"/>{editingExpId?'Edit':'New'} Expense</h3>
                            <button onClick={()=>setShowExpForm(false)} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5 text-slate-500"/></button>
                        </div>
                        <form onSubmit={handleSaveExp} className="p-6 space-y-5">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Category</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {CATEGORIES.map(cat=>{
                                        const Icon=cat.icon;
                                        const active=selCat===cat.id;
                                        return (
                                            <button key={cat.id} type="button" onClick={()=>setSelCat(cat.id)}
                                                className={`flex items-center gap-2 p-3 rounded-xl border-2 text-left transition-all ${active?`${cat.color} text-white border-transparent shadow-md`:`border-slate-200 hover:border-slate-300 ${cat.textColor}`}`}>
                                                <Icon className="w-4 h-4 flex-shrink-0"/>
                                                <span className="text-xs font-bold">{cat.id}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-slate-500">Date</label>
                                    <input type="date" value={expDate} max={new Date().toISOString().split('T')[0]} onChange={e=>setExpDate(e.target.value)} required className="w-full p-3 border-2 border-slate-200 rounded-xl text-sm outline-none focus:border-red-400"/>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-slate-500">Amount (PKR)</label>
                                    <input type="number" min={1} placeholder="e.g. 1500" value={expAmt} onChange={e=>setExpAmt(e.target.value)} required className="w-full p-3 border-2 border-slate-200 rounded-xl text-sm font-bold outline-none focus:border-red-400"/>
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-black uppercase text-slate-500">Description <span className="text-slate-300 normal-case font-normal">(optional)</span></label>
                                <input type="text" placeholder={getCat(selCat).label} value={expDesc} onChange={e=>setExpDesc(e.target.value)} className="w-full p-3 border-2 border-slate-200 rounded-xl text-sm outline-none focus:border-red-400"/>
                            </div>
                            <button type="submit" disabled={savingExp||!expAmt} className="w-full py-4 bg-red-600 hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black uppercase text-sm rounded-2xl transition-all flex items-center justify-center gap-2">
                                {savingExp?'Saving...':<><Plus className="w-4 h-4"/>{editingExpId?'Update':'Record'} Expense</>}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
