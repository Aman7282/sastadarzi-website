import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { UserOrderService } from '../../services/userOrderService';
import { SavedMeasurementsService } from '../../services/savedMeasurementsService';
import { DesignService } from '../../services/designService';
import type { Order, SavedMeasurementSet, Design, OrderCategory, NeckStyle, SleeveStyle, DamanStyle, TrouserStyle } from '../../types';
import { Ruler, Scissors, Palette, CheckCircle, ArrowRight, ArrowLeft, Loader2, Info, ChevronRight } from 'lucide-react';

const NECK_STYLES: NeckStyle[] = ['Round', 'V-Neck', 'Ban/Collar', 'Boat', 'Square', 'Sweetheart', 'Halter', 'Keyhole', 'High Neck'];
const SLEEVE_STYLES: SleeveStyle[] = ['Straight', 'Bell', 'Cuff', 'Half', 'Slit', 'Button', 'Cape', 'Frilled/Ruffle'];
const DAMAN_STYLES: DamanStyle[] = ['Straight', 'Round'];
const TROUSER_STYLES: TrouserStyle[] = ['Straight Cut', 'Churidar', 'Patiala', 'Trouser/Pant', 'Palazzo', 'Bootcut', 'Bell Bottom', 'Cigarette', 'Tapered', 'Dhoti', 'Sharara', 'Gharara', 'Simple'];

