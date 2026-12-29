import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SavedMeasurementsService } from '../../services/savedMeasurementsService';
import { UserOrderService } from '../../services/userOrderService';
import type { SavedMeasurementSet, NeckStyle, SleeveStyle, DamanStyle, TrouserStyle } from '../../types';
import { Ruler, Scissors, User, Calendar, CheckCircle, ArrowRight, ArrowLeft, Loader2, Plus, Upload, Image as ImageIcon } from 'lucide-react';

const NECK_STYLES: NeckStyle[] = ['Round', 'V-Neck', 'Ban/Collar', 'Boat', 'Square', 'Sweetheart', 'Halter', 'Keyhole', 'High Neck'];
const SLEEVE_STYLES: SleeveStyle[] = ['Straight', 'Bell', 'Cuff', 'Half', 'Slit', 'Button', 'Cape', 'Frilled/Ruffle'];
const DAMAN_STYLES: DamanStyle[] = ['Straight', 'Round'];

export const CustomOrderCreate: React.FC = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [measurements, setMeasurements] = useState<SavedMeasurementSet[]>([]);

    // Form data
    const [selectedMeasurementId, setSelectedMeasurementId] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [dressDescription, setDressDescription] = useState('');
    const [fabricDetails, setFabricDetails] = useState('');

    // Design reference
    const [designReferenceType, setDesignReferenceType] = useState<'upload' | 'library' | 'none'>('none');
    const [uploadedImage, setUploadedImage] = useState<string>('');
    const [selectedDesignRef, setSelectedDesignRef] = useState<any>(null);

    const [designNotes, setDesignNotes] = useState({
        neckStyle: 'Round' as NeckStyle,
        sleeveStyle: 'Straight' as SleeveStyle,
        damanStyle: 'Straight' as DamanStyle,
        additionalNotes: ''
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const measurementsData = await SavedMeasurementsService.getAll();
            setMeasurements(measurementsData);

            const defaultM = measurementsData.find(m => m.isDefault);
            if (defaultM) setSelectedMeasurementId(defaultM.id);

            // Get user info
            const userModule = await import('../../services/userAuthService');
            const user = await userModule.UserAuthService.getCurrentUser();
            if (user) {
                setCustomerName(user.userName);
            }
        } catch (err) {
            console.error('Failed to load data:', err);
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setUploadedImage(reader.result as string);
                setDesignReferenceType('upload');
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async () => {
        if (!selectedMeasurementId) {
            alert('Please select a measurement set');
            return;
        }
        if (!dueDate) {
            alert('Please select a due date');
            return;
        }

        setLoading(true);
        try {
            const orderData: any = {
                category: 'Stitching',
                dressType: dressDescription || 'Custom Order',
                customerName,
                dueDate,
                measurementId: selectedMeasurementId,
                designId: null, // Custom orders don't have a design ID
                description: `CUSTOM ORDER (Customer's Own Fabric)
                
${fabricDetails ? `Fabric Provided: ${fabricDetails}` : ''}
${designReferenceType === 'upload' && uploadedImage ? `\nDesign Reference: Image uploaded` : ''}
${designReferenceType === 'library' && selectedDesignRef ? `\nDesign Reference: ${selectedDesignRef.title}` : ''}

Design Specifications:
- Neck: ${designNotes.neckStyle}
- Sleeves: ${designNotes.sleeveStyle}
- Daman: ${designNotes.damanStyle}

${designNotes.additionalNotes ? `Additional Notes:\n${designNotes.additionalNotes}` : ''}

Contact: ${customerPhone || 'Not provided'}
Address: ${customerAddress || 'Not provided'}`,
                designSnapshot: {
                    ...designNotes,
                    fabricDetails,
                    dressDescription,
                    isCustomOrder: true,
                    designReferenceImage: uploadedImage || (selectedDesignRef?.imageUrl || ''),
                    designReferenceType
                }
            };

            await UserOrderService.create(orderData);
            alert('Custom order placed successfully!');
            navigate('/user/orders');
        } catch (err) {
            console.error('Failed to create order:', err);
            alert('Failed to place order. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-yellow-500 to-orange-500 rounded-3xl p-8 text-white mb-8 shadow-xl">
                <h1 className="text-3xl font-black mb-2">Custom Order</h1>
                <p className="text-yellow-50">You're creating an order with your own fabric & design</p>
            </div>

            {/* Progress Steps */}
            <div className="flex items-center justify-between mb-10 overflow-x-auto pb-4">
                <StepIndicator current={step} step={1} title="Measurements" icon={<Ruler size={18} />} />
                <div className="h-px bg-gray-200 flex-1 mx-4 min-w-[20px]" />
                <StepIndicator current={step} step={2} title="Details" icon={<Scissors size={18} />} />
                <div className="h-px bg-gray-200 flex-1 mx-4 min-w-[20px]" />
                <StepIndicator current={step} step={3} title="Review" icon={<CheckCircle size={18} />} />
            </div>

            {/* Step Content */}
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
                {/* STEP 1: Measurements */}
                {step === 1 && (
                    <div className="p-8">
                        <h2 className="text-2xl font-bold mb-6">Select Measurements</h2>

                        {measurements.length === 0 ? (
                            <div className="text-center py-10 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                                <p className="text-gray-500 mb-4">No saved measurements found</p>
                                <button
                                    onClick={() => navigate('/user/measurements/new')}
                                    className="bg-black text-white px-6 py-2 rounded-xl font-bold hover:bg-gray-800"
                                >
                                    <Plus className="inline w-4 h-4 mr-2" />
                                    Create Measurement Set
                                </button>
                            </div>
                        ) : (
                            <div className="grid gap-4 mb-8">
                                {measurements.map(m => (
                                    <button
                                        key={m.id}
                                        onClick={() => setSelectedMeasurementId(m.id)}
                                        className={`flex items-center justify-between p-5 rounded-2xl border-2 transition text-left ${selectedMeasurementId === m.id
                                            ? 'border-yellow-500 bg-yellow-50 ring-4 ring-yellow-500/10'
                                            : 'border-gray-100 hover:border-gray-300'
                                            }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`p-3 rounded-xl ${selectedMeasurementId === m.id ? 'bg-yellow-500 text-white' : 'bg-gray-100'}`}>
                                                <Ruler size={20} />
                                            </div>
                                            <div>
                                                <div className="font-bold text-gray-900">{m.label}</div>
                                                <div className="text-xs text-gray-500">
                                                    Shirt: {m.shirt.shoulder}" • Trouser: {m.trouser.length}"
                                                </div>
                                            </div>
                                        </div>
                                        {selectedMeasurementId === m.id && <CheckCircle className="text-yellow-500" size={24} />}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="flex justify-between">
                            <button
                                onClick={() => navigate('/user/orders/new')}
                                className="text-gray-500 font-bold hover:text-black flex items-center gap-2"
                            >
                                <ArrowLeft size={20} /> Back
                            </button>
                            <button
                                onClick={() => setStep(2)}
                                disabled={!selectedMeasurementId}
                                className="bg-black text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-2 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Next <ArrowRight size={20} />
                            </button>
                        </div>
                    </div>
                )}

                {/* STEP 2: Order Details */}
                {step === 2 && (
                    <div className="p-8">
                        <h2 className="text-2xl font-bold mb-6">Order Details</h2>

                        <div className="space-y-6">
                            {/* Customer Info */}
                            <div className="bg-blue-50 p-6 rounded-2xl border-2 border-blue-100">
                                <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <User size={20} className="text-blue-600" />
                                    Customer Information
                                </h3>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Name *</label>
                                        <input
                                            type="text"
                                            value={customerName}
                                            onChange={e => setCustomerName(e.target.value)}
                                            className="w-full p-3 border-2 border-blue-100 rounded-xl focus:border-blue-500 focus:outline-none"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Phone</label>
                                        <input
                                            type="tel"
                                            value={customerPhone}
                                            onChange={e => setCustomerPhone(e.target.value)}
                                            className="w-full p-3 border-2 border-blue-100 rounded-xl focus:border-blue-500 focus:outline-none"
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Address</label>
                                        <input
                                            type="text"
                                            value={customerAddress}
                                            onChange={e => setCustomerAddress(e.target.value)}
                                            className="w-full p-3 border-2 border-blue-100 rounded-xl focus:border-blue-500 focus:outline-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Due Date */}
                            <div className="bg-green-50 p-6 rounded-2xl border-2 border-green-100">
                                <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <Calendar size={20} className="text-green-600" />
                                    When do you need it?
                                </h3>
                                <input
                                    type="date"
                                    value={dueDate}
                                    onChange={e => setDueDate(e.target.value)}
                                    min={new Date().toISOString().split('T')[0]}
                                    className="w-full p-3 border-2 border-green-100 rounded-xl focus:border-green-500 focus:outline-none"
                                    required
                                />
                            </div>

                            {/* Design Reference Image */}
                            <div className="bg-gradient-to-br from-orange-50 to-amber-50 p-6 rounded-2xl border-2 border-orange-100">
                                <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <ImageIcon size={20} className="text-orange-600" />
                                    Design Reference Image (Optional)
                                </h3>
                                <p className="text-sm text-gray-600 mb-4">Help us understand your design by uploading an image or selecting from our library</p>

                                {/* Choice buttons */}
                                <div className="grid grid-cols-2 gap-4 mb-4">
                                    <button
                                        type="button"
                                        onClick={() => setDesignReferenceType('upload')}
                                        className={`p-4 rounded-xl border-2 transition ${designReferenceType === 'upload'
                                            ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-500/20'
                                            : 'border-gray-200 hover:border-orange-300'
                                            }`}
                                    >
                                        <Upload className="w-6 h-6 mx-auto mb-2 text-orange-600" />
                                        <div className="font-semibold text-sm">Upload Image</div>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDesignReferenceType('library');
                                            window.open('#/user/designs', '_blank');
                                        }}
                                        className={`p-4 rounded-xl border-2 transition ${designReferenceType === 'library'
                                            ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-500/20'
                                            : 'border-gray-200 hover:border-orange-300'
                                            }`}
                                    >
                                        <ImageIcon className="w-6 h-6 mx-auto mb-2 text-orange-600" />
                                        <div className="font-semibold text-sm">Select from Library</div>
                                    </button>
                                </div>

                                {/* Upload section */}
                                {designReferenceType === 'upload' && (
                                    <div className="space-y-3">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageUpload}
                                            className="w-full p-3 border-2 border-orange-100 rounded-xl focus:border-orange-500 focus:outline-none bg-white"
                                        />
                                        {uploadedImage && (
                                            <div className="relative">
                                                <img
                                                    src={uploadedImage}
                                                    alt="Design reference"
                                                    className="w-full h-48 object-cover rounded-xl border-2 border-orange-200"
                                                />
                                                <button
                                                    onClick={() => setUploadedImage('')}
                                                    className="absolute top-2 right-2 bg-red-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-red-600"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Library selection info */}
                                {designReferenceType === 'library' && (
                                    <div className="bg-white p-4 rounded-xl border border-orange-200">
                                        {selectedDesignRef ? (
                                            <div className="flex items-center gap-4">
                                                <img
                                                    src={selectedDesignRef.imageUrl}
                                                    alt={selectedDesignRef.title}
                                                    className="w-20 h-20 object-cover rounded-lg"
                                                />
                                                <div className="flex-1">
                                                    <div className="font-semibold">{selectedDesignRef.title}</div>
                                                    <div className="text-sm text-gray-500">{selectedDesignRef.category}</div>
                                                </div>
                                                <button
                                                    onClick={() => setSelectedDesignRef(null)}
                                                    className="text-red-500 hover:text-red-700 text-sm font-semibold"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="text-center py-4">
                                                <p className="text-sm text-gray-600 mb-2">Browse our library in the new tab to select a design</p>
                                                <p className="text-xs text-gray-500">Then come back and paste the design ID here:</p>
                                                <input
                                                    type="text"
                                                    placeholder="Paste design URL or just note it down"
                                                    className="mt-2 w-full p-2 border-2 border-gray-200 rounded-lg text-sm"
                                                    onChange={(e) => {
                                                        // Simple placeholder - in real implementation, you'd fetch the design
                                                        if (e.target.value) {
                                                            setSelectedDesignRef({
                                                                title: 'Selected Design',
                                                                category: 'Reference',
                                                                imageUrl: ''
                                                            });
                                                        }
                                                    }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Dress Description */}
                            <div className="bg-purple-50 p-6 rounded-2xl border-2 border-purple-100">
                                <h3 className="font-bold text-gray-900 mb-4">Dress Description</h3>
                                <input
                                    type="text"
                                    value={dressDescription}
                                    onChange={e => setDressDescription(e.target.value)}
                                    placeholder="e.g., Bridal Lehenga, Party Dress, Casual Kurta"
                                    className="w-full p-3 border-2 border-purple-100 rounded-xl focus:border-purple-500 focus:outline-none mb-4"
                                />
                                <label className="block text-sm font-bold text-gray-700 mb-2">Fabric Details</label>
                                <textarea
                                    value={fabricDetails}
                                    onChange={e => setFabricDetails(e.target.value)}
                                    placeholder="Describe the fabric you're providing (e.g., Red silk, 3 meters, with matching dupatta)"
                                    className="w-full h-24 p-3 border-2 border-purple-100 rounded-xl focus:border-purple-500 focus:outline-none"
                                />
                            </div>

                            {/* Design Specifications */}
                            <div className="bg-gray-50 p-6 rounded-2xl border-2 border-gray-100">
                                <h3 className="font-bold text-gray-900 mb-4">Design Specifications</h3>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Neck Style</label>
                                        <select
                                            value={designNotes.neckStyle}
                                            onChange={e => setDesignNotes(prev => ({ ...prev, neckStyle: e.target.value as NeckStyle }))}
                                            className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-gray-400 focus:outline-none"
                                        >
                                            {NECK_STYLES.map(style => (
                                                <option key={style} value={style}>{style}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Sleeve Style</label>
                                        <select
                                            value={designNotes.sleeveStyle}
                                            onChange={e => setDesignNotes(prev => ({ ...prev, sleeveStyle: e.target.value as SleeveStyle }))}
                                            className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-gray-400 focus:outline-none"
                                        >
                                            {SLEEVE_STYLES.map(style => (
                                                <option key={style} value={style}>{style}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Daman Style</label>
                                        <select
                                            value={designNotes.damanStyle}
                                            onChange={e => setDesignNotes(prev => ({ ...prev, damanStyle: e.target.value as DamanStyle }))}
                                            className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-gray-400 focus:outline-none"
                                        >
                                            {DAMAN_STYLES.map(style => (
                                                <option key={style} value={style}>{style}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Additional Notes</label>
                                        <textarea
                                            value={designNotes.additionalNotes}
                                            onChange={e => setDesignNotes(prev => ({ ...prev, additionalNotes: e.target.value }))}
                                            placeholder="Any special instructions..."
                                            className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-gray-400 focus:outline-none"
                                            rows={3}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-between mt-8">
                            <button
                                onClick={() => setStep(1)}
                                className="text-gray-500 font-bold hover:text-black flex items-center gap-2"
                            >
                                <ArrowLeft size={20} /> Back
                            </button>
                            <button
                                onClick={() => setStep(3)}
                                className="bg-black text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-2 hover:bg-gray-800"
                            >
                                Review Order <ArrowRight size={20} />
                            </button>
                        </div>
                    </div>
                )}

                {/* STEP 3: Review & Submit */}
                {step === 3 && (
                    <div className="p-8">
                        <h2 className="text-2xl font-bold mb-6">Review Your Order</h2>

                        <div className="space-y-6 mb-8">
                            {/* Summary Cards */}
                            <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
                                <h4 className="font-bold text-blue-900 mb-3">Customer</h4>
                                <div className="text-sm space-y-1">
                                    <p><span className="font-semibold">Name:</span> {customerName}</p>
                                    {customerPhone && <p><span className="font-semibold">Phone:</span> {customerPhone}</p>}
                                    {customerAddress && <p><span className="font-semibold">Address:</span> {customerAddress}</p>}
                                </div>
                            </div>

                            <div className="bg-green-50 p-6 rounded-2xl border border-green-100">
                                <h4 className="font-bold text-green-900 mb-3">Due Date</h4>
                                <p className="text-lg font-bold">{dueDate ? new Date(dueDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : 'Not set'}</p>
                            </div>

                            {/* Design Reference */}
                            {(uploadedImage || selectedDesignRef) && (
                                <div className="bg-orange-50 p-6 rounded-2xl border border-orange-100">
                                    <h4 className="font-bold text-orange-900 mb-3">Design Reference</h4>
                                    {uploadedImage && (
                                        <img
                                            src={uploadedImage}
                                            alt="Design reference"
                                            className="w-full max-h-64 object-contain rounded-lg border-2 border-orange-200"
                                        />
                                    )}
                                    {selectedDesignRef && !uploadedImage && (
                                        <div>
                                            <p className="text-sm font-semibold">{selectedDesignRef.title}</p>
                                            <p className="text-xs text-gray-600">{selectedDesignRef.category}</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="bg-purple-50 p-6 rounded-2xl border border-purple-100">
                                <h4 className="font-bold text-purple-900 mb-3">Order Details</h4>
                                <p className="font-semibold mb-2">{dressDescription || 'Custom Order'}</p>
                                {fabricDetails && <p className="text-sm text-gray-700 mb-3">Fabric: {fabricDetails}</p>}
                                <div className="text-sm space-y-1">
                                    <p>Neck: {designNotes.neckStyle}</p>
                                    <p>Sleeves: {designNotes.sleeveStyle}</p>
                                    <p>Daman: {designNotes.damanStyle}</p>
                                    {designNotes.additionalNotes && <p className="mt-2 italic">Notes: {designNotes.additionalNotes}</p>}
                                </div>
                            </div>

                            <div className="bg-yellow-50 p-6 rounded-2xl border border-yellow-100">
                                <h4 className="font-bold text-yellow-900 mb-3">Measurements</h4>
                                <p className="font-semibold">{measurements.find(m => m.id === selectedMeasurementId)?.label}</p>
                            </div>
                        </div>

                        <div className="flex justify-between">
                            <button
                                onClick={() => setStep(2)}
                                className="text-gray-500 font-bold hover:text-black flex items-center gap-2"
                            >
                                <ArrowLeft size={20} /> Back
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                className="bg-gradient-to-r from-green-600 to-green-700 text-white px-10 py-4 rounded-2xl font-bold flex items-center gap-2 hover:shadow-lg disabled:opacity-50"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        Placing Order...
                                    </>
                                ) : (
                                    <>
                                        Save Order
                                        <CheckCircle size={20} />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const StepIndicator: React.FC<{ current: number; step: number; title: string; icon: React.ReactNode }> = ({ current, step, title, icon }) => {
    const active = current === step;
    const completed = current > step;

    return (
        <div className={`flex items-center gap-3 transition-all whitespace-nowrap ${active ? 'opacity-100' : completed ? 'opacity-80' : 'opacity-40'}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${active ? 'bg-black text-white scale-110' : completed ? 'bg-green-500 text-white' : 'bg-gray-100'
                }`}>
                {completed ? <CheckCircle size={20} /> : icon}
            </div>
            <div className="hidden sm:block">
                <div className="text-[10px] font-black uppercase text-gray-400">Step {step}</div>
                <div className={`text-sm font-bold ${active ? 'text-black' : 'text-gray-500'}`}>{title}</div>
            </div>
        </div>
    );
};
