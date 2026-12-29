import React, { useState, useEffect } from 'react';
import { getAllOrdersApi } from '../services/orderService';
import { Order } from '../types';
import { Loader2, Package, Layers, Scissors, Tag, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export const Inventory: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const allOrders = await getAllOrdersApi();
        // Filter only active orders (Pending, In Progress, Ready)
        const active = allOrders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled');
        setOrders(active);
      } catch (error) {
        console.error("Failed to load inventory:", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // --- STATS CALCULATIONS ---

  // 1. Counts by Dress Type
  const typeCounts: Record<string, number> = {};
  orders.forEach(o => {
      // Default to 'Normal Dress' if undefined or empty, but respect Order Category logic if needed
      let type = o.dressType;
      if (!type) {
          if (o.category === 'Alteration') type = 'Other';
          else type = 'Normal Dress';
      }
      typeCounts[type] = (typeCounts[type] || 0) + 1;
  });

  const chartData = Object.keys(typeCounts).map(key => ({
      name: key,
      count: typeCounts[key]
  })).sort((a,b) => b.count - a.count);

  // 2. Counts by Category
  const alterationCount = orders.filter(o => o.category === 'Alteration').length;
  const stitchingCount = orders.filter(o => o.category === 'Stitching').length;
  
  const COLORS = ['#eab308', '#3b82f6', '#ec4899', '#8b5cf6', '#10b981', '#f97316', '#6366f1'];

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-yellow-600" /></div>;

  return (
    <div className="space-y-6 pb-20 md:pb-0">
        <div className="flex items-center gap-3 mb-6">
            <div className="bg-purple-100 p-3 rounded-xl">
                <Layers className="w-6 h-6 text-purple-700" />
            </div>
            <div>
                <h1 className="text-2xl font-black text-slate-900 uppercase">Inventory</h1>
                <p className="text-slate-500 text-sm">Active jobs currently in the workshop.</p>
            </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs font-bold text-slate-400 uppercase">Total Active</p>
                <div className="flex items-end justify-between mt-2">
                    <span className="text-3xl font-black text-slate-900">{orders.length}</span>
                    <Package className="w-5 h-5 text-slate-300" />
                </div>
            </div>
             <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs font-bold text-slate-400 uppercase">Stitching</p>
                <div className="flex items-end justify-between mt-2">
                    <span className="text-3xl font-black text-blue-600">{stitchingCount}</span>
                    <Scissors className="w-5 h-5 text-blue-200" />
                </div>
            </div>
             <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs font-bold text-slate-400 uppercase">Alterations</p>
                <div className="flex items-end justify-between mt-2">
                    <span className="text-3xl font-black text-orange-600">{alterationCount}</span>
                    <AlertCircle className="w-5 h-5 text-orange-200" />
                </div>
            </div>
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs font-bold text-slate-400 uppercase">Categories</p>
                <div className="flex items-end justify-between mt-2">
                    <span className="text-3xl font-black text-purple-600">{Object.keys(typeCounts).length}</span>
                    <Tag className="w-5 h-5 text-purple-200" />
                </div>
            </div>
        </div>

        {/* Chart */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
             <h3 className="font-bold text-slate-800 mb-6">Active Dresses by Type</h3>
             <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{left: 30, right: 30}}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 11, fontWeight: 'bold'}} />
                        <Tooltip cursor={{fill: 'transparent'}} />
                        <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
                            {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
             </div>
        </div>

        {/* Breakdown List */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-sm text-slate-700">Detailed Breakdown</div>
            <div className="divide-y divide-slate-100">
                {chartData.map((item, index) => (
                    <div key={item.name} className="p-4 flex justify-between items-center hover:bg-slate-50">
                        <div className="flex items-center gap-3">
                            <div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[index % COLORS.length]}}></div>
                            <span className="font-medium text-slate-700">{item.name}</span>
                        </div>
                        <span className="bg-slate-100 px-3 py-1 rounded-full text-xs font-bold text-slate-600">{item.count} Units</span>
                    </div>
                ))}
            </div>
        </div>
    </div>
  );
};
