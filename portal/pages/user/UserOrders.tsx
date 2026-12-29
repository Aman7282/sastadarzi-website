import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserOrderService } from '../../services/userOrderService';
import type { Order, OrderStatus } from '../../types';
import { Package, Eye, Calendar, DollarSign, Filter, X } from 'lucide-react';

const statusOptions: OrderStatus[] = ['Pending', 'In Progress', 'Ready', 'Delivered', 'Cancelled'];

export const UserOrders: React.FC = () => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
    const [dateFilter, setDateFilter] = useState<'all' | 'week' | 'month' | 'year'>('all');
    const [showFilters, setShowFilters] = useState(false);

    useEffect(() => {
        loadOrders();
    }, []);

    useEffect(() => {
        applyFilters();
    }, [orders, statusFilter, dateFilter]);

    const loadOrders = async () => {
        try {
            const data = await UserOrderService.getMyOrders();
            setOrders(data);
        } catch (err) {
            console.error('Failed to load orders:', err);
        } finally {
            setLoading(false);
        }
    };

    const applyFilters = () => {
        let filtered = [...orders];

        // Status filter
        if (statusFilter !== 'All') {
            filtered = filtered.filter(order => order.status === statusFilter);
        }

        // Date filter
        if (dateFilter !== 'all') {
            const now = Date.now();
            const filterDate = {
                week: now - 7 * 24 * 60 * 60 * 1000,
                month: now - 30 * 24 * 60 * 60 * 1000,
                year: now - 365 * 24 * 60 * 60 * 1000,
            }[dateFilter];

            filtered = filtered.filter(order => order.createdAt >= filterDate!);
        }

        // Sort by most recent first
        filtered.sort((a, b) => b.createdAt - a.createdAt);

        setFilteredOrders(filtered);
    };

    const clearFilters = () => {
        setStatusFilter('All');
        setDateFilter('all');
    };

    if (loading) {
        return <div className="text-center py-12 text-gray-600">Loading orders...</div>;
    }

    return (
        <div className="max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">My Orders</h1>
                    <p className="text-gray-600 mt-1">Track your tailoring orders</p>
                </div>
                <button
                    onClick={() => setShowFilters(!showFilters)}
                    className="flex items-center gap-2 bg-white border-2 border-gray-300 hover:border-yellow-500 text-gray-700 font-semibold px-4 py-2 rounded-lg transition"
                >
                    <Filter className="w-5 h-5" />
                    Filters
                    {(statusFilter !== 'All' || dateFilter !== 'all') && (
                        <span className="bg-yellow-500 text-black text-xs font-bold px-2 py-0.5 rounded-full">
                            Active
                        </span>
                    )}
                </button>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200 mb-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-gray-800">Filter Orders</h3>
                        <button
                            onClick={clearFilters}
                            className="text-sm text-gray-600 hover:text-gray-800 flex items-center gap-1"
                        >
                            <X className="w-4 h-4" />
                            Clear All
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Status Filter */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={() => setStatusFilter('All')}
                                    className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${statusFilter === 'All'
                                            ? 'bg-yellow-500 text-black'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                        }`}
                                >
                                    All
                                </button>
                                {statusOptions.map((status) => (
                                    <button
                                        key={status}
                                        onClick={() => setStatusFilter(status)}
                                        className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${statusFilter === status
                                                ? 'bg-yellow-500 text-black'
                                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                    >
                                        {status}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Date Filter */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Date Range</label>
                            <div className="flex flex-wrap gap-2">
                                {[
                                    { value: 'all', label: 'All Time' },
                                    { value: 'week', label: 'Last Week' },
                                    { value: 'month', label: 'Last Month' },
                                    { value: 'year', label: 'Last Year' },
                                ].map((option) => (
                                    <button
                                        key={option.value}
                                        onClick={() => setDateFilter(option.value as any)}
                                        className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${dateFilter === option.value
                                                ? 'bg-yellow-500 text-black'
                                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 text-sm text-gray-600">
                        Showing <span className="font-bold text-gray-800">{filteredOrders.length}</span> of{' '}
                        <span className="font-bold text-gray-800">{orders.length}</span> orders
                    </div>
                </div>
            )}

            {/* Orders List */}
            {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-xl shadow-md p-12 text-center border border-gray-200">
                    <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-700 mb-2">
                        {orders.length === 0 ? 'No orders yet' : 'No orders match your filters'}
                    </h3>
                    <p className="text-gray-500 mb-6">
                        {orders.length === 0
                            ? 'Your orders will appear here once the tailor creates them'
                            : 'Try adjusting your filters to see more orders'}
                    </p>
                    {orders.length > 0 && (
                        <button
                            onClick={clearFilters}
                            className="text-yellow-600 font-semibold hover:underline"
                        >
                            Clear Filters
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredOrders.map((order) => (
                        <div
                            key={order.id}
                            className="bg-white rounded-xl shadow-md border border-gray-200 hover:shadow-lg transition overflow-hidden"
                        >
                            {/* Order Header */}
                            <div className="p-6 border-b border-gray-100">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="font-bold text-lg text-gray-800">
                                                {order.category} - {order.dressType || 'Custom'}
                                            </h3>
                                            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(order.status)}`}>
                                                {order.status}
                                            </span>
                                        </div>
                                        {order.description && (
                                            <p className="text-gray-600 text-sm">{order.description}</p>
                                        )}
                                    </div>
                                    <Link
                                        to={`/user/orders/${order.id}`}
                                        className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-4 py-2 rounded-lg transition ml-4"
                                    >
                                        <Eye className="w-4 h-4" />
                                        View
                                    </Link>
                                </div>

                                {/* Order Info Grid */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                    <div className="flex items-center gap-2 text-gray-600">
                                        <Calendar className="w-4 h-4" />
                                        <div>
                                            <div className="text-xs text-gray-500">Created</div>
                                            <div className="font-medium text-gray-800">
                                                {new Date(order.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                    </div>
                                    {order.dueDate && (
                                        <div className="flex items-center gap-2 text-gray-600">
                                            <Calendar className="w-4 h-4" />
                                            <div>
                                                <div className="text-xs text-gray-500">Due Date</div>
                                                <div className="font-medium text-gray-800">
                                                    {new Date(order.dueDate).toLocaleDateString()}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-2 text-gray-600">
                                        <DollarSign className="w-4 h-4" />
                                        <div>
                                            <div className="text-xs text-gray-500">Price</div>
                                            <div className="font-medium text-gray-800">
                                                Rs. {order.price.toLocaleString()}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 text-gray-600">
                                        <Package className="w-4 h-4" />
                                        <div>
                                            <div className="text-xs text-gray-500">Payment</div>
                                            <div className="font-medium text-gray-800">
                                                {order.paymentStatus || 'Unpaid'}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Status Timeline */}
                            <div className="bg-gray-50 p-6">
                                <div className="text-xs font-bold text-gray-500 mb-3 uppercase tracking-wider">
                                    Order Progress
                                </div>
                                <StatusTimeline currentStatus={order.status} />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// Status Timeline Component
const StatusTimeline: React.FC<{ currentStatus: OrderStatus }> = ({ currentStatus }) => {
    const statuses: OrderStatus[] = ['Pending', 'In Progress', 'Ready', 'Delivered'];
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
