import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserOrderService } from '../../services/userOrderService';
import type { UserDashboardStats } from '../../types';
import { Package, CheckCircle, Ruler, Image, Plus, Bookmark, Activity } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const UserDashboard: React.FC = () => {
    const [stats, setStats] = useState<UserDashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [userName, setUserName] = useState('');
    const [timeFilter, setTimeFilter] = useState<'week' | 'month'>('week');

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const data = await UserOrderService.getDashboardStats();
            setStats(data);

            const user = await import('../../services/userAuthService').then(m => m.UserAuthService.getCurrentUser());
            if (user) {
                setUserName(user.name);
            }
        } catch (err) {
            console.error('Failed to load stats:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-yellow-600 text-xl">Loading...</div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto">
            {/* Welcome Header */}
            <div className="bg-gradient-to-r from-black to-gray-900 rounded-2xl p-8 text-white mb-8 shadow-2xl border border-yellow-500/30">
                <h1 className="text-3xl font-bold mb-2">Welcome back, <span className="text-yellow-400">{userName}</span>!</h1>
                <p className="text-gray-300">Here's your tailoring activity overview</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                <StatCard
                    icon={<Package className="w-8 h-8" />}
                    title="Active Orders"
                    value={stats?.activeOrdersCount || 0}
                    color="bg-orange-500"
                    link="/user/orders"
                />
                <StatCard
                    icon={<CheckCircle className="w-8 h-8" />}
                    title="Completed"
                    value={stats?.completedOrdersCount || 0}
                    color="bg-green-500"
                    link="/user/orders"
                />
                <StatCard
                    icon={<Ruler className="w-8 h-8" />}
                    title="Saved Measurements"
                    value={stats?.savedMeasurementsCount || 0}
                    color="bg-blue-500"
                    link="/user/measurements"
                />
                <StatCard
                    icon={<Image className="w-8 h-8" />}
                    title="My Designs"
                    value={stats?.uploadedDesignsCount || 0}
                    color="bg-purple-500"
                    link="/user/designs"
                />
                <StatCard
                    icon={<Bookmark className="w-8 h-8" />}
                    title="Saved Designs"
                    value={stats?.savedDesignsCount || 0}
                    color="bg-yellow-500"
                    link="/user/designs?tab=saved"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {/* Orders Flow Chart */}
                <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            <Activity className="text-yellow-600" /> Orders Flow
                        </h2>
                        <select
                            value={timeFilter}
                            onChange={(e) => setTimeFilter(e.target.value as 'week' | 'month')}
                            className="bg-gray-50 border border-gray-200 text-gray-700 text-sm rounded-lg focus:ring-yellow-500 focus:border-yellow-500 block p-2"
                        >
                            <option value="week">This Week</option>
                            <option value="month">This Month</option>
                        </select>
                    </div>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={timeFilter === 'week' ? [
                                { name: 'Mon', orders: 1 }, { name: 'Tue', orders: 0 },
                                { name: 'Wed', orders: 2 }, { name: 'Thu', orders: 1 },
                                { name: 'Fri', orders: 3 }, { name: 'Sat', orders: 0 },
                                { name: 'Sun', orders: Math.max(0, (stats?.activeOrdersCount || 0) - 7) }
                            ] : [
                                { name: 'Week 1', orders: 3 }, { name: 'Week 2', orders: 5 },
                                { name: 'Week 3', orders: 2 }, { name: 'Week 4', orders: stats?.activeOrdersCount || 0 }
                            ]}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} dx={-10} allowDecimals={false} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                    cursor={{ stroke: '#facc15', strokeWidth: 2, strokeDasharray: '5 5' }}
                                />
                                <Line type="monotone" dataKey="orders" stroke="#ca8a04" strokeWidth={3} dot={{ fill: '#ca8a04', strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Latest Order Status */}
                {stats?.latestOrderStatus && (
                    <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
                    <h2 className="text-xl font-bold mb-4">Latest Order Status</h2>
                    <div className="bg-gray-50 p-6 rounded-xl border border-gray-100">
                        <div className="text-xs font-bold text-gray-500 mb-4 uppercase tracking-wider">
                            Order Progress Track
                        </div>
                        <StatusTimeline currentStatus={stats.latestOrderStatus as any} />
                    </div>
                </div>
            )}
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
                <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Link
                        to="/user/orders/new"
                        className="flex items-center gap-3 p-4 border-2 border-yellow-500 rounded-lg hover:bg-yellow-50 transition group"
                    >
                        <Plus className="w-6 h-6 text-yellow-600 group-hover:scale-110 transition" />
                        <div>
                            <div className="font-semibold text-gray-800">New Order</div>
                            <div className="text-sm text-gray-600">Create a new stitching order</div>
                        </div>
                    </Link>
                    <Link
                        to="/user/measurements"
                        className="flex items-center gap-3 p-4 border-2 border-blue-500 rounded-lg hover:bg-blue-50 transition group"
                    >
                        <Ruler className="w-6 h-6 text-blue-600 group-hover:scale-110 transition" />
                        <div>
                            <div className="font-semibold text-gray-800">Add Measurements</div>
                            <div className="text-sm text-gray-600">Save new measurements</div>
                        </div>
                    </Link>
                    <Link
                        to="/user/designs/upload"
                        className="flex items-center gap-3 p-4 border-2 border-purple-500 rounded-lg hover:bg-purple-50 transition group"
                    >
                        <Image className="w-6 h-6 text-purple-600 group-hover:scale-110 transition" />
                        <div>
                            <div className="font-semibold text-gray-800">Upload Design</div>
                            <div className="text-sm text-gray-600">Share your design</div>
                        </div>
                    </Link>
                    <Link
                        to="/user/designs?tab=saved"
                        className="flex items-center gap-3 p-4 border-2 border-yellow-500 rounded-lg hover:bg-yellow-50 transition group"
                    >
                        <Bookmark className="w-6 h-6 text-yellow-600 group-hover:scale-110 transition" />
                        <div>
                            <div className="font-semibold text-gray-800">Saved Designs</div>
                            <div className="text-sm text-gray-600">View your bookmarks</div>
                        </div>
                    </Link>
                </div>
            </div>
        </div>
    );
};

