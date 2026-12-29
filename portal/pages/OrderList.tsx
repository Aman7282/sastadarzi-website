import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAllOrdersApi,
  updateOrderApi,
  deleteOrderApi,
} from "../services/orderService";
import { getAllStaffApi } from "../services/staffService";
import { saveStaffTransactionApi } from "../services/staffTransactionService";
import { Order, OrderStatus, PaymentStatus, Staff } from "../types";
import {
  Search,
  Trash2,
  Pencil,
  Clock,
  Loader2,
  UserCog,
  Plus,
  X,
} from "lucide-react";
import { v4 as uuidv4 } from "uuid";

/* ======================
   CONSTANTS
====================== */
const STATUS_OPTIONS: OrderStatus[] = [
  "Pending",
  "In Progress",
  "Ready",
  "Delivered",
  "Cancelled",
];

const statusBadge = (status: OrderStatus) => {
  switch (status) {
    case "Pending":
      return "bg-orange-100 text-orange-700";
    case "In Progress":
      return "bg-blue-100 text-blue-700";
    case "Ready":
      return "bg-purple-100 text-purple-700";
    case "Delivered":
      return "bg-green-100 text-green-700";
    case "Cancelled":
      return "bg-red-100 text-red-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
};

const paymentBadge = (status?: PaymentStatus) => {
  switch (status) {
    case "Paid":
      return "bg-green-100 text-green-700";
    case "Partial":
      return "bg-yellow-100 text-yellow-700";
    default:
      return "bg-red-100 text-red-700";
  }
};

/* ======================
   COMPONENT
====================== */
const OrderList: React.FC = () => {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [filtered, setFiltered] = useState<Order[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "All">("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Assign staff modal
  const [assignOrder, setAssignOrder] = useState<Order | null>(null);
  const [staffId, setStaffId] = useState("");
  const [cost, setCost] = useState("");

  /* ======================
     LOAD DATA
  ====================== */
  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersRes, staffRes] = await Promise.all([
        getAllOrdersApi(),
        getAllStaffApi(),
      ]);
      setOrders(ordersRes);
      setStaff(staffRes);
    } catch (e) {
      console.error("Load failed", e);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  /* ======================
     FILTERING
  ====================== */
  useEffect(() => {
    let data = [...orders];

    if (statusFilter !== "All") {
      data = data.filter((o) => o.status === statusFilter);
    }

    if (query) {
      const q = query.toLowerCase();
      data = data.filter(
        (o) =>
          o.customerName.toLowerCase().includes(q) ||
          o.description.toLowerCase().includes(q)
      );
    }

    if (fromDate) {
      data = data.filter(
        (o) => new Date(o.createdAt).getTime() >= new Date(fromDate).getTime()
      );
    }

    if (toDate) {
      data = data.filter(
        (o) => new Date(o.createdAt).getTime() <= new Date(toDate).getTime()
      );
    }

    setFiltered(data);
  }, [orders, query, statusFilter, fromDate, toDate]);

  /* ======================
     UPDATE ORDER (STATUS / PAYMENT)
  ====================== */
  const updateOrder = async (order: Order) => {
    // Optimistic UI
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? order : o))
    );
    try {
      await updateOrderApi({ ...order, updatedAt: Date.now() });
    } catch {
      loadData();
    }
  };

  /* ======================
     ASSIGN STAFF
  ====================== */
  const handleAssign = async () => {
    if (!assignOrder || !staffId) return;

    const updated: Order = {
      ...assignOrder,
      staffId,
      stitchingCost: Number(cost) || 0,
      updatedAt: Date.now(),
    };

    try {
      await updateOrderApi(updated);

      await saveStaffTransactionApi({
        id: uuidv4(),
        staffId,
        type: "Work Credit",
        amount: Number(cost) || 0,
        description: `Stitched: ${assignOrder.description} (${assignOrder.customerName})`,
        date: Date.now(),
        relatedOrderId: assignOrder.id,
      });

      setAssignOrder(null);
      setStaffId("");
      setCost("");
      loadData();
    } catch (e) {
      alert("Failed to assign staff");
    }
  };

  /* ======================
     DELETE
  ====================== */
  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this order?")) return;
    await deleteOrderApi(id);
    loadData();
  };

  /* ======================
     UI
  ====================== */
  return (
    <div className="p-4 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-black">Orders</h2>
        <button
          onClick={() => navigate("/orders/new")}
          className="bg-black text-white px-5 py-3 rounded-xl font-bold flex items-center gap-2"
        >
          <Plus size={18} /> New Order
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-3 sm:p-4 rounded-xl border space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 text-slate-400" size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer or dress..."
            className="pl-9 w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 ring-yellow-400"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          {["All", ...STATUS_OPTIONS].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s as any)}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                statusFilter === s ? "bg-black text-white" : "bg-slate-100"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="border p-2 rounded-lg text-xs flex-1 min-w-[130px]" />
          <input type="date" value={toDate}   onChange={(e) => setToDate(e.target.value)}   className="border p-2 rounded-lg text-xs flex-1 min-w-[130px]" />
        </div>
      </div>

      {/* Order list */}
      {loading ? (
        <div className="flex justify-center p-10">
          <Loader2 className="animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.length === 0 && (
            <div className="bg-white rounded-xl border p-12 text-center text-slate-400">No orders found.</div>
          )}

          {/* ── Mobile cards ── */}
          <div className="sm:hidden space-y-3">
            {filtered.map((o) => {
              const staffName = staff.find((s) => s.id === o.staffId)?.name;
              return (
                <div key={o.id} className="bg-white rounded-xl border p-4 space-y-3 shadow-sm">
                  <div className="flex justify-between items-start">
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 truncate">{o.customerName}</div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">{o.description}</div>
                      <div className="text-xs font-black text-slate-800 mt-1">PKR {Number(o.price||0).toLocaleString()}</div>
                    </div>
                    <div className="flex gap-1 ml-2">
                      <button onClick={() => navigate(`/orders/new?id=${o.id}`)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Pencil size={14}/></button>
                      <button onClick={() => handleDelete(o.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={14}/></button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 items-center">
                    <select
                      value={o.status}
                      onChange={(e) => updateOrder({ ...o, status: e.target.value as OrderStatus })}
                      className={`px-2 py-1 rounded-lg text-xs font-bold ${statusBadge(o.status)}`}
                    >
                      {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <span className={`px-2 py-1 rounded text-xs font-bold ${paymentBadge(o.paymentStatus)}`}>
                      {o.paymentStatus || 'Unpaid'}
                    </span>
                    {staffName
                      ? <span className="text-xs text-slate-500 font-bold">{staffName}</span>
                      : <button onClick={() => setAssignOrder(o)} className="text-xs text-blue-600 font-bold flex items-center gap-1"><UserCog size={12}/> Assign</button>
                    }
                    <span className="text-xs text-slate-400 ml-auto flex items-center gap-1"><Clock size={11}/>{o.dueDate||'-'}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Desktop table ── */}
          <div className="hidden sm:block bg-white rounded-xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase">
                <tr>
                  <th className="p-4 text-left">Customer</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Staff</th>
                  <th className="p-4">Due</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => {
                  const staffName = staff.find((s) => s.id === o.staffId)?.name;
                  return (
                    <tr key={o.id} className="border-t hover:bg-slate-50 transition-colors">
                      <td className="p-4">
                        <div className="font-bold">{o.customerName}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{o.description}</div>
                        <div className="text-xs font-black text-slate-800 mt-1">
                          PKR {Number(o.price || 0).toLocaleString()}
                          {o.dressType?.includes('Items') && (
                            <span className="ml-2 bg-indigo-100 text-indigo-700 text-[10px] px-1.5 py-0.5 rounded font-bold">{o.dressType}</span>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <select
                          value={o.status}
                          onChange={(e) => updateOrder({ ...o, status: e.target.value as OrderStatus })}
                          className={`px-2 py-1 rounded-lg text-xs font-bold ${statusBadge(o.status)}`}
                        >
                          {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${paymentBadge(o.paymentStatus)}`}>
                          {o.paymentStatus || 'Unpaid'}
                        </span>
                        {o.paymentStatus === 'Partial' && (
                          <div className="text-[10px] text-slate-500">Advance: {o.advanceAmount}</div>
                        )}
                      </td>
                      <td className="p-4">
                        {staffName ? (
                          <div className="text-xs font-bold">{staffName}<div className="text-[10px] text-slate-400">Cost: {o.stitchingCost}</div></div>
                        ) : (
                          <button onClick={() => setAssignOrder(o)} className="text-xs text-blue-600 font-bold flex items-center gap-1">
                            <UserCog size={14}/> Assign
                          </button>
                        )}
                      </td>
                      <td className="p-4 text-xs"><Clock size={12} className="inline mr-1"/>{o.dueDate || '-'}</td>
                      <td className="p-4 text-right">
                        <button onClick={() => navigate(`/orders/new?id=${o.id}`)} className="p-2 text-blue-600"><Pencil size={16}/></button>
                        <button onClick={() => handleDelete(o.id)} className="p-2 text-red-600"><Trash2 size={16}/></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Assign Staff Modal */}
      {assignOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-xl w-full max-w-sm space-y-4">
            <div className="flex justify-between">
              <h3 className="font-bold">Assign Staff</h3>
              <button onClick={() => setAssignOrder(null)}>
                <X />
              </button>
            </div>

            <select
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              className="w-full border p-3 rounded-lg"
            >
              <option value="">Select staff</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <input
              type="number"
              placeholder="Stitching cost"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              className="w-full border p-3 rounded-lg"
            />

            <button
              onClick={handleAssign}
              className="w-full bg-black text-white py-3 rounded-lg font-bold"
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderList;
