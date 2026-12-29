import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Customer, Order } from "../types";
import { getCustomerApi } from "../services/customerService";
import { getOrdersByCustomerApi } from "../services/orderService";
import { MeasurementVisualizer } from "../components/MeasurementVisualizer";
import {
  ChevronLeft,
  Edit2,
  Loader2,
  Printer,
  Maximize2,
  X,
  RefreshCcw,
  ImageIcon,
  Download
} from "lucide-react";

export const CustomerView: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [visualizedSnapshot, setVisualizedSnapshot] = useState<any>(null);
  const [isBigViewOpen, setIsBigViewOpen] = useState(false);

  /* ================= LOAD DATA ================= */
  useEffect(() => {
    if (!id) return;

    (async () => {
      setLoading(true);
      try {
        const c = await getCustomerApi(id);
        if (!c) return;

        setCustomer({
          ...c,
          shirt: typeof c.shirt === "string" ? JSON.parse(c.shirt) : c.shirt,
          trouser: typeof c.trouser === "string" ? JSON.parse(c.trouser) : c.trouser,
        });

        const o = await getOrdersByCustomerApi(id);
        setOrders(Array.isArray(o) ? o : []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleOrderClick = (order: Order) => {
    setSelectedOrderId(order.id);
    setVisualizedSnapshot(
      order.designSnapshot
        ? typeof order.designSnapshot === "string"
          ? JSON.parse(order.designSnapshot)
          : order.designSnapshot
        : null
    );
  };

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="animate-spin text-yellow-600" />
      </div>
    );

  if (!customer)
    return (
      <div className="flex h-screen items-center justify-center font-bold text-red-600">
        Customer not found
      </div>
    );

  /* ================= MERGE ================= */
  const snapshot = visualizedSnapshot;
  const referenceImageUrl = snapshot?.referenceImage || customer.referenceImage;

  const shirt = snapshot ? { ...customer.shirt, ...snapshot } : customer.shirt;
  const trouser = snapshot ? { ...customer.trouser, ...snapshot } : customer.trouser;

  return (
    <div className="p-6 space-y-6">

      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/customers")}
            className="p-2 bg-slate-100 rounded-lg hover:bg-slate-200"
          >
            <ChevronLeft />
          </button>
          <div>
            <h1 className="text-xl font-bold">{customer.name}</h1>
            <p className="text-xs text-slate-500 font-bold">{customer.phone}</p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-bold"
          >
            <Printer size={16} /> Print
          </button>
          <Link
            to={`/customers/${customer.id}`}
            className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg text-sm font-bold"
          >
            <Edit2 size={16} /> Edit
          </Link>
        </div>
      </div>

      {/* ================= MAIN GRID ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ================= LEFT ================= */}
        <div className="bg-white rounded-2xl border p-6 space-y-6">

          <div className="flex justify-between items-center">
            <h2 className="text-xs font-black uppercase text-slate-400">
              Structure Visualization
            </h2>
            <button
              onClick={() => setIsBigViewOpen(true)}
              className="flex items-center gap-1 px-3 py-1.5 bg-black text-white text-xs rounded-lg"
            >
              <Maximize2 size={12} /> Full View
            </button>
          </div>

          {/* SKETCH (CLEAN – NO LEGEND INSIDE) */}
          <div className="bg-slate-50 rounded-xl border p-4 min-h-[380px] flex items-center justify-center">
            <MeasurementVisualizer shirt={shirt} trouser={trouser} />
          </div>

          {/* REFERENCE IMAGE */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase text-slate-400">
              Reference Image
            </h3>

            {referenceImageUrl ? (
              <>
                <div className="bg-slate-50 border rounded-xl h-64 flex items-center justify-center">
                  <img
                    src={referenceImageUrl}
                    className="max-h-full max-w-full object-contain"
                    alt="Reference"
                  />
                </div>

                <a
                  href={referenceImageUrl}
                  download
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold border rounded-lg"
                >
                  <Download size={16} /> Download Image
                </a>
              </>
            ) : (
              <div className="h-40 border-2 border-dashed rounded-xl flex items-center justify-center text-slate-300">
                <ImageIcon size={36} />
              </div>
            )}
          </div>
        </div>

        {/* ================= RIGHT ================= */}
        <div className="space-y-6">

          {/* DESIGN SUMMARY (MOVED HERE) */}
          <div className="bg-white border rounded-2xl p-6">
            <h3 className="text-xs font-black uppercase text-slate-500 mb-4">
              Design Summary
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm font-bold">
              <p>Neck: <span className="text-blue-600">{shirt.neckStyle}</span></p>
              <p>Daman: <span className="text-green-600">{shirt.damanStyle}</span></p>
              <p>Chak: <span className="text-purple-600">{shirt.chakDesign}</span></p>
              <p>Pant: <span className="text-orange-600">{trouser.style || "Simple"}</span></p>
            </div>
          </div>

          {/* MASTER MEASUREMENTS */}
          <div className="bg-white border rounded-2xl p-6">
            <h3 className="text-xs font-black uppercase text-slate-500 mb-4">
              Master Measurements
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                <p className="text-xs font-black text-blue-400">Shirt Length</p>
                <p className="text-2xl font-black text-blue-700">
                  {customer.shirt.lengthFront}"
                </p>
              </div>
              <div className="bg-green-50 border border-green-100 rounded-xl p-4">
                <p className="text-xs font-black text-green-400">Trouser Length</p>
                <p className="text-2xl font-black text-green-700">
                  {customer.trouser.length}"
                </p>
              </div>
            </div>
          </div>

          {/* ORDER HISTORY (COLORFUL) */}
          <div className="bg-white border rounded-2xl overflow-hidden">
            <div className="p-4 bg-slate-50 border-b font-black text-xs uppercase text-slate-500">
              Order History
            </div>

            <div className="max-h-[260px] overflow-y-auto divide-y">
              {orders.map(o => (
                <div
                  key={o.id}
                  onClick={() => handleOrderClick(o)}
                  className={`p-4 cursor-pointer hover:bg-slate-50 ${
                    selectedOrderId === o.id
                      ? "bg-blue-50 border-l-4 border-blue-600"
                      : ""
                  }`}
                >
                  <div className="flex justify-between">
                    <div>
                      <p className="font-bold">{o.description}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`text-xs font-black px-3 py-1 rounded-full
                      ${o.status === "Delivered"
                        ? "bg-green-100 text-green-700"
                        : "bg-orange-100 text-orange-700"}
                    `}>
                      {o.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* ================= FULL VIEW MODAL ================= */}
      {isBigViewOpen && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6">
          <button
            onClick={() => setIsBigViewOpen(false)}
            className="absolute top-6 right-6 text-white"
          >
            <X size={32} />
          </button>

          <div className="bg-white rounded-3xl p-8 w-full max-w-6xl h-[90vh] grid grid-cols-2 gap-10">
            <MeasurementVisualizer shirt={shirt} trouser={trouser} />
            {referenceImageUrl && (
              <img src={referenceImageUrl} className="object-contain max-h-full" />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