const StatCard: React.FC<{
    icon: React.ReactNode;
    title: string;
    value: number;
    color: string;
    link: string;
}> = ({ icon, title, value, color, link }) => (
    <Link
        to={link}
        className="bg-white rounded-xl shadow-md p-6 hover:shadow-xl transition group border border-gray-200"
    >
        <div className="flex items-center justify-between mb-4">
            <div className={`${color} text-white p-3 rounded-lg shadow-lg group-hover:scale-110 transition`}>{icon}</div>
        </div>
        <div className="text-3xl font-bold mb-1 text-gray-800">{value}</div>
        <div className="text-gray-600">{title}</div>
    </Link>
);

function getStatusColor(status: string): string {
    const colors: Record<string, string> = {
        Pending: 'bg-yellow-100 text-yellow-800 border border-yellow-300',
        'In Progress': 'bg-blue-100 text-blue-800 border border-blue-300',
        Ready: 'bg-green-100 text-green-800 border border-green-300',
        Delivered: 'bg-gray-100 text-gray-800 border border-gray-300',
        Cancelled: 'bg-red-100 text-red-800 border border-red-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border border-gray-300';
}

// Status Timeline Component
const StatusTimeline: React.FC<{ currentStatus: string }> = ({ currentStatus }) => {
    const statuses = ['Pending', 'In Progress', 'Ready', 'Delivered'];
    const currentIndex = statuses.indexOf(currentStatus);
    const isCancelled = currentStatus === 'Cancelled';

    if (isCancelled) {
        return (
            <div className="flex items-center justify-center py-2">
                <div className="bg-red-100 text-red-800 px-4 py-2 rounded-full font-semibold text-sm">
                    Order Cancelled
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-between">
            {statuses.map((status, index) => {
                const isCompleted = index <= currentIndex;
                const isCurrent = index === currentIndex;

                return (
                    <React.Fragment key={status}>
                        {/* Status Circle */}
                        <div className="flex flex-col items-center">
                            <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition ${isCompleted
                                        ? 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-black shadow-lg'
                                        : 'bg-gray-200 text-gray-400'
                                    } ${isCurrent ? 'ring-4 ring-yellow-200' : ''}`}
                            >
                                {index + 1}
                            </div>
                            <div
                                className={`mt-2 text-xs font-semibold ${isCompleted ? 'text-gray-800' : 'text-gray-400'
                                    }`}
                            >
                                {status}
                            </div>
                        </div>

                        {/* Connector Line */}
                        {index < statuses.length - 1 && (
                            <div className="flex-1 h-1 mx-2">
                                <div
                                    className={`h-full rounded transition ${index < currentIndex
                                            ? 'bg-gradient-to-r from-yellow-400 to-yellow-600'
                                            : 'bg-gray-200'
                                        }`}
                                />
                            </div>
                        )}
                    </React.Fragment>
                );
            })}
        </div>
    );
};