export const UserOrderCreate: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const orderId = searchParams.get('id');

    const [loading, setLoading] = useState(true);
    const [order, setOrder] = useState<Order | null>(null);
    const [measurements, setMeasurements] = useState<SavedMeasurementSet[]>([]);
    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form States
    const [selectedMeasurementId, setSelectedMeasurementId] = useState<string>('');
    const [category, setCategory] = useState<OrderCategory>('Stitching');
    const [dressType, setDressType] = useState('');

    // Customer Information
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');

    // Fabric & Material Options
    const [fabricSource, setFabricSource] = useState<'customer' | 'shop'>('customer'); // customer has fabric or shop arranges
    const [fabricDetails, setFabricDetails] = useState('');
    const [requiresLace, setRequiresLace] = useState(false);
    const [laceDetails, setLaceDetails] = useState('');
    const [requiresPiping, setRequiresPiping] = useState(false);
    const [pipingDetails, setPipingDetails] = useState('');

    const [designNotes, setDesignNotes] = useState({
        neckStyle: 'Round' as NeckStyle,
        neckSlit: false,
        neckLoopButton: false,
        neckOverlap: false,
        sleeveStyle: 'Straight' as SleeveStyle,
        sleeveFull: true,
        damanStyle: 'Straight' as DamanStyle,
        damanPlates: false,
        damanLace: false,
        trouserStyle: 'Simple' as TrouserStyle,
        trouserPlates: false,
        paunchaLace: false,
        laceNote: '',
        pipingNote: '',
        pintexNote: '',
        tasselsNote: '',
        description: '',
        colorPreference: ''
    });

    const [quantity, setQuantity] = useState(1);
    const [dueDate, setDueDate] = useState('');
    const [deliveryMethod, setDeliveryMethod] = useState<'Visit' | 'Pickup' | 'Delivery'>('Visit');

    useEffect(() => {
        if (!orderId) {
            navigate('/user/designs');
            return;
        }
        loadData();
    }, [orderId]);

    const loadData = async () => {
        try {
            const [orderData, measurementsData] = await Promise.all([
                UserOrderService.getOrderDetail(orderId!),
                SavedMeasurementsService.getAll()
            ]);

            setOrder(orderData);
            setMeasurements(measurementsData);

            // Set defaults from order
            if (orderData.category) setCategory(orderData.category);
            if (orderData.dressType) setDressType(orderData.dressType);

            // Auto-populate customer info from order or session
            if (orderData.customerName) setCustomerName(orderData.customerName);

            // Auto-populate dress description from design
            if (orderData.designSnapshot?.title) {
                setDressType(orderData.designSnapshot.title);
            }

            const defaultM = measurementsData.find(m => m.isDefault);
            if (defaultM) setSelectedMeasurementId(defaultM.id);

        } catch (err) {
            console.error('Failed to load order data:', err);
            alert('Failed to load order session. Please try again.');
            navigate('/user/designs');
        } finally {
            setLoading(false);
        }
    };

    const handleNextStep = async () => {
        if (step === 1 && !selectedMeasurementId) {
            alert('Please select a measurement set');
            return;
        }

        // Save progress to draft
        try {
            await UserOrderService.update(orderId!, {
                measurementId: selectedMeasurementId,
                category,
                dressType,
                description: designNotes.description
            });
            setStep(step + 1);
        } catch (err) {
            alert('Failed to save progress');
        }
    };

    const handleFinalize = async () => {
        setIsSubmitting(true);
        try {
            // Prepare comprehensive order description
            let fullDescription = designNotes.description;

            // Add fabric information
            if (fabricSource === 'shop') {
                fullDescription += `\n\n🧵 FABRIC: Shop to arrange. ${fabricDetails}`;
            } else {
                fullDescription += `\n\n🧵 FABRIC: Customer will provide. ${fabricDetails}`;
            }

            // Add lace requirements
            if (requiresLace) {
                fullDescription += `\n🎀 LACE: Required. ${laceDetails}`;
            }

            // Add piping requirements
            if (requiresPiping) {
                fullDescription += `\n📏 PIPING: Required. ${pipingDetails}`;
            }

            // Add customer contact info
            if (customerPhone) {
                fullDescription += `\n\n📞 Contact: ${customerPhone}`;
            }
            if (customerAddress) {
                fullDescription += `\n📍 Address: ${customerAddress}`;
            }

            fullDescription += `\n📦 Quantity: ${quantity} Suits`;
            if (dueDate) fullDescription += `\n📅 Due Date: ${dueDate}`;
            fullDescription += `\n🚚 Delivery Method: ${deliveryMethod}`;

            // Update with all details and set status to Pending
            await UserOrderService.update(orderId!, {
                status: 'Pending',
                measurementId: selectedMeasurementId,
                category,
                customerName,
                dressType,
                description: fullDescription,
                dueDate: dueDate,
                qty: quantity,
                designSnapshot: {
                    ...designNotes,
                    fabricSource,
                    fabricDetails,
                    requiresLace,
                    laceDetails,
                    requiresPiping,
                    pipingDetails,
                    chakDesign: '', // Placeholder if needed
                    paunchaLace: designNotes.paunchaLace,
                    trouserPlates: designNotes.trouserPlates,
                    notes: fullDescription
                } as any
            });

            alert('Order placed successfully!');
            navigate('/user/orders');
        } catch (err) {
            alert('Failed to finalize order');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return (
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
            <Loader2 className="w-12 h-12 text-yellow-500 animate-spin mb-4" />
            <p className="text-gray-600 font-medium">Setting up your order flow...</p>
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            {/* Multi-step Header */}
            <div className="flex items-center justify-between mb-10 overflow-x-auto pb-4 scrollbar-hide">
                <StepIndicator current={step} step={1} title="Measurements" icon={<Ruler size={18} />} />
                <div className="h-px bg-gray-200 flex-1 mx-4 min-w-[20px]" />
                <StepIndicator current={step} step={2} title="Customization" icon={<Scissors size={18} />} />
                <div className="h-px bg-gray-200 flex-1 mx-4 min-w-[20px]" />
                <StepIndicator current={step} step={3} title="Confirmation" icon={<CheckCircle size={18} />} />
            </div>

            {/* Step Content */}
            <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 overflow-hidden">
                {step === 1 && (
                    <div className="p-8">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-3 bg-yellow-100 text-yellow-600 rounded-2xl">
                                <Ruler size={24} />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900">Choose Measurements</h2>
                                <p className="text-gray-500">Pick a saved measurement set for your order</p>
                            </div>
                        </div>

                        <div className="grid gap-4 mb-8">
                            {measurements.length === 0 ? (
                                <div className="text-center py-10 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                                    <p className="text-gray-500 mb-4">No saved measurements found</p>
                                    <button
                                        onClick={() => navigate('/user/measurements/new')}
                                        className="bg-black text-white px-6 py-2 rounded-xl font-bold hover:bg-gray-800 transition"
                                    >
                                        Create NewSet
                                    </button>
                                </div>
                            ) : (
                                measurements.map(m => (
                                    <button
                                        key={m.id}
                                        onClick={() => setSelectedMeasurementId(m.id)}
                                        className={`flex items-center justify-between p-5 rounded-2xl border-2 transition text-left ${selectedMeasurementId === m.id
                                            ? 'border-yellow-500 bg-yellow-50/50 ring-4 ring-yellow-500/10'
                                            : 'border-gray-100 hover:border-gray-300 bg-white'
                                            }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`p-3 rounded-xl ${selectedMeasurementId === m.id ? 'bg-yellow-500 text-white' : 'bg-gray-100 text-gray-500'}`}>
                                                <Ruler size={20} />
                                            </div>
                                            <div>
                                                <div className="font-bold text-gray-900">{m.label}</div>
                                                <div className="text-xs text-gray-500 font-medium uppercase tracking-wider">
                                                    Shirt: {m.shirt.shoulder}" • Trouser: {m.trouser.length}"
                                                </div>
                                            </div>
                                        </div>
                                        {m.isDefault && (
                                            <span className="text-[10px] font-black bg-black text-white px-2 py-1 rounded-md uppercase tracking-tighter">Default</span>
                                        )}
                                        {selectedMeasurementId === m.id && (
                                            <CheckCircle className="text-yellow-500" size={24} />
                                        )}
                                    </button>
                                ))
                            )}
                        </div>

                        <div className="flex justify-between items-center">
                            <button
                                onClick={() => navigate('/user/designs')}
                                className="text-gray-500 font-bold hover:text-black transition flex items-center gap-2"
                            >
                                <ArrowLeft size={20} /> Cancel
                            </button>
                            <button
                                onClick={handleNextStep}
                                className="bg-black text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-2 hover:bg-gray-800 transition shadow-lg shadow-black/10"
                            >
                                Next Step <ArrowRight size={20} />
                            </button>
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="p-8">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="p-3 bg-purple-100 text-purple-600 rounded-2xl">
                                <Scissors size={24} />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900">Order Details</h2>
                                <p className="text-gray-500">Complete your order information and design preferences</p>
                            </div>
                        </div>

                        <div className="space-y-8">
                            {/* Customer Information Section */}
                            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-3xl border-2 border-blue-100">
                                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <Info size={20} className="text-blue-600" />
                                    Customer Information
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-600 mb-2">Full Name *</label>
                                        <input
                                            type="text"
                                            value={customerName}
                                            onChange={e => setCustomerName(e.target.value)}
                                            placeholder="Enter your name"
                                            className="w-full p-4 border-2 border-blue-100 rounded-xl focus:border-blue-500 focus:outline-none bg-white font-medium"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-600 mb-2">Phone Number</label>
                                        <input
                                            type="tel"
                                            value={customerPhone}
                                            onChange={e => setCustomerPhone(e.target.value)}
                                            placeholder="+92 300 1234567"
                                            className="w-full p-4 border-2 border-blue-100 rounded-xl focus:border-blue-500 focus:outline-none bg-white font-medium"
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-bold text-gray-600 mb-2">Delivery Address</label>
                                        <input
                                            type="text"
                                            value={customerAddress}
                                            onChange={e => setCustomerAddress(e.target.value)}
                                            placeholder="Enter delivery address (optional)"
                                            className="w-full p-4 border-2 border-blue-100 rounded-xl focus:border-blue-500 focus:outline-none bg-white font-medium"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Dress Description Section */}
                            <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-3xl border-2 border-purple-100">
                                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <Palette size={20} className="text-purple-600" />
                                    Dress Description
                                </h3>
                                <div>
                                    <label className="block text-sm font-bold text-gray-600 mb-2">Dress Type</label>
                                    <input
                                        type="text"
                                        value={dressType}
                                        onChange={e => setDressType(e.target.value)}
                                        placeholder="e.g., Bridal Lehenga, Casual Kurta"
                                        className="w-full p-4 border-2 border-purple-100 rounded-xl focus:border-purple-500 focus:outline-none bg-white font-medium"
                                    />
                                    <p className="text-xs text-gray-500 mt-2">Auto-filled from selected design. You can modify if needed.</p>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-600 mb-2">Quantity (Suits)</label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={quantity}
                                            onChange={e => setQuantity(Number(e.target.value) || 1)}
                                            className="w-full p-4 border-2 border-purple-100 rounded-xl focus:border-purple-500 focus:outline-none bg-white font-medium"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-600 mb-2">When do you need it?</label>
                                        <input
                                            type="date"
                                            value={dueDate}
                                            onChange={e => setDueDate(e.target.value)}
                                            min={new Date().toISOString().split('T')[0]}
                                            className="w-full p-4 border-2 border-purple-100 rounded-xl focus:border-purple-500 focus:outline-none bg-white font-medium"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-600 mb-2">Delivery Method</label>
                                        <select
                                            value={deliveryMethod}
                                            onChange={e => setDeliveryMethod(e.target.value as any)}
                                            className="w-full p-4 border-2 border-purple-100 rounded-xl focus:border-purple-500 focus:outline-none bg-white font-medium"
                                        >
                                            <option value="Visit">I will visit the shop</option>
                                            <option value="Pickup">Shop will pick up</option>
                                            <option value="Delivery">Home Delivery</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Fabric Options Section */}
                            <div className="bg-gradient-to-br from-yellow-50 to-orange-50 p-6 rounded-3xl border-2 border-yellow-100">
                                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    🧵 Fabric Arrangement
                                </h3>
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <button
                                            onClick={() => setFabricSource('customer')}
                                            className={`p-5 rounded-2xl border-2 transition-all ${fabricSource === 'customer'
                                                ? 'border-yellow-500 bg-yellow-50 ring-4 ring-yellow-500/20'
                                                : 'border-gray-200 bg-white hover:border-gray-300'
                                                }`}
                                        >
                                            <div className="text-center">
                                                <div className="text-2xl mb-2">👜</div>
                                                <div className="font-bold text-gray-900">I Have Fabric</div>
                                                <div className="text-xs text-gray-500 mt-1">Customer will provide</div>
                                            </div>
                                        </button>
                                        <button
                                            onClick={() => setFabricSource('shop')}
                                            className={`p-5 rounded-2xl border-2 transition-all ${fabricSource === 'shop'
                                                ? 'border-yellow-500 bg-yellow-50 ring-4 ring-yellow-500/20'
                                                : 'border-gray-200 bg-white hover:border-gray-300'
                                                }`}
                                        >
                                            <div className="text-center">
                                                <div className="text-2xl mb-2">🏪</div>
                                                <div className="font-bold text-gray-900">Shop Arranges</div>
                                                <div className="text-xs text-gray-500 mt-1">We will provide fabric</div>
                                            </div>
                                        </button>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-600 mb-2">
                                            Fabric Details {fabricSource === 'shop' && '(Type/Color/Preference)'}
                                        </label>
                                        <textarea
                                            value={fabricDetails}
                                            onChange={e => setFabricDetails(e.target.value)}
                                            placeholder={
                                                fabricSource === 'customer'
                                                    ? 'Describe the fabric you will bring (e.g., Red silk, 3 meters)'
                                                    : 'Specify fabric preference (e.g., Cotton, Lawn, Silk - Red color)'
                                            }
                                            className="w-full h-24 p-4 border-2 border-yellow-100 rounded-xl focus:border-yellow-500 focus:outline-none bg-white"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Lace & Embellishments Section */}
                            <div className="bg-gradient-to-br from-pink-50 to-rose-50 p-6 rounded-3xl border-2 border-pink-100">
                                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    🎀 Lace & Embellishments
                                </h3>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between p-4 bg-white rounded-xl border-2 border-pink-100">
                                        <div>
                                            <div className="font-bold text-gray-900">Lace Required</div>
                                            <div className="text-xs text-gray-500">Add decorative lace to the dress</div>
                                        </div>
                                        <button
                                            onClick={() => setRequiresLace(!requiresLace)}
                                            className={`w-14 h-7 rounded-full transition-colors relative ${requiresLace ? 'bg-pink-500' : 'bg-gray-200'
                                                }`}
                                        >
                                            <div
                                                className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${requiresLace ? 'right-1' : 'left-1'
                                                    }`}
                                            />
                                        </button>
                                    </div>
                                    {requiresLace && (
                                        <div>
                                            <label className="block text-sm font-bold text-gray-600 mb-2">Lace Details</label>
                                            <input
                                                type="text"
                                                value={laceDetails}
                                                onChange={e => setLaceDetails(e.target.value)}
                                                placeholder="e.g., Golden lace on sleeves and daman"
                                                className="w-full p-4 border-2 border-pink-100 rounded-xl focus:border-pink-500 focus:outline-none bg-white"
                                            />
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between p-4 bg-white rounded-xl border-2 border-pink-100">
                                        <div>
                                            <div className="font-bold text-gray-900">Piping Required</div>
                                            <div className="text-xs text-gray-500">Add piping for elegant finish</div>
                                        </div>
                                        <button
                                            onClick={() => setRequiresPiping(!requiresPiping)}
                                            className={`w-14 h-7 rounded-full transition-colors relative ${requiresPiping ? 'bg-pink-500' : 'bg-gray-200'
                                                }`}
                                        >
                                            <div
                                                className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${requiresPiping ? 'right-1' : 'left-1'
                                                    }`}
                                            />
                                        </button>
                                    </div>
                                    {requiresPiping && (
                                        <div>
                                            <label className="block text-sm font-bold text-gray-600 mb-2">Piping Details</label>
                                            <input
                                                type="text"
                                                value={pipingDetails}
                                                onChange={e => setPipingDetails(e.target.value)}
                                                placeholder="e.g., Matching color piping on neckline"
                                                className="w-full p-4 border-2 border-pink-100 rounded-xl focus:border-pink-500 focus:outline-none bg-white"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Design Customization Section */}
                            <div className="bg-gray-50 p-6 rounded-3xl border-2 border-gray-100">
                                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <Scissors size={20} className="text-gray-600" />
                                    Design Customization
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Stylings */}
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest mb-3">Neck Style</label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {NECK_STYLES.slice(0, 4).map(style => (
                                                    <button
                                                        key={style}
                                                        onClick={() => setDesignNotes(prev => ({ ...prev, neckStyle: style }))}
                                                        className={`py-2 px-3 rounded-xl border-2 text-sm font-bold transition ${designNotes.neckStyle === style
                                                            ? 'border-purple-500 bg-purple-50 text-purple-700'
                                                            : 'border-gray-100 hover:border-gray-200'
                                                            }`}
                                                    >
                                                        {style}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest mb-3">Sleeve Style</label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {SLEEVE_STYLES.slice(0, 4).map(style => (
                                                    <button
                                                        key={style}
                                                        onClick={() => setDesignNotes(prev => ({ ...prev, sleeveStyle: style }))}
                                                        className={`py-2 px-3 rounded-xl border-2 text-sm font-bold transition ${designNotes.sleeveStyle === style
                                                            ? 'border-purple-500 bg-purple-50 text-purple-700'
                                                            : 'border-gray-100 hover:border-gray-200'
                                                            }`}
                                                    >
                                                        {style}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="p-4 bg-white rounded-2xl border border-gray-100">
                                            <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2 text-sm">
                                                <Info size={14} className="text-purple-500" /> Quick Options
                                            </h4>
                                            <div className="grid grid-cols-1 gap-2">
                                                <ToggleOption
                                                    label="Full Sleeves"
                                                    active={designNotes.sleeveFull}
                                                    onClick={() => setDesignNotes(prev => ({ ...prev, sleeveFull: !prev.sleeveFull }))}
                                                />
                                                <ToggleOption
                                                    label="Neck Slit"
                                                    active={designNotes.neckSlit}
                                                    onClick={() => setDesignNotes(prev => ({ ...prev, neckSlit: !prev.neckSlit }))}
                                                />
                                                <ToggleOption
                                                    label="Daman Round"
                                                    active={designNotes.damanStyle === 'Round'}
                                                    onClick={() =>
                                                        setDesignNotes(prev => ({
                                                            ...prev,
                                                            damanStyle: prev.damanStyle === 'Round' ? 'Straight' : 'Round'
                                                        }))
                                                    }
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Notes */}
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest mb-3">
                                                Additional Notes
                                            </label>
                                            <textarea
                                                value={designNotes.description}
                                                onChange={e => setDesignNotes(prev => ({ ...prev, description: e.target.value }))}
                                                placeholder="Any specific instructions for the tailor..."
                                                className="w-full h-40 p-4 border-2 border-gray-100 rounded-2xl focus:border-purple-500 focus:outline-none bg-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest mb-3">
                                                Color/Fabric Preference
                                            </label>
                                            <input
                                                type="text"
                                                value={designNotes.colorPreference}
                                                onChange={e => setDesignNotes(prev => ({ ...prev, colorPreference: e.target.value }))}
                                                placeholder="e.g. Navy Blue Cotton"
                                                className="w-full p-4 border-2 border-gray-100 rounded-2xl focus:border-purple-500 focus:outline-none bg-white"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-between items-center pt-6 mt-6 border-t border-gray-50">
                            <button
                                onClick={() => setStep(1)}
                                className="text-gray-500 font-bold hover:text-black transition flex items-center gap-2"
                            >
                                <ArrowLeft size={20} /> Back
                            </button>
                            <button
                                onClick={handleNextStep}
                                className="bg-black text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-2 hover:bg-gray-800 transition shadow-lg shadow-black/10"
                            >
                                Review Order <ArrowRight size={20} />
                            </button>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="p-8">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="p-3 bg-green-100 text-green-600 rounded-2xl">
                                <CheckCircle size={24} />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900">Review & Confirm</h2>
                                <p className="text-gray-500">Please review your order details before final confirmation</p>
                            </div>
                        </div>

                            <div className="space-y-6 mb-10">
                                {/* Order Basics & Customer Info */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Order Details Summary */}
                                    <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-3xl border-2 border-purple-100">
                                        <h4 className="text-sm font-black text-purple-600 uppercase tracking-tighter mb-4 flex items-center gap-2">
                                            📦 Order Details
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <div className="text-xs text-gray-500 font-bold">Quantity</div>
                                                <div className="font-bold text-gray-900">{quantity} Suit(s)</div>
                                            </div>
                                            <div>
                                                <div className="text-xs text-gray-500 font-bold">Due Date</div>
                                                <div className="font-bold text-gray-900">{dueDate || 'Not specified'}</div>
                                            </div>
                                            <div className="md:col-span-2">
                                                <div className="text-xs text-gray-500 font-bold">Delivery Method</div>
                                                <div className="font-bold text-gray-900">{deliveryMethod}</div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Customer Information Summary */}
                                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-3xl border-2 border-blue-100">
                                        <h4 className="text-sm font-black text-blue-600 uppercase tracking-tighter mb-4 flex items-center gap-2">
                                            👤 Customer Information
                                        </h4>
                                        <div className="grid grid-cols-1 gap-4 text-sm">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <div className="text-xs text-gray-500 font-bold">Name</div>
                                                    <div className="font-bold text-gray-900">{customerName || 'Not provided'}</div>
                                                </div>
                                                <div>
                                                    <div className="text-xs text-gray-500 font-bold">Phone</div>
                                                    <div className="font-bold text-gray-900">{customerPhone || 'Not provided'}</div>
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-xs text-gray-500 font-bold">Address</div>
                                                <div className="font-bold text-gray-900">{customerAddress || 'Not provided'}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Left Column */}
                                <div className="space-y-6">
                                    <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                                        <h4 className="text-xs font-black text-gray-400 uppercase tracking-tighter mb-4">Design Reference</h4>
                                        <div className="flex gap-4 items-center">
                                            <img
                                                src={order?.designSnapshot?.imageUrl || ''}
                                                alt="Chosen design"
                                                className="w-20 h-20 rounded-xl object-cover border border-gray-200"
                                            />
                                            <div>
                                                <div className="font-bold text-lg text-gray-900">
                                                    {order?.designSnapshot?.title || dressType || 'Custom Design'}
                                                </div>
                                                <div className="text-sm text-gray-500">{order?.category}</div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                                        <h4 className="text-xs font-black text-gray-400 uppercase tracking-tighter mb-4">Measurement Set</h4>
                                        <div className="flex items-center gap-3">
                                            <div className="p-3 bg-white rounded-xl text-yellow-500 border border-gray-100 shadow-sm">
                                                <Ruler size={20} />
                                            </div>
                                            <div className="font-bold text-gray-800">
                                                {measurements.find(m => m.id === selectedMeasurementId)?.label || 'Selected Measurement'}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Fabric & Material Summary */}
                                    <div className="bg-gradient-to-br from-yellow-50 to-orange-50 p-6 rounded-3xl border-2 border-yellow-100">
                                        <h4 className="text-sm font-black text-yellow-700 uppercase tracking-tighter mb-4 flex items-center gap-2">
                                            🧵 Fabric Arrangement
                                        </h4>
                                        <div className="space-y-3">
                                            <div className="flex items-center gap-3 bg-white p-3 rounded-xl">
                                                <div className="text-2xl">{fabricSource === 'customer' ? '👜' : '🏪'}</div>
                                                <div>
                                                    <div className="font-bold text-gray-900">
                                                        {fabricSource === 'customer' ? 'Customer Provides' : 'Shop Arranges'}
                                                    </div>
                                                    <div className="text-xs text-gray-600">{fabricDetails || 'No details provided'}</div>
                                                </div>
                                            </div>
                                            {requiresLace && (
                                                <div className="flex items-center gap-3 bg-white p-3 rounded-xl">
                                                    <div className="text-xl">🎀</div>
                                                    <div>
                                                        <div className="font-bold text-gray-900">Lace Required</div>
                                                        <div className="text-xs text-gray-600">{laceDetails || 'Details to be finalized'}</div>
                                                    </div>
                                                </div>
                                            )}
                                            {requiresPiping && (
                                                <div className="flex items-center gap-3 bg-white p-3 rounded-xl">
                                                    <div className="text-xl">📏</div>
                                                    <div>
                                                        <div className="font-bold text-gray-900">Piping Required</div>
                                                        <div className="text-xs text-gray-600">{pipingDetails || 'Details to be finalized'}</div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Right Column - Design Summary */}
                                <div className="bg-black text-white p-8 rounded-3xl shadow-xl shadow-black/20">
                                    <h4 className="text-xs font-black text-gray-500 uppercase tracking-tighter mb-6">Design Summary</h4>
                                    <div className="space-y-4">
                                        <SummaryItem label="Neck Style" value={designNotes.neckStyle} />
                                        <SummaryItem
                                            label="Sleeve Style"
                                            value={`${designNotes.sleeveStyle} ${designNotes.sleeveFull ? '(Full)' : '(Half)'}`}
                                        />
                                        <SummaryItem label="Daman Style" value={designNotes.damanStyle} />
                                        {designNotes.neckSlit && <SummaryItem label="Neck Slit" value="Yes" />}
                                        {designNotes.colorPreference && (
                                            <SummaryItem label="Color Preference" value={designNotes.colorPreference} />
                                        )}
                                        {designNotes.description && (
                                            <div className="pt-4 mt-4 border-t border-gray-800">
                                                <div className="text-xs font-bold text-gray-500 uppercase tracking-tighter mb-2">
                                                    Additional Notes
                                                </div>
                                                <div className="text-sm text-gray-300 leading-relaxed">{designNotes.description}</div>
                                            </div>
                                        )}
                                        <div className="pt-6 mt-6 border-t border-gray-800">
                                            <div className="flex justify-between items-center text-yellow-400">
                                                <span className="font-bold">Total Estimate</span>
                                                <span className="text-2xl font-black">Rs. ---</span>
                                            </div>
                                            <p className="text-[10px] text-gray-500 mt-2 font-medium">
                                                Final price will be confirmed by management after reviewing fabric and requirements.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-between items-center pt-6 border-t border-gray-50">
                            <button
                                onClick={() => setStep(2)}
                                className="text-gray-500 font-bold hover:text-black transition flex items-center gap-2"
                            >
                                <ArrowLeft size={20} /> Back
                            </button>
                            <button
                                onClick={handleFinalize}
                                disabled={isSubmitting}
                                className="bg-gradient-to-r from-green-600 to-green-700 text-white px-10 py-4 rounded-2xl font-bold flex items-center gap-2 hover:shadow-lg hover:scale-[1.02] transition-all disabled:opacity-50"
                            >
                                {isSubmitting ? 'Placing Order...' : 'Confirm & Place Order'} <CheckCircle size={20} />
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
        <div className={`flex items-center gap-3 transition-all duration-500 whitespace-nowrap ${active ? 'opacity-100' : completed ? 'opacity-80' : 'opacity-40'}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${active ? 'bg-black text-white scale-110 shadow-lg' : completed ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-500'
                }`}>
                {completed ? <CheckCircle size={20} /> : icon}
            </div>
            <div className="hidden sm:block">
                <div className="text-[10px] font-black uppercase tracking-tighter text-gray-400">Step 0{step}</div>
                <div className={`text-sm font-bold ${active ? 'text-black' : 'text-gray-500'}`}>{title}</div>
            </div>
        </div>
    );
};

const ToggleOption: React.FC<{ label: string; active: boolean; onClick: () => void }> = ({ label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`flex items-center justify-between p-3 rounded-xl border transition ${active ? 'bg-white border-purple-200 text-purple-700 shadow-sm' : 'bg-transparent border-transparent text-gray-500'
            }`}
    >
        <span className="text-sm font-bold">{label}</span>
        <div className={`w-10 h-5 rounded-full transition-colors relative ${active ? 'bg-purple-500' : 'bg-gray-200'}`}>
            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${active ? 'right-1' : 'left-1'}`} />
        </div>
    </button>
);

const SummaryItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
    <div className="flex justify-between items-start gap-4">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-tighter whitespace-nowrap">{label}</span>
        <span className="text-sm font-bold text-gray-200 text-right leading-tight">{value}</span>
    </div>
);
