import { portalFetch } from '../services/portalFetch';
import React, { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Plus, Trash2, Printer, ArrowLeft,
  User, ShoppingBag, CreditCard,
  Palette, Image as ImageIcon, X,
  Loader2, Save, CheckCircle2, Scissors, UserCog
} from "lucide-react";
import { DesignService } from "../services/designService";
import { getAllStaffApi } from "../services/staffService";
import type { Design, Staff } from "../types";
import { saveStaffTransactionApi } from "../services/staffTransactionService";
import { API_BASE_URL } from "../config/api";

const API_URL = API_BASE_URL;

// Material cost columns (after Stitching & Qty)
const MATERIAL_COLS = [
  { key: "lace",      label: "Lace"      },
  { key: "applic",    label: "Applic"    },
  { key: "shamoz",    label: "Shamoz"    },
  { key: "beads",     label: "Beads"     },
  { key: "organza",   label: "Organza"   },
  { key: "chatapati", label: "Chatapati" },
  { key: "dye",       label: "Dye"       },
  { key: "lining",    label: "Lining"    },
] as const;

type MaterialKey = typeof MATERIAL_COLS[number]["key"];

interface InvoiceRow {
  id: string;
  suitName: string;
  image?: string;
  stitching: number;
  qty: number;
  lace: number;
  applic: number;
  shamoz: number;
  beads: number;
  organza: number;
  chatapati: number;
  dye: number;
  lining: number;
}

const emptyRow = (): InvoiceRow => ({
  id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  suitName: "",
  image: "",
  stitching: 0,
  qty: 0,
  lace: 0, applic: 0, shamoz: 0, beads: 0,
  organza: 0, chatapati: 0, dye: 0, lining: 0,
});

const rowTotal = (r: InvoiceRow) =>
  r.stitching * r.qty +
  r.lace + r.applic + r.shamoz + r.beads +
  r.organza + r.chatapati + r.dye + r.lining;

// ─── Small editable cell ───────────────────────────────────────────────────
const NumCell = ({
  value, onChange, wide = false
}: { value: number; onChange: (v: number) => void; wide?: boolean }) => (
  <input
    type="number"
    min={0}
    value={value === 0 ? "" : value}
    placeholder="—"
    onChange={e => onChange(Number(e.target.value) || 0)}
    className={`border-0 outline-none bg-transparent text-center text-sm font-semibold text-slate-800 w-full
      focus:bg-yellow-50 rounded transition-colors placeholder-slate-300
      ${wide ? "min-w-[72px]" : "min-w-[56px]"}`}
  />
);

