import React, { useState, useEffect, useRef } from 'react';
import {
  getAllCustomersApi,
  saveCustomerApi,
  deleteCustomerApi
} from "../services/customerService";
import { Customer } from '../types';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Phone, MapPin, Trash2, Edit2, Scissors, Upload, FileSpreadsheet, Loader2, Eye } from 'lucide-react';
import * as XLSX from 'xlsx';
import { v4 as uuidv4 } from 'uuid';

export const CustomerList: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadData = async () => {
        setLoading(true);
        const data = await getAllCustomersApi();

if (!Array.isArray(data)) {
  setCustomers([]);
  setFilteredCustomers([]);
  setLoading(false);
  return;
}

// 🔑 normalize JSON fields here (VERY IMPORTANT)
const normalized = data.map(c => ({
  ...c,
  shirt: typeof c.shirt === 'string' ? JSON.parse(c.shirt) : c.shirt,
  trouser: typeof c.trouser === 'string' ? JSON.parse(c.trouser) : c.trouser,
  bodyStats:
    typeof c.bodyStats === 'string'
      ? JSON.parse(c.bodyStats)
      : c.bodyStats
}));

setCustomers(normalized);
setFilteredCustomers(normalized);
setLoading(false);


    };
    loadData();
  }, []);

  useEffect(() => {
    if (!query) {
      setFilteredCustomers(customers);
    } else {
      const lower = query.toLowerCase();
      setFilteredCustomers(customers.filter(c => 
        c.name.toLowerCase().includes(lower) || 
        c.phone.includes(lower)
      ));
    }
  }, [query, customers]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent link click
    if (window.confirm('Are you sure you want to delete this customer?')) {
      await deleteCustomerApi(id);
      // Refresh list
      const data = await getAllCustomersApi();
      setCustomers(data.sort((a, b) => a.name.localeCompare(b.name)));
    }
  };

  // --- EXCEL IMPORT LOGIC ---
  const handleDownloadTemplate = () => {
    const template = [
      {
        "Name": "John Doe",
        "Phone": "03001234567",
        "Address": "Lahore",
        "Fitting": "Regular",
        "Fabric": "Cotton",
        "Shirt_Shoulder": "18",
        "Shirt_Chest": "40",
        "Shirt_Length": "38",
        "Shirt_Sleeve": "24",
        "Shirt_Neck": "16",
        "Trouser_Waist": "34",
        "Trouser_Length": "40",
        "Trouser_Inseam": "30",
        "Notes": "Example customer"
      }
    ];
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, "SastaDarzi_Import_Template.xlsx");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);
        
        processImportedData(data);
      } catch (error) {
        console.error("Import Error", error);
        alert("Failed to read file. Please ensure it is a valid Excel or CSV file.");
      }
    };
    reader.readAsBinaryString(file);
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processImportedData = async (data: any[]) => {
    let importedCount = 0;
    setLoading(true);

    // Process sequentially to avoid overwhelming server
    for (const row of data) {
      if (!row.Name || !row.Phone) continue;

      const newCustomer: Customer = {
        id: uuidv4(),
        name: row.Name,
        phone: String(row.Phone),
        address: row.Address || '',
        fittingPreference: row.Fitting || 'Regular',
        notes: row.Notes || '',
        shirt: {
          shoulder: String(row.Shirt_Shoulder || ''),
          chest: String(row.Shirt_Chest || ''),
          waist: String(row.Shirt_Waist || ''),
          hip: String(row.Shirt_Hip || ''),
          lengthFront: String(row.Shirt_Length || ''),
          lengthBack: String(row.Shirt_Length_Back || ''),
          daman: String(row.Shirt_Daman || ''),
          armhole: String(row.Shirt_Armhole || ''),
          sleeveLength: String(row.Shirt_Sleeve || ''),
          bicep: String(row.Shirt_Bicep || ''),
          cuffWidth: String(row.Shirt_Cuff || ''),
          neckWidth: String(row.Shirt_Neck || ''),
          neckDepthFront: '',
          neckDepthBack: '',
          slitLength: '',
          bustPoint: '',
          bustPointToBustPoint: '',
          fabricType: row.Fabric || 'Cotton',
          notes: '',
          neckStyle: 'Round',
          neckSlit: false,
          neckLoopButton: false,
          neckOverlap: false,
          sleeveStyle: 'Straight',
          sleeveFull: false,
          damanStyle: 'Straight',
          damanPlates: false,
          damanLace: false,
          chakDesign: 'Simple',
          laceNote: '',
          pipingNote: '',
          pintexNote: '',
          tasselsNote: ''
        },
        trouser: {
          waist: String(row.Trouser_Waist || ''),
          hip: String(row.Trouser_Hip || ''),
          thigh: String(row.Trouser_Thigh || ''),
          knee: '',
          calf: '',
          length: String(row.Trouser_Length || ''),
          inseam: String(row.Trouser_Inseam || ''),
          crotchDepth: '',
          ankleOpening: String(row.Trouser_Ankle || ''),
          ghera: '',
          pauncha: '',
          beltWidth: '',
          trouserPlates: false,
          paunchaLace: false,
          style: 'Simple',
          notes: ''
        },
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      
      await saveCustomerApi(newCustomer);
      importedCount++;
    }

    if (importedCount > 0) {
      alert(`Successfully imported ${importedCount} customers!`);
      // Refresh list
      const updated = await getAllCustomersApi();
      setCustomers(updated.sort((a, b) => a.name.localeCompare(b.name)));
    } else {
      alert("No valid records found in file. Please check the template.");
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar with Import Actions */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
             <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Client List</h2>
             {!loading && <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-3 py-1 rounded-full border border-yellow-200 shadow-sm">{filteredCustomers.length}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
             <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".xlsx, .xls, .csv"
                className="hidden"
             />
             <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg transition-colors shadow-sm"
             >
                <Upload className="w-4 h-4" /> Import Excel
             </button>
             <button 
                onClick={handleDownloadTemplate}
                className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors border border-slate-200"
             >
                <FileSpreadsheet className="w-4 h-4" /> Get Template
             </button>
          </div>
      </div>

      {/* Search Bar */}
      <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-slate-400" />
            </div>
            <input
                type="text"
                placeholder="Search name or phone..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl leading-5 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 sm:text-sm shadow-sm text-black transition-shadow hover:shadow-md"
            />
      </div>

      {loading ? (
          <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-yellow-600" />
          </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-20 md:pb-0">
        {filteredCustomers.length > 0 ? (
          filteredCustomers.map(customer => (
            <div key={customer.id} className="flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-lg hover:border-yellow-400 transition-all group h-full">
              <div className="p-5 flex-1">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">{customer.name}</h3>
                    <div className="flex items-center gap-2 mt-2 text-slate-500">
                      <Phone className="w-3.5 h-3.5" />
                      <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">{customer.phone}</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-1">
                     <Link 
                        to={`/customers/${customer.id}/view`}
                         className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                    >
                        <Eye className="w-4 h-4" />
                    </Link>
                    <Link 
                         to={`/customers/${customer.id}/edit`}
                            className="p-2 text-slate-400 hover:text-yellow-600 hover:bg-yellow-50 rounded-lg"
                    >
                        <Edit2 className="w-4 h-4" />
                    </Link>
                    <button 
                        onClick={(e) => handleDelete(customer.id, e)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                    <span className="text-[10px] font-bold uppercase text-white bg-slate-800 px-2 py-1 rounded shadow-sm">{customer.fittingPreference || 'Regular'}</span>
                    {customer.address && (
                        <div className="flex items-center gap-1 text-slate-500 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                            <MapPin className="w-3 h-3" />
                            <span className="text-[10px] truncate max-w-[150px]">{customer.address}</span>
                        </div>
                    )}
                </div>
              </div>
              <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs text-slate-600">
                    <div>
                        <span className="block text-[10px] uppercase text-slate-400 font-bold mb-0.5">Fabric</span>
                        <span className="font-bold text-slate-800">{customer.shirt?.fabricType || '-'}</span>
                    </div>
                    <div>
                        <span className="block text-[10px] uppercase text-slate-400 font-bold mb-0.5">Chest</span>
                        <span className="font-mono text-slate-800">{customer.shirt?.chest || '-'}</span>
                    </div>
                    <div className="text-right">
                         <span className="block text-[10px] uppercase text-slate-400 font-bold mb-0.5">Updated</span>
                        <span className="font-medium text-slate-800">
    {customer.updatedAt
      ? new Date(customer.updatedAt).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        })
      : '-'}
  </span>
                    </div>
                </div>
            </div>
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center py-20 text-center bg-white rounded-2xl border border-dashed border-slate-300">
            <div className="bg-slate-100 p-6 rounded-full mb-4 border border-slate-200">
                <Scissors className="w-10 h-10 text-slate-400" />
            </div>
            <h3 className="text-slate-900 font-bold text-lg">No clients found</h3>
            <p className="text-slate-500 text-sm mt-2 max-w-[250px]">Try importing an Excel file or add a new customer.</p>
          </div>
        )}
      </div>
      )}
    </div>
  );
};
