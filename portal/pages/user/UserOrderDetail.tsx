import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { UserOrderService } from '../../services/userOrderService';
import type { Order } from '../../types';
import { ArrowLeft, Calendar, Package, DollarSign, Clock, CreditCard, User, Scissors } from 'lucide-react';

export const UserOrderDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            loadOrder(id);
        }
    }, [id]);

    const loadOrder = async (orderId: string) => {
        try {
            const data = await UserOrderService.getOrderDetail(orderId);
            setOrder(data);
        } catch (err) {
            console.error('Failed to load order:', err);
            // alert('Failed to load order details');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="flex justify-center p-10">Loading details...</div>;
    if (!order) return <div className="p-10 text-center">Order not found</div>;

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8">
            <button
                onClick={() => navigate('/user/orders')}
                className="flex items-center gap-2 text-gray-600 hover:text-black mb-6 transition"
            >
                <ArrowLeft size={20} /> Back to Orders
            </button>

            <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
                {/* Header */}
                <div className="bg-black text-white p-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <h1 className="text-2xl font-bold uppercase tracking-wide">Order #{order.id.slice(0, 8)}</h1>
                                <span className="bg-yellow-500 text-black text-xs font-bold px-3 py-1 rounded-full uppercase">
                                    {order.status}
                                </span>
                            </div>
                            <p className="text-gray-400 text-sm">{order.category} — {order.dressType}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs uppercase text-gray-400 font-bold mb-1">Total Amount</p>
                            <p className="text-3xl font-mono font-bold text-yellow-500">PKR {order.price.toLocaleString()}</p>
                        </div>
                    </div>
                </div>

                {/* Body */}
                <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">

                    {/* Details Column */}
                    <div className="space-y-6">
                        <h3 className="text-sm font-bold uppercase text-gray-400 tracking-wider mb-4 border-b pb-2">Order Details</h3>

                        <div className="flex items-start gap-4">
                            <div className="bg-gray-100 p-3 rounded-xl"><Package size={20} className="text-gray-600" /></div>
                            <div>
                                <p className="text-xs font-bold text-gray-500 uppercase">Item Description</p>
                                <p className="font-medium text-gray-800">{order.description}</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <div className="bg-gray-100 p-3 rounded-xl"><Calendar size={20} className="text-gray-600" /></div>
                            <div>
                                <p className="text-xs font-bold text-gray-500 uppercase">Dates</p>
                                <p className="text-sm text-gray-700">Placed: {new Date(order.createdAt).toLocaleDateString()}</p>
                                {order.dueDate && <p className="text-sm text-gray-700 font-bold">Due: {new Date(order.dueDate).toLocaleDateString()}</p>}
                            </div>
                        </div>

                        {order.staffId && (
                            <div className="flex items-start gap-4">
                                <div className="bg-gray-100 p-3 rounded-xl"><Scissors size={20} className="text-gray-600" /></div>
                                <div>
                                    <p className="text-xs font-bold text-gray-500 uppercase">Assigned Master</p>
                                    <p className="font-medium text-gray-800">Your order is being handled by our expert staff.</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Payment Column */}
                    <div className="space-y-6">
                        <h3 className="text-sm font-bold uppercase text-gray-400 tracking-wider mb-4 border-b pb-2">Payment Status</h3>

                        <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Payment Status</span>
                                <span className={`font-bold px-3 py-1 rounded-lg text-sm ${order.paymentStatus === 'Paid' ? 'bg-green-100 text-green-700' :
                                    order.paymentStatus === 'Partial' ? 'bg-yellow-100 text-yellow-700' :
                                        'bg-red-100 text-red-700'
                                    }`}>
                                    {order.paymentStatus || 'Unpaid'}
                                </span>
                            </div>

                            <div className="space-y-2 pt-4 border-t border-gray-200">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Total Price</span>
                                    <span className="font-medium">PKR {order.price.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Paid Amount</span>
                                    <span className="font-medium text-green-600">PKR {(order.paidAmount || 0).toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-lg font-bold pt-2">
                                    <span>Balance Due</span>
                                    <span className="text-red-600">PKR {(order.price - (order.paidAmount || 0)).toLocaleString()}</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-blue-50 p-4 rounded-xl flex items-start gap-3">
                            <Clock className="text-blue-600 w-5 h-5 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-blue-800">
                                <span className="font-bold">Status Update:</span> Your order is currently <strong>{order.status}</strong>. We will notify you when it advances to the next stage.
                            </p>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

