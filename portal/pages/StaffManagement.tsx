
import React, { useState, useEffect } from 'react';
import {
    getAllStaffApi,
    saveStaffApi,
    deleteStaffApi
} from '../services/staffService';
import {
    getStaffTransactionsApi,
    saveStaffTransactionApi
} from '../services/staffTransactionService';
import { Staff, StaffTransaction, StaffRole, TransactionType } from '../types';
import { Plus, UserCog, Wallet, TrendingDown, TrendingUp, Trash2, Calendar, DollarSign, Search, Scissors } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const staffRoles: StaffRole[] = ['Master', 'Tailor', 'Helper', 'Manager'];

export const StaffManagement: React.FC = () => {
    const [staffList, setStaffList] = useState<Staff[]>([]);
    const [transactions, setTransactions] = useState<StaffTransaction[]>([]);
    const [view, setView] = useState<'list' | 'detail'>('list');
    const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
    const [showForm, setShowForm] = useState(false);

    // New Staff Form State
    const [newName, setNewName] = useState('');
    const [newPhone, setNewPhone] = useState('');
    const [newRole, setNewRole] = useState<StaffRole>('Tailor');

    // Transaction Form State
    const [showTxForm, setShowTxForm] = useState(false);
    const [txType, setTxType] = useState<TransactionType>('Expense');
    const [txAmount, setTxAmount] = useState('');
    const [txDesc, setTxDesc] = useState('');
    const [txDate, setTxDate] = useState(() => new Date().toISOString().split('T')[0]);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const s = await getAllStaffApi();
        const t = await getStaffTransactionsApi();
        setStaffList(s);
        setTransactions(t.sort((a, b) => b.date - a.date));
    };

    // Calculate Balances dynamically from transactions
    const calculateBalance = (staffId: string) => {
        const staffTx = transactions.filter(t => t.staffId === staffId);
        let balance = 0;

        staffTx.forEach(t => {
            const amount = Number(t.amount) || 0; // ✅ FORCE NUMBER

            if (t.type === 'Work Credit') balance += amount;
            if (t.type === 'Payment') balance -= amount;
            if (t.type === 'Expense') balance -= amount;
        });

        return balance;
    };

    const handleAddStaff = async (e: React.FormEvent) => {
        e.preventDefault();
        const newStaff: Staff = {
            id: uuidv4(),
            name: newName,
            phone: newPhone,
            role: newRole,
            salaryType: 'PerPiece',
            currentBalance: 0,
            joinedAt: Date.now()
        };
        await saveStaffApi(newStaff);
        setNewName(''); setNewPhone(''); setShowForm(false);
        loadData();
    };

    const handleAddTransaction = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedStaff) return;

        // Convert selected date string to timestamp (start of that day)
        const selectedTimestamp = txDate ? new Date(txDate).getTime() : Date.now();

        const tx: StaffTransaction = {
            id: uuidv4(),
            staffId: selectedStaff.id,
            type: txType,
            amount: parseFloat(txAmount),
            description: txDesc,
            date: selectedTimestamp
        };
        await saveStaffTransactionApi(tx);
        setTxAmount('');
        setTxDesc('');
        setTxDate(new Date().toISOString().split('T')[0]);
        setShowTxForm(false);
        loadData();
    };

    const handleDeleteStaff = async (id: string) => {
        if (window.confirm("Delete this staff member? History will remain but profile will be removed.")) {
            await deleteStaffApi(id);
            if (selectedStaff?.id === id) {
                setSelectedStaff(null);
                setView('list');
            }
            loadData();
        }
    };

    // Render Logic
    if (view === 'detail' && selectedStaff) {
        const staffTx = transactions.filter(t => t.staffId === selectedStaff.id);
        const currentBalance = calculateBalance(selectedStaff.id);
        const totalEarned = staffTx
            .filter(t => t.type === 'Work Credit')
            .reduce((a, b) => a + Number(b.amount || 0), 0);

        const totalPaid = staffTx
            .filter(t => t.type === 'Payment')
            .reduce((a, b) => a + Number(b.amount || 0), 0);

        const totalExpense = staffTx
            .filter(t => t.type === 'Expense')
            .reduce((a, b) => a + Number(b.amount || 0), 0);


        // Count Dresses Stitched (Assuming relatedOrderId is present for Work Credit)
        const dressesStitched = staffTx.filter(t => t.type === 'Work Credit' && t.relatedOrderId).length;

        return (
            <div className="space-y-6">
                {/* Detail Header */}
                <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setView('list')} className="bg-slate-100 p-2 rounded-lg hover:bg-slate-200 text-sm font-bold text-slate-600">Back</button>
                        <div>
                            <h1 className="text-xl font-bold text-slate-900">{selectedStaff.name}</h1>
                            <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-0.5 rounded uppercase">{selectedStaff.role}</span>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-slate-500 uppercase font-bold">Current Balance</p>
                        <h2 className={`text-2xl font-black ${currentBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            PKR {currentBalance.toLocaleString()}
                        </h2>
                        <p className="text-[10px] text-slate-400">{currentBalance >= 0 ? 'Payable to Staff' : 'Advance Taken'}</p>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                        <p className="text-xs font-bold text-slate-400 uppercase">Dresses Stitched</p>
                        <div className="flex items-end justify-between mt-2">
                            <span className="text-2xl font-black text-slate-900">{dressesStitched}</span>
                            <Scissors className="w-5 h-5 text-slate-300" />
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                        <p className="text-xs font-bold text-slate-400 uppercase">Total Earned</p>
                        <div className="flex items-end justify-between mt-2">
                            <span className="text-2xl font-black text-green-600">{totalEarned.toLocaleString()}</span>
                            <TrendingUp className="w-5 h-5 text-green-200" />
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                        <p className="text-xs font-bold text-slate-400 uppercase">Total Paid</p>
                        <div className="flex items-end justify-between mt-2">
                            <span className="text-2xl font-black text-blue-600">{totalPaid.toLocaleString()}</span>
                            <Wallet className="w-5 h-5 text-blue-200" />
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                        <p className="text-xs font-bold text-slate-400 uppercase">Expenses/Advance</p>
                        <div className="flex items-end justify-between mt-2">
                            <span className="text-2xl font-black text-orange-600">{totalExpense.toLocaleString()}</span>
                            <TrendingDown className="w-5 h-5 text-orange-200" />
                        </div>
                    </div>
                </div>

                {/* Transaction Action */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    {!showTxForm ? (
                        <div className="flex gap-3">
                            <button onClick={() => { setTxType('Expense'); setShowTxForm(true); }} className="flex-1 py-3 bg-orange-100 text-orange-800 font-bold rounded-xl hover:bg-orange-200 border border-orange-200 transition-colors">
                                Record Daily Expense
                            </button>
                            <button onClick={() => { setTxType('Payment'); setShowTxForm(true); }} className="flex-1 py-3 bg-green-100 text-green-800 font-bold rounded-xl hover:bg-green-200 border border-green-200 transition-colors">
                                Weekly Payment
                            </button>
                            <button onClick={() => { setTxType('Work Credit'); setShowTxForm(true); }} className="flex-1 py-3 bg-blue-100 text-blue-800 font-bold rounded-xl hover:bg-blue-200 border border-blue-200 transition-colors">
                                Add Bonus/Work
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleAddTransaction} className="space-y-4 animate-in slide-in-from-top-2">
                            <div className="flex justify-between items-center">
                                <h3 className="font-bold text-slate-800">Add {txType}</h3>
                                <button type="button" onClick={() => setShowTxForm(false)} className="text-xs text-red-500">Cancel</button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {/* Date Field */}
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={txDate}
                                        max={new Date().toISOString().split('T')[0]}
                                        onChange={e => setTxDate(e.target.value)}
                                        className="p-3 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                                    />
                                </div>
                                {/* Amount Field */}
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Amount (PKR)</label>
                                    <input
                                        type="number"
                                        placeholder="e.g. 500"
                                        required
                                        min="1"
                                        value={txAmount}
                                        onChange={e => setTxAmount(e.target.value)}
                                        className="p-3 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                                    />
                                </div>
                                {/* Description Field */}
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Description</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Lunch, Advance, Weekly Salary"
                                        required
                                        value={txDesc}
                                        onChange={e => setTxDesc(e.target.value)}
                                        className="p-3 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                                    />
                                </div>
                            </div>
                            <button type="submit" className="w-full bg-black text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-colors">Save Transaction</button>
                        </form>
                    )}
                </div>

                {/* Ledger */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-slate-700">Transaction History</div>
                    <div className="max-h-96 overflow-y-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                                <tr>
                                    <th className="p-4">Date</th>
                                    <th className="p-4">Type</th>
                                    <th className="p-4">Description</th>
                                    <th className="p-4 text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {staffTx.map(tx => (
                                    <tr key={tx.id}>
                                        <td className="p-4 text-slate-500">
                                            {(() => {
                                                const d = new Date(Number(tx.date));
                                                return isNaN(d.getTime()) ? "N/A" : d.toLocaleDateString();
                                            })()}
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${tx.type === 'Work Credit' ? 'bg-blue-100 text-blue-800' :
                                                    tx.type === 'Payment' ? 'bg-green-100 text-green-800' :
                                                        'bg-orange-100 text-orange-800'
                                                }`}>
                                                {tx.type}
                                            </span>
                                        </td>
                                        <td className="p-4 text-slate-700">{tx.description}</td>
                                        <td className={`p-4 text-right font-mono font-bold ${tx.type === 'Work Credit' ? 'text-green-600' : 'text-red-600'}`}>
                                            {tx.type === 'Work Credit' ? '+' : '-'} {tx.amount.toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="bg-indigo-100 p-3 rounded-xl">
                        <UserCog className="w-6 h-6 text-indigo-700" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 uppercase">Staff Management</h1>
                        <p className="text-slate-500 text-sm">Track tailors, expenses, and payments.</p>
                    </div>
                </div>
                <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-colors shadow-lg">
                    <Plus className="w-4 h-4" /> Add Staff
                </button>
            </div>

            {/* Add Staff Form */}
            {showForm && (
                <form onSubmit={handleAddStaff} className="bg-white p-6 rounded-2xl shadow-sm border border-indigo-100 space-y-4 animate-in fade-in slide-in-from-top-4">
                    <h3 className="font-bold text-slate-800">New Staff Member</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <input type="text" placeholder="Name (e.g. Asad)" required value={newName} onChange={e => setNewName(e.target.value)} className="p-3 border rounded-xl w-full" />
                        <input type="text" placeholder="Phone" required value={newPhone} onChange={e => setNewPhone(e.target.value)} className="p-3 border rounded-xl w-full" />
                        <select value={newRole} onChange={e => setNewRole(e.target.value as any)} className="p-3 border rounded-xl w-full">
                            {staffRoles.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </div>
                    <div className="flex gap-2 justify-end">
                        <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-slate-500 font-bold">Cancel</button>
                        <button type="submit" className="px-6 py-2 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700">Save Staff</button>
                    </div>
                </form>
            )}

            {/* Staff List Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {staffList.map(staff => {
                    const balance = calculateBalance(staff.id);
                    return (
                        <div key={staff.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow cursor-pointer relative group" onClick={() => { setSelectedStaff(staff); setView('detail'); }}>
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="font-bold text-lg text-slate-900">{staff.name}</h3>
                                    <span className="text-xs text-slate-500 font-mono">{staff.phone}</span>
                                </div>
                                <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-1 rounded uppercase">{staff.role}</span>
                            </div>

                            <div className="flex justify-between items-end border-t border-slate-100 pt-4">
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-slate-400">Balance</p>
                                    <p className={`font-black text-lg ${balance >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                                        {balance.toLocaleString()}
                                    </p>
                                </div>
                                <div className="bg-indigo-50 p-2 rounded-full group-hover:bg-indigo-100 transition-colors">
                                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                                </div>
                            </div>

                            <button
                                onClick={(e) => { e.stopPropagation(); handleDeleteStaff(staff.id); }}
                                className="absolute top-4 right-4 p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    );
                })}

                {staffList.length === 0 && (
                    <div className="col-span-full py-12 text-center text-slate-400">
                        <UserCog className="w-12 h-12 mx-auto mb-2 opacity-20" />
                        <p>No staff members added yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
