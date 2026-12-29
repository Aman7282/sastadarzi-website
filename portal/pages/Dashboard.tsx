import React, { useState, useEffect } from 'react';
import { getAllCustomersApi } from '../services/customerService';
import { getAllOrdersApi } from '../services/orderService';
import { Customer, Order } from '../types';
import {
  Users, Search, Calendar, ChevronRight, FileText, Scissors,
  Loader2, ClipboardList, CheckCircle2, Bell, MessageCircle,
  PlusCircle, ShoppingBag, LayoutDashboard, UserSquare2
} from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [recentCustomers, setRecentCustomers] = useState<Customer[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const [pendingOrders, setPendingOrders] = useState(0);
  const [completedThisMonth, setCompletedThisMonth] = useState(0);
  const [allOrdersForChart, setAllOrdersForChart] = useState<Order[]>([]);
  const [dueSoonOrders, setDueSoonOrders] = useState<{ order: Order, customer: Customer | undefined, daysLeft: number }[]>([]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [allCustomers, allOrders] = await Promise.all([
          getAllCustomersApi(),
          getAllOrdersApi()
        ]);
        setRecentCustomers([...allCustomers].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5));
        setTotalCount(allCustomers.length);
        setAllOrdersForChart(allOrders);
        setPendingOrders(allOrders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled').length);

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
        setCompletedThisMonth(allOrders.filter(o => o.status === 'Delivered' && o.updatedAt >= startOfMonth).length);

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const alerts = allOrders
          .filter(o => {
            if (!o.dueDate || o.status === 'Delivered' || o.status === 'Cancelled') return false;
            const due = new Date(o.dueDate);
            return (Math.ceil((due.getTime() - today.getTime()) / 86400000)) <= 3;
          })
          .map(o => ({
            order: o,
            customer: allCustomers.find(c => c.id === o.customerId),
            daysLeft: Math.ceil((new Date(o.dueDate).getTime() - today.getTime()) / 86400000)
          })).sort((a, b) => a.daysLeft - b.daysLeft);

        setDueSoonOrders(alerts);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    };
    loadData();
  }, []);

  if (loading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin text-yellow-600" /></div>;

  return (
    <div className="bg-slate-50 min-h-screen pb-24 md:pb-10">
      <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">

        {/* TOP BAR: Search & Brand */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="w-full md:max-w-md relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search phone..."
              className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl shadow-sm outline-none focus:ring-2 ring-yellow-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/orders/new" className="hidden md:flex items-center gap-2 bg-black text-white px-6 py-3 rounded-2xl font-bold shadow-lg">
            <PlusCircle size={20} className="text-yellow-500" /> New Order
          </Link>
        </div>

        {/* STATS: 2 columns on Mobile, 4 on Tablet/Desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
          <Link to="/customers" className="bg-white p-4 md:p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="bg-blue-50 p-2 w-fit rounded-lg text-blue-600 mb-2"><Users size={20} /></div>
            <div className="text-xl md:text-2xl font-black">{totalCount}</div>
            <div className="text-[10px] md:text-xs text-slate-500 font-bold uppercase">Customers</div>
          </Link>
          <Link to="/orders" className="bg-white p-4 md:p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="bg-orange-50 p-2 w-fit rounded-lg text-orange-600 mb-2"><ClipboardList size={20} /></div>
            <div className="text-xl md:text-2xl font-black">{pendingOrders}</div>
            <div className="text-[10px] md:text-xs text-slate-500 font-bold uppercase">Pending</div>
          </Link>
          <div className="bg-white p-4 md:p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="bg-green-50 p-2 w-fit rounded-lg text-green-600 mb-2"><CheckCircle2 size={20} /></div>
            <div className="text-xl md:text-2xl font-black">{completedThisMonth}</div>
            <div className="text-[10px] md:text-xs text-slate-500 font-bold uppercase">Monthly</div>
          </div>

          <Link to="/users-list" className="bg-white p-4 md:p-6 rounded-3xl border border-slate-100 shadow-sm col-span-2 lg:col-span-1">
            <div className="bg-yellow-50 p-2 w-fit rounded-lg text-yellow-600 mb-2"><UserSquare2 size={20} /></div>
            <div className="text-xl md:text-2xl font-black text-yellow-600">View</div>
            <div className="text-[10px] md:text-xs text-slate-500 font-bold uppercase">Registered Users</div>
          </Link>
        </div>

        {/* MAIN LAYOUT: Stacks on Mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-5 md:p-8 rounded-[2rem] border border-slate-100 shadow-sm">
            {/* Header row */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-black text-slate-800 uppercase tracking-widest text-sm">Orders — Last 7 Days</h3>
                <p className="text-xs text-slate-400 mt-0.5">Daily order volume</p>
              </div>
              <div className="bg-yellow-50 text-yellow-700 text-xs font-bold px-3 py-1.5 rounded-xl">
                {(() => {
                  const days: Record<string, number> = {};
                  const today = new Date(); today.setHours(0, 0, 0, 0);
                  for (let i = 6; i >= 0; i--) {
                    const d = new Date(today); d.setDate(d.getDate() - i);
                    days[d.toLocaleDateString('en-PK', { weekday: 'short' })] = 0;
                  }
                  allOrdersForChart.forEach(o => {
                    const d = new Date(o.updatedAt);
                    const diff = Math.floor((today.getTime() - new Date(d.setHours(0, 0, 0, 0)).getTime()) / 86400000);
                    if (diff >= 0 && diff <= 6) {
                      const label = d.toLocaleDateString('en-PK', { weekday: 'short' });
                      days[label] = (days[label] || 0) + 1;
                    }
                  });
                  return `${Object.values(days).reduce((a, b) => a + b, 0)} total`;
                })()}
              </div>
            </div>
            <div className="h-52 md:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={(() => {
                    const today = new Date(); today.setHours(0, 0, 0, 0);
                    return Array.from({ length: 7 }, (_, i) => {
                      const d = new Date(today); d.setDate(d.getDate() - (6 - i));
                      const label = d.toLocaleDateString('en-PK', { weekday: 'short' });
                      const count = allOrdersForChart.filter(o => {
                        const od = new Date(o.updatedAt); od.setHours(0, 0, 0, 0);
                        return od.getTime() === d.getTime();
                      }).length;
                      return { day: label, orders: count };
                    });
                  })()}
                  margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                  barCategoryGap="35%"
                >
                  <defs>
                    <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity={1} />
                      <stop offset="100%" stopColor="#d97706" stopOpacity={0.85} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#fef9ee', radius: 8 }}
                    contentStyle={{
                      border: 'none',
                      borderRadius: '12px',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                      fontSize: '13px',
                      fontWeight: 700,
                      color: '#1e293b'
                    }}
                    formatter={(value: number) => [`${value} order${value !== 1 ? 's' : ''}`, '']}
                    labelStyle={{ color: '#64748b', fontWeight: 600 }}
                  />
                  <Bar dataKey="orders" fill="url(#goldGrad)" radius={[8, 8, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>


          <div className="bg-white p-5 md:p-8 rounded-[2rem] border border-slate-100 shadow-sm">
            <h3 className="font-black text-slate-800 mb-4 uppercase tracking-widest text-sm">Recent Customers</h3>
            <div className="space-y-3">
              {recentCustomers.map(c => (
                <Link key={c.id} to={`/customers/${c.id}/view`} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl hover:bg-slate-100 transition-all">
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate">{c.name}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Created: {new Date(c.createdAt || c.updatedAt).toLocaleDateString()}</p>
                  </div>
                  <ChevronRight size={16} className="text-slate-300" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE BOTTOM NAVIGATION: Only visible on small screens */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex justify-between items-center md:hidden z-50">
        <Link to="/" className={`flex flex-col items-center gap-1 ${location.pathname === '/' ? 'text-yellow-600' : 'text-slate-400'}`}>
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
        <Link to="/orders" className={`flex flex-col items-center gap-1 ${location.pathname.includes('orders') && !location.pathname.includes('new') ? 'text-yellow-600' : 'text-slate-400'}`}>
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