export default function App() {
  const [searchParams] = useSearchParams();
  const editOrderId   = searchParams.get("id");
  const [orderIdToEdit, setOrderIdToEdit] = useState<string | null>(null);

  const [customers, setCustomers]           = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);

  // ── Invoice rows ──────────────────────────────────────────────────────────
  const [rows, setRows] = useState<InvoiceRow[]>([emptyRow()]);

  // ── Billing ───────────────────────────────────────────────────────────────
  const [dueDate,        setDueDate]        = useState("");
  const [paymentStatus,  setPaymentStatus]  = useState("Unpaid");
  const [paymentMethod,  setPaymentMethod]  = useState("Cash");
  const [advanceAmount,  setAdvanceAmount]  = useState(0);
  const [discount,       setDiscount]       = useState(0);
  const [agreedToTerms,  setAgreedToTerms]  = useState(false);
  const [loading,        setLoading]        = useState(false);

  // ── Staff assignment ─────────────────────────────────────────────────────
  const [staffList,      setStaffList]      = useState<Staff[]>([]);
  const [selectedStaff,  setSelectedStaff]  = useState("");
  const [stitchingCost,  setStitchingCost]  = useState(0);

  // ── Init ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res  = await portalFetch(`${API_URL}?action=getAllCustomers`, { credentials: "include" });
        const json = await res.json();
        if (json.success) setCustomers(json.data);
        // Load staff list for assignment
        const staff = await getAllStaffApi();
        setStaffList(staff);
        if (editOrderId) { setOrderIdToEdit(editOrderId); await loadForEdit(editOrderId); }
      } finally { setLoading(false); }
    })();
  }, [editOrderId]);

  const loadForEdit = async (id: string) => {
    try {
      const res  = await portalFetch(`${API_URL}?action=getOrder&id=${id}`, { credentials: "include" });
      const json = await res.json();
      if (!json.success) return;
      const o = json.data;
      setSelectedCustomer({ id: o.customerId, name: o.customerName });

      // Try to restore full rows from designSnapshot.items
      let restoredRows: InvoiceRow[] | null = null;
      try {
        const snap = typeof o.designSnapshot === 'string'
          ? JSON.parse(o.designSnapshot)
          : o.designSnapshot;
        if (snap?.items && Array.isArray(snap.items)) {
          restoredRows = snap.items.map((item: any) => ({
            ...emptyRow(),
            id: item.id || emptyRow().id,
            suitName:  item.suitName  || "",
            stitching: Number(item.stitching || 0),
            qty:       Number(item.qty       ?? 0),
            lace:      Number(item.lace      || 0),
            applic:    Number(item.applic    || 0),
            shamoz:    Number(item.shamoz    || 0),
            beads:     Number(item.beads     || 0),
            organza:   Number(item.organza   || 0),
            chatapati: Number(item.chatapati || 0),
            dye:       Number(item.dye       || 0),
            lining:    Number(item.lining    || 0),
          }));
        }
      } catch {}

      // Fallback: single row from flat fields
      if (!restoredRows) {
        restoredRows = [{
          ...emptyRow(),
          id: o.id,
          suitName:  o.description || "",
          stitching: Number(o.stitchingCost || 0),
          qty:       Number(o.qty || 1),
        }];
      }

      setRows(restoredRows);
      setDueDate(o.dueDate || "");
      setPaymentStatus(o.paymentStatus || "Unpaid");
      setPaymentMethod(o.paymentMethod || "Cash");
      setAdvanceAmount(Number(o.paidAmount || 0));
      setDiscount(Number(o.discount || 0));
      setSelectedStaff(o.staffId || "");
      setStitchingCost(Number(o.stitchingCost || 0));
      setAgreedToTerms(true);
    } catch (e) { console.error(e); }
  };

  // ── Totals ────────────────────────────────────────────────────────────────
  const grandTotal = useMemo(() => rows.reduce((s, r) => s + rowTotal(r), 0), [rows]);
  const netTotal   = grandTotal - discount;
  const balance    = netTotal - (paymentStatus === "Paid" ? netTotal : advanceAmount);

  // ── Column totals ─────────────────────────────────────────────────────────
  const colSum = (key: keyof InvoiceRow) =>
    rows.reduce((s, r) => s + (Number(r[key]) || 0), 0);

  // ── Row mutation helpers ──────────────────────────────────────────────────
  const updateRow = (id: string, patch: Partial<InvoiceRow>) =>
    setRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));

  const addRow = () => setRows(prev => [...prev, emptyRow()]);

  const deleteRow = (id: string) =>
    setRows(prev => prev.length > 1 ? prev.filter(r => r.id !== id) : prev);

  // ── Save ─ ONE order per invoice ─────────────────────────────────────────
  const handleSave = async (silent = false) => {
    if (!selectedCustomer) return alert("Select a customer.");
    const filledRows = rows.filter(r => r.suitName.trim());
    if (filledRows.length === 0) return alert("Add at least one suit name.");
    if (!dueDate) return alert("Set a delivery date.");
    if (!agreedToTerms) return alert("Please confirm order integrity.");

    setLoading(true);
    try {
      // Use the first row's id as the single order id (stable on edit)
      const orderId = orderIdToEdit || filledRows[0].id;
      const suitNames = filledRows.map(r => r.suitName).join(", ");
      const description = filledRows.length === 1
        ? filledRows[0].suitName
        : `${filledRows.length} items: ${suitNames}`;

      const paid = paymentStatus === "Paid" ? netTotal
        : paymentStatus === "Partial" ? advanceAmount : 0;

      const payload = {
        id:            orderId,
        customerId:    selectedCustomer.id,
        customerName:  selectedCustomer.name,
        description,
        dressType:     filledRows.length === 1 ? "Invoice Item" : `${filledRows.length} Items`,
        category:      "Stitching",
        price:         grandTotal,
        qty:           filledRows.reduce((s, r) => s + r.qty, 0),
        stitchingCost: stitchingCost || filledRows.reduce((s, r) => s + r.stitching * r.qty, 0),
        discount,
        paymentMethod: paymentStatus === "Unpaid" ? "Cash" : paymentMethod,
        paidAmount:    Number(paid.toFixed(2)),
        balanceAmount: Number((netTotal - paid).toFixed(2)),
        paymentStatus,
        status:        orderIdToEdit ? "In Progress" : "Pending",
        dueDate,
        staffId:       selectedStaff || null,
        // Store ALL rows so we can fully restore the spreadsheet on edit
        designSnapshot: {
          items: filledRows.map(r => ({ ...r })),
          discount,
          grandTotal,
        },
        createdAt: orderIdToEdit ? undefined : Date.now(),
        updatedAt: Date.now(),
      };

      const action = orderIdToEdit ? "updateOrder" : "saveOrder";
      const res    = await portalFetch(`${API_URL}?action=${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "Server error");

      // Auto-assign Work Credit to Karigar
      const finalStitchingCost = stitchingCost || filledRows.reduce((s, r) => s + r.stitching * r.qty, 0);
      if (!orderIdToEdit && selectedStaff && finalStitchingCost > 0) {
        try {
          await saveStaffTransactionApi({
            id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            staffId: selectedStaff,
            type: "Work Credit",
            amount: finalStitchingCost,
            description: `Assigned Order: ${description}`,
            date: Date.now(),
            relatedOrderId: orderId
          });
        } catch (e) {
          console.error("Failed to save staff tx", e);
        }
      }

      if (!silent) { alert("Order saved!"); resetForm(); }
      return true;
    } catch (e: any) {
      alert("Save failed: " + e.message);
      return false;
    } finally { setLoading(false); }
  };

  const handlePrintAndSave = async () => {
    const ok = await handleSave(true);
    if (ok) { printInvoice(); resetForm(); }
  };

  const resetForm = () => {
    setRows([emptyRow()]);
    setSelectedCustomer(null);
    setDiscount(0); setAdvanceAmount(0);
    setDueDate(""); setPaymentStatus("Unpaid");
    setSelectedStaff(""); setStitchingCost(0);
    setAgreedToTerms(false); setOrderIdToEdit(null);
  };

  // ── Print ─────────────────────────────────────────────────────────────────
  const printInvoice = () => {
    const w = window.open("", "", "width=1000,height=1100");
    if (!w) return;

    const filledRows = rows.filter(r => r.suitName.trim());
    const invoiceId  = filledRows.length > 0 ? filledRows[0].id.substring(0, 8) : "N/A";

    const colLabels = ["Suit Name", "Stitching", "Qty", ...MATERIAL_COLS.map(c => c.label), "Total"];

    const rowsHtml = filledRows.map(r => `
      <tr>
        <td>${r.suitName}</td>
        <td class="num">${r.stitching.toLocaleString()}</td>
        <td class="num">${r.qty}</td>
        ${MATERIAL_COLS.map(c => `<td class="num">${r[c.key] ? r[c.key].toLocaleString() : ""}</td>`).join("")}
        <td class="num total-col">${rowTotal(r).toLocaleString()}</td>
      </tr>
    `).join("");

    const stitchSum  = filledRows.reduce((s, r) => s + r.stitching, 0);
    const totalsHtml = `
      <tr class="totals-row">
        <td><strong>Total</strong></td>
        <td class="num"><strong>${stitchSum.toLocaleString()}</strong></td>
        <td class="num"></td>
        ${MATERIAL_COLS.map(c => `<td class="num"><strong>${colSum(c.key) || ""}</strong></td>`).join("")}
        <td class="num total-col"><strong>${grandTotal.toLocaleString()}</strong></td>
      </tr>
    `;

    w.document.write(`
      <html><head><title>Invoice – Sasta Darzi</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap');
        * { box-sizing: border-box; }
        body { font-family: 'Inter', sans-serif; padding: 36px 40px; color: #111; font-size: 13px; }

        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 4px solid #000; padding-bottom: 20px; margin-bottom: 28px; }
        .brand h1 { margin: 0; font-size: 32px; font-weight: 900; letter-spacing: -1px; text-transform: uppercase; }
        .brand p  { margin: 4px 0 0; color: #ca8a04; font-weight: 700; font-size: 11px; letter-spacing: 3px; text-transform: uppercase; }
        .meta     { text-align: right; }
        .meta h2  { margin: 0; font-size: 20px; font-weight: 900; text-transform: uppercase; }
        .meta p   { margin: 2px 0; font-size: 12px; color: #666; font-weight: 600; }

        .info-row { display: flex; justify-content: space-between; margin-bottom: 22px; }
        .info-block h4 { margin: 0 0 4px; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #ca8a04; }
        .info-block p  { margin: 0; font-weight: 700; font-size: 15px; }

        /* ── Spreadsheet table ── */
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        thead th {
          background: #f1f5f9; border: 1px solid #cbd5e1;
          padding: 8px 6px; text-align: center;
          font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
          white-space: nowrap;
        }
        thead th:first-child { text-align: left; min-width: 140px; }
        tbody td {
          border: 1px solid #e2e8f0; padding: 7px 6px;
          vertical-align: middle;
        }
        tbody td:first-child { font-weight: 600; }
        td.num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
        td.total-col { background: #fffbeb; font-weight: 700; }
        tr:nth-child(even) td { background: #f9fafb; }
        tr:nth-child(even) td.total-col { background: #fef9c3; }

        .totals-row td { background: #fef9c3 !important; border-top: 2px solid #000; font-weight: 700; }
        .totals-row td.total-col { background: #fde68a !important; font-size: 13px; }

        /* ── Summary box ── */
        .summary { display: flex; justify-content: flex-end; margin-top: 28px; }
        .summary-box { width: 280px; background: #111; color: #fff; border-radius: 12px; overflow: hidden; }
        .sum-row { display: flex; justify-content: space-between; padding: 10px 18px; font-size: 12px; border-bottom: 1px solid #222; }
        .sum-row.grand { padding: 14px 18px; font-size: 16px; font-weight: 900; color: #ca8a04; border: none; }

        .footer { display: flex; justify-content: space-between; margin-top: 40px; gap: 40px; }
        .terms { flex: 1; font-size: 10px; color: #777; line-height: 1.8; }
        .terms h4 { margin: 0 0 6px; color: #000; font-size: 11px; }
        .sigs { display: flex; gap: 60px; align-items: flex-end; }
        .sig { width: 160px; border-top: 1px solid #aaa; text-align: center; padding-top: 8px; font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: #999; font-weight: 700; }

        .watermark { text-align: center; margin-top: 32px; font-size: 9px; color: #ccc; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; }
        @media print { body { padding: 16px; } .summary-box { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
      </style></head><body>

      <div class="header">
        <div class="brand">
          <h1>Sasta <span style="color:#ca8a04">Darzi</span></h1>
          <p>Premium Bespoke Tailoring</p>
        </div>
        <div class="meta">
          <h2>Invoice</h2>
          <p>ID: #${invoiceId}</p>
          <p>Date: ${new Date().toLocaleDateString()}</p>
          <p>Delivery: ${dueDate || "—"}</p>
        </div>
      </div>

      <div class="info-row">
        <div class="info-block">
          <h4>Client</h4>
          <p>${selectedCustomer?.name || "Walk-in Customer"}</p>
        </div>
        <div class="info-block" style="text-align:right">
          <h4>Payment Status</h4>
          <p style="color:#ca8a04">${paymentStatus}</p>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            ${colLabels.map((l, i) => `<th${i === 0 ? '' : ' style="width:72px"'}>${l}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          ${totalsHtml}
        </tbody>
      </table>

      <div class="summary">
        <div class="summary-box">
          <div class="sum-row"><span>Gross Total</span><span>PKR ${grandTotal.toLocaleString()}</span></div>
          ${discount ? `<div class="sum-row"><span>Discount</span><span>- ${discount.toLocaleString()}</span></div>` : ""}
          <div class="sum-row"><span>Advance Paid</span><span>${(paymentStatus === "Paid" ? netTotal : advanceAmount).toLocaleString()}</span></div>
          <div class="sum-row grand"><span>Balance Due</span><span>PKR ${balance.toLocaleString()}</span></div>
        </div>
      </div>

      <div class="footer">
        <div class="terms">
          <h4>Terms &amp; Conditions</h4>
          <p>1. Please bring this slip for garment collection.</p>
          <p>2. Not responsible for garments left 30+ days past delivery date.</p>
          <p>3. Alterations free within 7 days of delivery.</p>
          <p>4. Advance non-refundable once cutting starts.</p>
        </div>
        <div class="sigs">
          <div class="sig">Artisan Signature</div>
          <div class="sig">Client Signature</div>
        </div>
      </div>
      <div class="watermark">Thank you for trusting Sasta Darzi</div>
      </body></html>
    `);
    w.document.close();
    w.print();
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">

      {/* ── Header ── */}
      <div className="max-w-[1400px] mx-auto px-4 py-4 md:px-8 md:py-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-black text-yellow-500 p-2.5 rounded-2xl shadow-lg shadow-yellow-500/20">
            <ShoppingBag size={22} />
          </div>
          <div>
            <h1 className="text-lg md:text-2xl font-black uppercase tracking-tighter italic">
              Sasta <span className="text-yellow-600">Darzi</span>
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              POS • {orderIdToEdit ? 'Edit' : 'New Invoice'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-xs shadow-sm hover:bg-slate-50 transition-all"
          >
            <ArrowLeft size={13} /> Back
          </button>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 pb-8 md:px-8 grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-6 items-start">

        {/* ── Left: Customer + Spreadsheet ── */}
        <div className="space-y-6">

          {/* Customer */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 block">
              <User size={12} className="inline mr-1" /> Client
            </label>
            <select
              disabled={!!orderIdToEdit}
              value={selectedCustomer?.id || ""}
              onChange={e => setSelectedCustomer(customers.find(c => c.id === e.target.value) || null)}
              className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl font-bold text-lg outline-none focus:border-black transition-all appearance-none disabled:opacity-50"
            >
              <option value="">— Select Customer —</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          {/* ── Spreadsheet ── */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
            <div className="p-4 bg-slate-50 border-b flex items-center justify-between">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
                <Scissors size={12} /> Invoice Items
              </span>
              <span className="text-[10px] font-black px-2 py-1 bg-black text-white rounded-md">{rows.filter(r => r.suitName).length} rows</span>
            </div>

            {/* Scrollable table wrapper */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-[10px] text-slate-500 uppercase font-black tracking-wide">
                    <th className="text-left p-3 pl-4 border-b border-slate-200 min-w-[160px]">Suit Name</th>
                    <th className="text-center p-3 border-b border-slate-200 min-w-[80px]">Stitching</th>
                    <th className="text-center p-3 border-b border-slate-200 min-w-[50px]">Qty</th>
                    {MATERIAL_COLS.map(c => (
                      <th key={c.key} className="text-center p-3 border-b border-slate-200 min-w-[70px]">{c.label}</th>
                    ))}
                    <th className="text-center p-3 border-b border-slate-200 min-w-[80px] bg-yellow-50 text-yellow-700">Total</th>
                    <th className="p-3 border-b border-slate-200 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row, idx) => {
                    const total = rowTotal(row);
                    return (
                      <tr key={row.id} className={`group hover:bg-slate-50 transition-colors ${idx % 2 === 1 ? "bg-slate-50/50" : ""}`}>
                        {/* Suit Name & Image */}
                        <td className="p-2 pl-4">
                          <div className="flex flex-col gap-2">
                            <input
                              type="text"
                              value={row.suitName}
                              placeholder="e.g. Maxi Pink Mushq"
                              onChange={e => updateRow(row.id, { suitName: e.target.value })}
                              className="w-full border-0 outline-none bg-transparent font-semibold text-slate-800 focus:bg-yellow-50 rounded px-1 py-0.5 transition-colors placeholder-slate-300 text-sm"
                            />
                            <div className="flex items-center gap-2 mt-1">
                              {row.image ? (
                                <div className="relative group/img">
                                  <img src={row.image} alt="Reference" className="w-10 h-10 object-cover rounded-lg border border-slate-200" />
                                  <button onClick={() => updateRow(row.id, { image: '' })} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover/img:opacity-100 transition-opacity">
                                    <X size={10} />
                                  </button>
                                </div>
                              ) : (
                                <label className="flex items-center justify-center w-10 h-10 rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer transition-colors" title="Upload Image">
                                  <ImageIcon size={14} className="text-slate-400" />
                                  <input 
                                    type="file" 
                                    className="hidden" 
                                    accept="image/*"
                                    capture="environment"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const reader = new FileReader();
                                        reader.onloadend = () => updateRow(row.id, { image: reader.result as string });
                                        reader.readAsDataURL(file);
                                      }
                                    }} 
                                  />
                                </label>
                              )}
                            </div>
                          </div>
                        </td>
                        {/* Stitching */}
                        <td className="p-2 text-center">
                          <NumCell value={row.stitching} onChange={v => updateRow(row.id, { stitching: v })} wide />
                        </td>
                        {/* Qty */}
                        <td className="p-2 text-center">
                           <input
                             type="number" min={0}
                             value={row.qty}
                             onChange={e => updateRow(row.id, { qty: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) })}
                             className="w-12 border-0 outline-none bg-transparent text-center font-bold text-slate-800 focus:bg-yellow-50 rounded transition-colors text-sm"
                           />
                        </td>
                        {/* Material cols */}
                        {MATERIAL_COLS.map(c => (
                          <td key={c.key} className="p-2 text-center">
                            <NumCell value={row[c.key]} onChange={v => updateRow(row.id, { [c.key]: v } as any)} />
                          </td>
                        ))}
                        {/* Row total */}
                        <td className="p-2 text-center bg-yellow-50 font-black text-slate-900">
                          {total > 0 ? total.toLocaleString() : <span className="text-slate-300 font-normal">—</span>}
                        </td>
                        {/* Delete */}
                        <td className="p-2 text-center">
                          <button
                            onClick={() => deleteRow(row.id)}
                            className="opacity-0 group-hover:opacity-100 text-red-300 hover:text-red-600 transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {/* ── Grand Total row ── */}
                  <tr className="bg-yellow-50 border-t-2 border-slate-300 font-black text-slate-900">
                    <td className="p-3 pl-4 text-[10px] uppercase tracking-widest text-yellow-700">Grand Total</td>
                    <td className="p-3 text-center text-sm">{colSum("stitching") > 0 ? colSum("stitching").toLocaleString() : ""}</td>
                    <td className="p-3"></td>
                    {MATERIAL_COLS.map(c => (
                      <td key={c.key} className="p-3 text-center text-sm">
                        {colSum(c.key) > 0 ? colSum(c.key).toLocaleString() : ""}
                      </td>
                    ))}
                    <td className="p-3 text-center bg-yellow-200 text-base text-yellow-900">{grandTotal.toLocaleString()}</td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Add row button */}
            <div className="p-4 border-t border-slate-100">
              <button
                onClick={addRow}
                className="w-full py-3 border-2 border-dashed border-slate-300 rounded-2xl text-slate-400 font-bold text-sm hover:border-black hover:text-black hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
              >
                <Plus size={16} /> Add Row
              </button>
            </div>
          </div>
        </div>

        {/* ── Sidebar Billing ── */}
        <div className="sticky top-8">
          <div className="bg-black text-white p-7 rounded-[36px] shadow-2xl border-b-[10px] border-yellow-600 space-y-5">
            <h3 className="font-black uppercase text-[10px] tracking-widest text-yellow-600 border-b border-white/10 pb-4 flex items-center gap-2">
              <CreditCard size={14} /> Checkout
            </h3>

            {/* Delivery Date */}
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500">Delivery Date</label>
              <input
                type="date" value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full p-3 bg-white/10 rounded-2xl text-white font-bold outline-none border-2 border-transparent focus:border-yellow-600"
              />
            </div>

            {/* Discount */}
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500">Discount (PKR)</label>
              <input
                type="number" min={0} value={discount}
                onChange={e => setDiscount(Number(e.target.value))}
                className="w-full p-3 bg-white/10 rounded-2xl text-white font-black outline-none border-2 border-transparent focus:border-yellow-600"
              />
            </div>

            {/* Net total */}
            <div className="p-5 bg-yellow-600/10 rounded-2xl border border-yellow-600/30">
              <p className="text-[10px] font-black uppercase text-yellow-600 mb-1">Net Payable</p>
              <p className="text-3xl font-black font-mono">PKR {netTotal.toLocaleString()}</p>
            </div>

            {/* Payment status */}
            <div className="grid grid-cols-3 gap-2">
              {["Unpaid", "Partial", "Paid"].map(s => (
                <button key={s} onClick={() => setPaymentStatus(s)}
                  className={`py-2.5 text-[10px] font-black uppercase border-2 transition-all rounded-xl
                    ${paymentStatus === s ? "bg-yellow-600 border-yellow-600 text-black" : "border-white/10 text-slate-400 hover:border-yellow-600/50"}`}
                >
                  {s}
                </button>
              ))}
            </div>

            {(paymentStatus === "Partial" || paymentStatus === "Paid") && (
              <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                {paymentStatus === "Partial" && (
                  <input
                    placeholder="Advance Deposit" type="number" value={advanceAmount}
                    onChange={e => setAdvanceAmount(Number(e.target.value))}
                    className="w-full p-3 bg-white text-black font-black text-xl rounded-2xl outline-none"
                  />
                )}
                <select
                  value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}
                  className="w-full p-3 bg-white/10 rounded-2xl text-white font-bold outline-none border-2 border-transparent focus:border-yellow-600"
                >
                  <option value="Cash" className="text-black">Cash</option>
                  <option value="Card" className="text-black">Card</option>
                  <option value="Bank Transfer" className="text-black">Bank Transfer</option>
                </select>
              </div>
            )}

            <div className="flex justify-between items-center text-yellow-500 font-black px-1">
              <span className="text-[10px] uppercase">Balance</span>
              <span className="font-mono text-xl">PKR {balance.toLocaleString()}</span>
            </div>

            {/* Staff Assignment */}
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-1">
                <UserCog size={11} /> Assign Staff (Optional)
              </label>
              <select
                value={selectedStaff}
                onChange={e => setSelectedStaff(e.target.value)}
                className="w-full p-3 bg-white/10 rounded-2xl text-white font-bold outline-none border-2 border-transparent focus:border-yellow-600"
              >
                <option value="" className="text-black">— No Staff Assigned —</option>
                {staffList.map(s => (
                  <option key={s.id} value={s.id} className="text-black">{s.name} ({s.role})</option>
                ))}
              </select>
              {selectedStaff && (
                <input
                  type="number" min={0}
                  placeholder="Stitching cost for staff (PKR)"
                  value={stitchingCost}
                  onChange={e => setStitchingCost(Number(e.target.value))}
                  className="w-full p-3 bg-white/10 rounded-2xl text-white font-bold outline-none border-2 border-transparent focus:border-yellow-600 mt-2"
                />
              )}
            </div>

            {/* Terms check */}
            <label className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl cursor-pointer hover:bg-white/10 transition-colors">
              <input type="checkbox" checked={agreedToTerms} onChange={e => setAgreedToTerms(e.target.checked)} className="hidden" />
              <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${agreedToTerms ? "bg-yellow-600 border-yellow-600" : "border-white/20"}`}>
                {agreedToTerms && <CheckCircle2 size={14} className="text-black" />}
              </div>
              <span className="text-[10px] font-bold uppercase text-slate-400">Confirm Order Integrity</span>
            </label>

            {/* Buttons */}
            <div className="space-y-3 pt-2">
              <button
                onClick={handlePrintAndSave}
                disabled={loading || rows.filter(r => r.suitName).length === 0}
                className="w-full py-4 bg-yellow-600 text-black rounded-3xl font-black uppercase text-sm tracking-widest shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-30"
              >
                {loading ? <Loader2 className="animate-spin" /> : <><Printer size={18} /> Print &amp; Save</>}
              </button>
              <button
                onClick={() => handleSave(false)}
                disabled={loading || rows.filter(r => r.suitName).length === 0}
                className="w-full py-3 bg-white/10 text-white border border-white/20 rounded-3xl font-black uppercase text-[10px] tracking-widest hover:bg-white/20 transition-all flex items-center justify-center gap-2 disabled:opacity-10"
              >
                <Save size={14} /> Save Only
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}