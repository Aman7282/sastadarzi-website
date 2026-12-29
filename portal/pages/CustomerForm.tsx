
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Customer, ShirtMeasurements, TrouserMeasurements, FittingPreference, BodyStats, NeckStyle, SleeveStyle, DamanStyle, TrouserStyle, Order, DesignSnapshot, Design } from '../types';
import {
    getCustomerApi,
    getAllCustomersApi,
    saveCustomerApi
} from "../services/customerService";

import {
    saveOrderApi
} from "../services/orderService";
import { UserAuthService } from "../services/userAuthService";
import { SavedMeasurementsService } from "../services/savedMeasurementsService";
import { DesignService } from "../services/designService";
import { generateFitAnalysis } from '../services/gemini';
import { MeasurementVisualizer } from '../components/MeasurementVisualizer';
import { Save, User, Scissors, MoveVertical, NotebookPen, Wand2, Loader2, ChevronLeft, Ruler, CheckCircle, Upload, Calculator, Image as ImageIcon, X, Palette, CheckSquare, Layers, Languages, FileText, MessageSquare, RefreshCw } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import * as XLSX from 'xlsx';

const initialShirt: ShirtMeasurements = {
    shoulder: '', chest: '', waist: '', hip: '', lengthFront: '', lengthBack: '', daman: '',
    armhole: '', sleeveLength: '', bicep: '', cuffWidth: '', neckWidth: '',
    neckDepthFront: '', neckDepthBack: '', slitLength: '', bustPoint: '',
    bustPointToBustPoint: '', fabricType: 'Cotton', notes: '',
    // Default Styles
    neckStyle: 'Round',
    neckSlit: false,
    neckLoopButton: false,
    neckOverlap: false,
    sleeveStyle: 'Straight',
    sleeveFull: true,
    damanStyle: 'Straight',
    damanPlates: false,
    damanLace: false,
    chakDesign: 'Simple',
    // Details
    laceNote: '',
    pipingNote: '',
    pintexNote: '',
    tasselsNote: ''
};

const initialTrouser: TrouserMeasurements = {
    waist: '', hip: '', thigh: '', knee: '', calf: '', length: '',
    inseam: '', crotchDepth: '', ankleOpening: '', ghera: '', pauncha: '',
    beltWidth: '', notes: '',
    style: 'Simple',
    trouserPlates: false,
    paunchaLace: false
};

const initialBodyStats: BodyStats = {
    heightFt: '',
    heightIn: '',
    weight: '',
    age: ''
};

const fabricOptions = [
    "Cotton", "Lawn", "Wash & Wear", "Linen", "Silk", "Chiffon",
    "Georgette", "Velvet", "Wool", "Khaddar", "Boski", "Other"
];

const fittingOptions: FittingPreference[] = ['Tight', 'Regular', 'Loose', 'Relax Fit'];
const neckOptions: NeckStyle[] = ['Round', 'V-Neck', 'Ban/Collar', 'Boat', 'Square', 'Sweetheart', 'Halter', 'Keyhole', 'High Neck'];
const sleeveOptions: SleeveStyle[] = ['Straight', 'Bell', 'Cuff', 'Half', 'Slit', 'Button', 'Cape', 'Frilled/Ruffle'];
const damanOptions: DamanStyle[] = ['Straight', 'Round'];
const chakOptions = ['Simple', 'Piping', 'Lace', 'Fancy'];
const trouserStyleOptions: TrouserStyle[] = [
    'Simple', 'Straight Cut', 'Churidar', 'Patiala', 'Trouser/Pant',
    'Palazzo', 'Bootcut', 'Bell Bottom', 'Cigarette', 'Tapered', 'Dhoti', 'Shalwar'
];

interface CustomerFormProps {
    mode: 'admin' | 'public';
}

// --- TRANSLATIONS ---
const translations = {
    en: {
        personalDetails: "Personal Details",
        fullName: "Full Name",
        phone: "Phone Number",
        address: "City / Address",
        fitting: "Fitting Preference",
        designStyle: "Design & Style",
        accessories: "Accessories & Finishes",
        uploadImage: "Upload Reference Image",
        shirt: "Shirt / Kameez",
        trouser: "Trouser / Shalwar",
        instructions: "Instructions for Tailor",
        generalNotes: "Private Admin Notes",
        save: "Save",
        submit: "Submit Measurement",
        autoMeasure: "AI Auto-Measure",
        heightFt: "Height (Ft)",
        heightIn: "Inches",
        weight: "Weight (kg)",
        age: "Age",
        calculate: "Calculate Measurements",

        // Placeholders
        placeholderName: "Customer Name",
        placeholderPhone: "03XX-XXXXXXX",
        placeholderAddress: "Area or City",
        placeholderLace: "Zigzag 2.5 Gaz",
        placeholderPiping: "Blue Shamoz",
        placeholderPintex: "3 lines",
        placeholderTassels: "Back neck latkan",
        placeholderInstructions: "Enter specific stitching instructions...",

        // New Comments Field
        customerComment: "Additional Comments (Optional)",
        placeholderCustomerComment: "Any special requests or details?",

        // Measurements
        shoulder: "Shoulder",
        chest: "Chest",
        waist: "Waist",
        hip: "Hip",
        lengthFront: "Length (Front)",
        lengthBack: "Length (Back)",
        damanWidth: "Daman / Ghera",
        armhole: "Armhole",
        sleeve: "Sleeve",
        bicep: "Bicep",
        cuff: "Cuff",
        neckWidth: "Neck Width",
        neckDepthF: "Neck Depth (F)",
        neckDepthB: "Neck Depth (B)",
        slit: "Chak / Slit",
        fabric: "Fabric Type",

        thigh: "Thigh",
        knee: "Knee",
        calf: "Calf",
        length: "Length",
        inseam: "Inseam",
        crotch: "Crotch",
        ankle: "Ankle / Poncha",

        // Styles
        neck: "Neck",
        daman: "Daman",
        chawk: "Chawk",
        lace: "Lace Details",
        piping: "Piping Details",
        pintex: "Pintex",
        tassels: "Tassels (Latkan)",
        trouserStyle: "Pauncha/Pajama Style",

        // Toggles
        neckSlit: "Neck Slit",
        loopBtn: "Loop Button",
        overlap: "Overlap",
        fullSleeve: "Full Sleeve",
        damanPlates: "Daman Plates",
        damanLace: "Daman Lace",
        trouserPlates: "Trouser Plates",
        paunchaLace: "Pauncha Lace"
    },
    ur: {
        personalDetails: "ذاتی تفصیلات",
        fullName: "پورا نام",
        phone: "فون نمبر",
        address: "شہر / پتہ",
        fitting: "فٹنگ کی ترجیح",
        designStyle: "ڈیزائن اور اسٹائل",
        accessories: "لوازمات اور فنشنگ",
        uploadImage: "حوالہ تصویر اپ لوڈ کریں",
        shirt: "قمیض / کرتی کی پیمائش",
        trouser: "شلوار / ٹراؤزر کی پیمائش",
        instructions: "درزی کے لیے ہدایات",
        generalNotes: "نجی ایڈمن نوٹس",
        save: "محفوظ کریں",
        submit: "پیمائش جمع کروائیں",
        autoMeasure: "خودکار پیمائش (AI)",
        heightFt: "قد (فٹ)",
        heightIn: "انچ",
        weight: "وزن (کلو)",
        age: "عمر",
        calculate: "پیمائش کا حساب لگائیں",

        // Placeholders
        placeholderName: "گاہک کا نام",
        placeholderPhone: "03XX-XXXXXXX",
        placeholderAddress: "علاقہ یا شہر",
        placeholderLace: "زگ زیگ وغیرہ",
        placeholderPiping: "نیلی شموز",
        placeholderPintex: "دامن پر 3 لائنیں",
        placeholderTassels: "گلے کے پیچھے لٹکن",
        placeholderInstructions: "...یہاں سلائی کی خاص ہدایات لکھیں",

        // New Comments Field
        customerComment: "مزید ہدایات (اختیاری)",
        placeholderCustomerComment: "کوئی خاص فرمائش یا تفصیل؟",

        // Measurements
        shoulder: "کندھا / تیرا",
        chest: "چھاتی",
        waist: "کمر",
        hip: "ہپ",
        lengthFront: "لمبائی (سامنے)",
        lengthBack: "لمبائی (پیچھے)",
        damanWidth: "دامن / گھیرا",
        armhole: "آرم ہول / کندھا",
        sleeve: "بازو",
        bicep: "ڈولہ / بائسپ",
        cuff: "کف / موری",
        neckWidth: "گلے کی چوڑائی",
        neckDepthF: "گلا (سامنے)",
        neckDepthB: "گلا (پیچھے)",
        slit: "چاک",
        fabric: "کپڑے کی قسم",

        thigh: "ران / تھائی",
        knee: "گھٹنا",
        calf: "پنڈلی",
        length: "لمبائی",
        inseam: "آسن / انسیون",
        crotch: "اسن",
        ankle: "پائنچہ / موری",

        // Styles
        neck: "گلا",
        daman: "دامن",
        chawk: "چاک",
        lace: "لیس کی تفصیل",
        piping: "پائپنگ کی تفصیل",
        pintex: "پنٹیکس",
        tassels: "لٹکن / ٹسلز",
        trouserStyle: "پائنچہ اسٹائل",

        // Toggles
        neckSlit: "گلے کا کٹ",
        loopBtn: "لوپ بٹن",
        overlap: "اوورلیپ",
        fullSleeve: "پوری آستین",
        damanPlates: "دامن پلیٹس",
        damanLace: "دامن لیس",
        trouserPlates: "ٹراؤزر پلیٹس",
        paunchaLace: "پائنچہ لیس"
    }
};

export const CustomerForm: React.FC<CustomerFormProps> = ({ mode }) => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const isTailor = mode === 'admin';
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);

    const [language, setLanguage] = useState<'en' | 'ur'>('en');
    const t = translations[language];

    // Helper for alignment
    const isUrdu = language === 'ur';
    const alignClass = isUrdu ? 'text-right' : 'text-left';
    const dirClass = isUrdu ? 'rtl' : 'ltr';

    const [measurementLabel, setMeasurementLabel] = useState(''); // New Label State
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [notes, setNotes] = useState('');
    const [instructions, setInstructions] = useState('');
    const [customerComment, setCustomerComment] = useState('');
    const [fittingPreference, setFittingPreference] = useState<FittingPreference>('Regular');

    const [shirt, setShirt] = useState<ShirtMeasurements>(initialShirt);
    const [trouser, setTrouser] = useState<TrouserMeasurements>(initialTrouser);
    const [bodyStats, setBodyStats] = useState<BodyStats>(initialBodyStats);
    const [referenceImage, setReferenceImage] = useState<string>('');
    const [selectedDesignId, setSelectedDesignId] = useState<string | null>(null);

    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [aiAnalysis, setAiAnalysis] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [createdAt, setCreatedAt] = useState<number>(Date.now());
    const [isUserAuth, setIsUserAuth] = useState(false);

    // Design Library State
    const [showDesignModal, setShowDesignModal] = useState(false);
    const [libraryDesigns, setLibraryDesigns] = useState<Design[]>([]);
    const [loadingDesigns, setLoadingDesigns] = useState(false);

    useEffect(() => {
        // Check if user is logged in if not in admin mode
        if (mode === 'public') {
            UserAuthService.isAuthenticated().then(setIsUserAuth);
        }
    }, [mode]);

    useEffect(() => {
        // If Admin Mode, load customer logic
        if (id && isTailor) {
            const loadCustomer = async () => {
                setLoading(true);
                try {
                    const existing = id ? await getCustomerApi(id) : null;

                    if (existing) {
                        setName(existing.name);
                        setPhone(existing.phone);
                        setAddress(existing.address);
                        setNotes(existing.notes);
                        setInstructions(existing.instructions || '');
                        setCustomerComment(existing.customerComment || '');
                        setFittingPreference(existing.fittingPreference || 'Regular');

                        const parsedShirt =
                            typeof existing.shirt === "string"
                                ? JSON.parse(existing.shirt)
                                : existing.shirt;

                        const parsedTrouser =
                            typeof existing.trouser === "string"
                                ? JSON.parse(existing.trouser)
                                : existing.trouser;

                        const parsedBodyStats =
                            typeof existing.bodyStats === "string"
                                ? JSON.parse(existing.bodyStats)
                                : existing.bodyStats;

                        setShirt({ ...initialShirt, ...parsedShirt });
                        setTrouser({ ...initialTrouser, ...parsedTrouser });
                        if (parsedBodyStats) setBodyStats(parsedBodyStats);
                        if (existing.referenceImage) setReferenceImage(existing.referenceImage);
                    }
                } catch (e) {
                    console.error("Failed to load customer", e);
                } finally {
                    setLoading(false);
                }
            };
            loadCustomer();
        }
        // If User Mode, retrieve saved measurement or PRE-FILL from profile
        else if (isUserAuth && !isTailor) {
            const loadUserContext = async () => {
                setLoading(true);
                try {
                    // 1. Get User Profile for Pre-fill (Name, Phone)
                    const userProfile = await UserAuthService.getProfile();
                    if (userProfile) {
                        if (!name) setName(userProfile.name);
                        if (!phone) setPhone(userProfile.phone);
                        if (!address && userProfile.city) setAddress(userProfile.city);
                    }

                    // 2. If ID exists, load the specific measurement
                    if (id) {
                        const data = await SavedMeasurementsService.getById(id);
                        if (data) {
                            setMeasurementLabel(data.label); // Set the separate label
                            setName(data.label); // Fallback if name is empty, but we really want the profile name
                            // Ideally, keep the Profile Name if available
                            if (userProfile) setName(userProfile.name);

                            setShirt({ ...initialShirt, ...data.shirt });
                            setTrouser({ ...initialTrouser, ...data.trouser });
                        }
                    }
                } catch (e) {
                    console.error("Failed to load user context", e);
                } finally {
                    setLoading(false);
                }
            };
            loadUserContext();
        }
    }, [id, isTailor, isUserAuth]);

    // --- AUTO CALCULATION LOGIC ---
    const handleAutoCalculate = () => {
        const ft = parseInt(bodyStats.heightFt) || 0;
        const inch = parseInt(bodyStats.heightIn) || 0;
        const w = parseInt(bodyStats.weight) || 0;
        const age = parseInt(bodyStats.age) || 30;

        if (ft === 0 && w === 0) {
            alert("Please enter Height and Weight to auto-calculate.");
            return;
        }

        const heightInInches = (ft * 12) + inch;

        // Create copies
        let newShirt = { ...shirt };
        let newTrouser = { ...trouser };

        // --- CHEST CALCULATION (Based on Weight) ---
        let chestBase = 19;
        if (w > 0) {
            const diff = w - 50;
            chestBase = 19 + (diff * 0.35);
        }

        if (fittingPreference === 'Tight') chestBase -= 0.5;
        if (fittingPreference === 'Loose') chestBase += 1.5;
        if (fittingPreference === 'Relax Fit') chestBase += 1;

        let waistDrop = 2.5;
        let hipAdd = 2.5;

        if (age > 45) {
            waistDrop = 1.0;
            hipAdd = 3.0;
        } else if (age < 20) {
            waistDrop = 3.0;
        }

        let shoulder = 14 + ((w - 45) * 0.05);
        if (shoulder > 17) shoulder = 17;

        const shirtLen = heightInInches * 0.65;
        const trouserLen = heightInInches * 0.62;
        const sleeve = heightInInches * 0.33;

        const fmt = (n: number) => {
            let val = Math.round(n * 2) / 2;
            return val > 0 ? String(val) : '';
        };

        newShirt.chest = fmt(chestBase);
        newShirt.waist = fmt(chestBase - waistDrop);
        newShirt.hip = fmt(chestBase + hipAdd);
        newShirt.shoulder = fmt(shoulder);
        newShirt.lengthFront = fmt(shirtLen);
        newShirt.lengthBack = fmt(shirtLen);
        newShirt.sleeveLength = fmt(sleeve);
        newShirt.slitLength = fmt(shirtLen * 0.45); // Estimate Chak length
        newShirt.neckWidth = "7";
        newShirt.neckDepthFront = "7";
        newShirt.armhole = fmt(chestBase / 2.1);
        newShirt.cuffWidth = fittingPreference === 'Loose' ? '6' : '5';

        newTrouser.length = fmt(trouserLen);
        newTrouser.waist = fmt(chestBase - waistDrop);
        newTrouser.hip = fmt(chestBase + hipAdd + 3);
        newTrouser.inseam = fmt(trouserLen * 0.75);
        newTrouser.thigh = fmt((chestBase + hipAdd + 3) / 1.8);
        newTrouser.ankleOpening = fittingPreference === 'Loose' ? '8' : '6.5';

        setShirt(newShirt);
        setTrouser(newTrouser);
        setAiAnalysis(`Auto-calculated estimates for ${ft}'${inch}" height and ${w}kg weight. Please verify with measuring tape.`);
    };

    const handleSave = async () => {
        // Validation
        if (!name) {
            alert("Name is required!");
            return;
        }

        setLoading(true);

        try {
            // === USER MODE: Save to Saved Measurements ===
            if (isUserAuth && !isTailor) {
                // Use the separate label if provided, otherwise fallback to name
                const finalLabel = measurementLabel || name || 'My Measurement';

                await SavedMeasurementsService.save({
                    id: id, // Use existing ID if editing
                    label: finalLabel,
                    shirt: shirt,
                    trouser: trouser,
                    isDefault: false
                });

                // Did not return, proceeding to save to Customers table
            }

            // === PUBLIC/ADMIN MODE: Save to Customers ===
            if (!phone) {
                alert("Phone is required for customer registration!");
                setLoading(false);
                return;
            }

            // 1. DEDUPLICATE CUSTOMER (Find by phone)
            const allCustomers = await getAllCustomersApi();
            const cleanPhone = phone.replace(/\D/g, ''); // Removes dashes/spaces
            const existingCustomer = allCustomers.find(
                c => c.phone.replace(/\D/g, '') === cleanPhone
            );

            // Use existing ID if found, otherwise use URL ID or generate new
            const targetCustomerId = existingCustomer ? existingCustomer.id : (id || uuidv4());

            // 2. UPDATE/SAVE THE MASTER PROFILE
            const customerData: Customer = {
                id: targetCustomerId,
                name,
                phone,
                address,
                fittingPreference,
                shirt, // Current measurements
                trouser,
                bodyStats,
                referenceImage, // Master reference
                notes: notes,
                instructions,
                customerComment,
                createdAt: existingCustomer ? existingCustomer.createdAt : Date.now(),
                updatedAt: Date.now()
            };

            await saveCustomerApi(customerData);

            // 4. UI FEEDBACK
            if (!isTailor) {
                if (isUserAuth) {
                    alert("Measurement saved to your profile and synced with the shop!");
                    navigate('/user/measurements');
                } else {
                    setSubmitted(true); // Shows "Submit Another" screen
                }
            } else {
                alert("Customer and Order saved successfully!");
                navigate('/dashboard');
            }

        } catch (error) {
            console.error("Critical Save Error:", error);
            alert("Error saving data. Check console for details.");
        } finally {
            setLoading(false);
        }
    };

    const handleResetForNewDesign = () => {
        // Keep Name, Phone, Address, Body measurements (shirt/trouser)
        // Reset Design specific fields
        setShirt(prev => ({
            ...prev,
            notes: '',
            neckStyle: 'Round', neckSlit: false, neckLoopButton: false, neckOverlap: false,
            sleeveStyle: 'Straight', sleeveFull: true,
            damanStyle: 'Straight', damanPlates: false, damanLace: false,
            chakDesign: 'Simple',
            laceNote: '', pipingNote: '', pintexNote: '', tasselsNote: ''
        }));
        setTrouser(prev => ({
            ...prev,
            notes: '',
            trouserPlates: false, paunchaLace: false
        }));
        setReferenceImage('');
        setCustomerComment('');

        // Clear file input
        if (imageInputRef.current) {
            imageInputRef.current.value = '';
        }

        setSubmitted(false);
        window.scrollTo(0, 0);
    };

    const handleAnalyze = async () => {
        setIsAnalyzing(true);
        const tempCustomer: Customer = {
            id: 'temp',
            name,
            phone,
            address,
            fittingPreference,
            shirt,
            trouser,
            notes,
            createdAt: 0,
            updatedAt: 0
        };
        const analysis = await generateFitAnalysis(tempCustomer);
        setAiAnalysis(analysis);
        setIsAnalyzing(false);
        setCreatedAt(Date.now());
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 1024 * 1024 * 1.5) { // 1.5MB Limit
            alert("Image is too large. Please upload an image smaller than 1.5MB.");
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setReferenceImage(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const fetchLibraryDesigns = async () => {
        setLoadingDesigns(true);
        try {
            const data = await DesignService.browse({ limit: 50 });
            setLibraryDesigns(data);
            setShowDesignModal(true);
        } catch (error) {
            console.error("Failed to load designs", error);
            alert("Failed to load design library.");
        } finally {
            setLoadingDesigns(false);
        }
    };

    const handleSelectDesign = (design: Design) => {
        setReferenceImage(design.imageUrl);
        setSelectedDesignId(design.id);
        setCustomerComment(prev => prev ? `${prev}\nSelected Design: ${design.title}` : `Selected Design: ${design.title}`);
        setShowDesignModal(false);
    };

    const renderInput = (
        label: string,
        value: string,
        onChange: (val: string) => void,
        placeholder: string = "0.0",
        fullWidth: boolean = false
    ) => (
        <div className={fullWidth ? "col-span-2" : ""}>
            <label className={`block text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider ${alignClass}`}>{label}</label>
            <div className="relative">
                <input
                    type="text"
                    inputMode="decimal"
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    dir={dirClass}
                    className={`w-full p-2.5 bg-white border rounded-lg focus:outline-none font-medium text-black placeholder-slate-300 shadow-sm transition-colors ${alignClass} ${isTailor
                        ? 'border-slate-300 focus:border-yellow-600 focus:ring-1 focus:ring-yellow-600'
                        : 'border-slate-200 focus:border-slate-900 focus:ring-1 focus:ring-slate-900'
                        }`}
                    placeholder={placeholder}
                />
            </div>
        </div>
    );


    const renderSelect = (
        label: string,
        value: string,
        options: string[],
        onChange: (val: string) => void
    ) => (
        <div>
            <label className={`block text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider ${alignClass}`}>{label}</label>
            <select
                value={value}
                onChange={e => onChange(e.target.value)}
                dir={dirClass}
                className={`w-full p-2.5 bg-white border rounded-lg focus:outline-none font-medium text-black shadow-sm appearance-none ${alignClass} ${isTailor ? 'border-slate-300 focus:border-yellow-600' : 'border-slate-200 focus:border-slate-900'}`}
            >
                {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
        </div>
    );

    const renderCheckbox = (label: string, checked: boolean, onChange: (val: boolean) => void) => (
        <label className={`flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
            <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="w-4 h-4 text-yellow-600 rounded focus:ring-yellow-500 border-gray-300" />
            <span className="text-xs font-bold text-slate-700 uppercase">{label}</span>
        </label>
    );

    if (loading && !submitted) {
        return (
            <div className="flex items-center justify-center h-screen bg-slate-50">
                <Loader2 className="w-10 h-10 animate-spin text-yellow-600" />
            </div>
        );
    }

    if (submitted && !isTailor) {
        return (
            <div className="min-h-full bg-white flex flex-col items-center justify-center p-12 text-center space-y-4">
                <div className="bg-green-100 p-4 rounded-full">
                    <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">Submitted!</h2>
                <div className="flex flex-col gap-3 w-full max-w-xs">
                    <button onClick={handleResetForNewDesign} className="bg-yellow-100 text-yellow-800 px-6 py-3 rounded-xl font-bold shadow-sm flex items-center justify-center gap-2 hover:bg-yellow-200">
                        <RefreshCw className="w-4 h-4" /> Submit Another
                    </button>
                    <button onClick={() => navigate('/')} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:bg-black">
                        Back to Home
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-full pb-20 md:pb-6 ${isTailor ? 'bg-slate-50' : 'bg-white'}`}>

            {/* Mobile Save Header */}
            {isTailor && (
                <div className="md:hidden p-4 sticky top-0 z-10 flex items-center justify-between shadow-md bg-black text-white">
                    <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-full transition-colors text-slate-300 hover:text-white">
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <h2 className="text-sm font-bold tracking-wide uppercase text-yellow-500">{id ? 'EDIT CUSTOMER' : 'NEW CUSTOMER'}</h2>
                    <button onClick={handleSave} className="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 shadow-lg bg-yellow-600 text-black hover:bg-yellow-500">
                        <Save className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Desktop Save Bar (Admin Only) */}
            {isTailor && (
                <div className="hidden md:flex justify-between items-center mb-6 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate('/dashboard')} className="bg-slate-100 p-2 rounded-lg hover:bg-slate-200">
                            <ChevronLeft className="w-5 h-5 text-slate-600" />
                        </button>
                        <h1 className="text-xl font-bold text-slate-900">{id ? 'Edit Measurement' : 'Add New Customer'}</h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex bg-slate-100 p-1 rounded-lg">
                            <button onClick={() => setLanguage('en')} className={`px-3 py-1 text-xs font-bold rounded ${language === 'en' ? 'bg-white shadow text-black' : 'text-slate-500'}`}>ENG</button>
                            <button onClick={() => setLanguage('ur')} className={`px-3 py-1 text-xs font-bold rounded ${language === 'ur' ? 'bg-white shadow text-black' : 'text-slate-500'}`}>اردو</button>
                        </div>
                        <button onClick={handleSave} className="px-6 py-3 rounded-xl text-sm font-bold transition-colors flex items-center gap-2 shadow-lg bg-black text-white hover:bg-slate-800">
                            <Save className="w-4 h-4" /> Save Changes
                        </button>
                    </div>
                </div>
            )}

            {/* Language Toggle for Public/Mobile (Visible if not in admin header) */}
            <div className={`${isTailor ? 'md:hidden' : ''} px-4 pt-4 flex justify-end`}>
                <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                    <button onClick={() => setLanguage('en')} className={`px-4 py-1.5 text-xs font-bold rounded ${language === 'en' ? 'bg-white shadow text-black' : 'text-slate-500'}`}>ENG</button>
                    <button onClick={() => setLanguage('ur')} className={`px-4 py-1.5 text-xs font-bold rounded ${language === 'ur' ? 'bg-white shadow text-black' : 'text-slate-500'}`}>اردو</button>
                </div>
            </div>

            {/* MAIN GRID */}
            <div className={`grid grid-cols-1 xl:grid-cols-3 gap-6 ${isTailor ? '' : 'p-4 max-w-5xl mx-auto'}`}>

                {/* Left Column: Form Inputs */}
                <div className="xl:col-span-2 space-y-6">
                    {/* Customer Details */}
                    <section className={`p-6 rounded-2xl shadow-sm border space-y-5 ${isTailor ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100'}`}>
                        <div className={`flex items-center gap-2 mb-2 border-b border-slate-200/50 pb-3 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
                            <User className={`w-5 h-5 ${isTailor ? 'text-yellow-600' : 'text-slate-900'}`} />
                            <h3 className={`font-bold uppercase text-sm tracking-wide ${isTailor ? 'text-slate-900' : 'text-slate-800'}`}>{t.personalDetails}</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* New Label Field for Users */}
                            {isUserAuth && !isTailor && (
                                <div className="md:col-span-2">
                                    <label className={`block text-xs font-bold text-slate-500 mb-1.5 ${alignClass}`}>Measurement Label (e.g. My White Kameez) *</label>
                                    <input type="text" value={measurementLabel} onChange={e => setMeasurementLabel(e.target.value)} dir={dirClass} className={`w-full p-3 bg-white border rounded-xl focus:outline-none transition-all text-black font-medium border-slate-200 focus:ring-2 focus:ring-slate-900`} placeholder="e.g. Wedding Suit" />
                                </div>
                            )}

                            <div className="md:col-span-2">
                                <label className={`block text-xs font-bold text-slate-500 mb-1.5 ${alignClass}`}>{t.fullName} *</label>
                                <input type="text" value={name} onChange={e => setName(e.target.value)} dir={dirClass} className={`w-full p-3 bg-white border rounded-xl focus:outline-none transition-all text-black font-medium ${alignClass} ${isTailor ? 'border-slate-300 focus:ring-2 focus:ring-yellow-500' : 'border-slate-200 focus:ring-2 focus:ring-slate-900'}`} placeholder={t.placeholderName} />
                            </div>
                            <div>
                                <label className={`block text-xs font-bold text-slate-500 mb-1.5 ${alignClass}`}>{t.phone} *</label>
                                <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} dir={dirClass} className={`w-full p-3 bg-white border rounded-xl focus:outline-none transition-all text-black font-medium ${alignClass} ${isTailor ? 'border-slate-300 focus:ring-2 focus:ring-yellow-500' : 'border-slate-200 focus:ring-2 focus:ring-slate-900'}`} placeholder={t.placeholderPhone} />
                            </div>
                            <div>
                                <label className={`block text-xs font-bold text-slate-500 mb-1.5 ${alignClass}`}>{t.address}</label>
                                <input type="text" value={address} onChange={e => setAddress(e.target.value)} dir={dirClass} className={`w-full p-3 bg-white border rounded-xl focus:outline-none transition-all text-black font-medium ${alignClass} ${isTailor ? 'border-slate-300 focus:ring-2 focus:ring-yellow-500' : 'border-slate-200 focus:ring-2 focus:ring-slate-900'}`} placeholder={t.placeholderAddress} />
                            </div>
                            <div className="md:col-span-2">
                                <label className={`block text-xs font-bold text-slate-500 mb-2 ${alignClass}`}>{t.fitting}</label>
                                <div className="grid grid-cols-4 gap-3">
                                    {fittingOptions.map(opt => (
                                        <button key={opt} onClick={() => setFittingPreference(opt)} className={`py-2.5 px-2 text-[10px] sm:text-xs font-bold uppercase rounded-xl border transition-all ${fittingPreference === opt ? (isTailor ? 'bg-black text-yellow-500 border-black shadow-md scale-105' : 'bg-slate-900 text-white border-slate-900 shadow-md scale-105') : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}>
                                            {opt}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Design Reference Section */}
                    <section className={`p-6 rounded-2xl shadow-sm border space-y-4 ${isTailor ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100'}`}>
                        <div className={`flex items-center gap-2 mb-2 border-b border-slate-200/50 pb-3 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
                            <Palette className={`w-5 h-5 ${isTailor ? 'text-yellow-600' : 'text-slate-900'}`} />
                            <h3 className={`font-bold uppercase text-sm tracking-wide ${isTailor ? 'text-slate-900' : 'text-slate-800'}`}>{t.designStyle}</h3>
                        </div>

                        {/* Visual Style Selectors */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {renderSelect(t.neck, shirt.neckStyle, neckOptions, v => setShirt({ ...shirt, neckStyle: v as any }))}
                            {renderSelect(t.sleeve, shirt.sleeveStyle, sleeveOptions, v => setShirt({ ...shirt, sleeveStyle: v as any }))}
                            {renderSelect(t.daman, shirt.damanStyle, damanOptions, v => setShirt({ ...shirt, damanStyle: v as any }))}
                            {renderSelect(t.chawk, shirt.chakDesign, chakOptions, v => setShirt({ ...shirt, chakDesign: v }))}
                        </div>

                        {/* Accessories & Finishes Subsection */}
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mt-2 space-y-3">
                            <div className={`flex items-center gap-2 text-slate-400 mb-1 ${isUrdu ? 'justify-start' : 'justify-end'}`}>
                                <h4 className="text-[10px] font-bold uppercase tracking-wider">{t.accessories}</h4>
                                <Layers className="w-4 h-4" />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                {renderInput(t.lace, shirt.laceNote, v => setShirt({ ...shirt, laceNote: v }), t.placeholderLace)}
                                {renderInput(t.piping, shirt.pipingNote, v => setShirt({ ...shirt, pipingNote: v }), t.placeholderPiping)}
                                {renderInput(t.pintex, shirt.pintexNote, v => setShirt({ ...shirt, pintexNote: v }), t.placeholderPintex)}
                                {renderInput(t.tassels, shirt.tasselsNote, v => setShirt({ ...shirt, tasselsNote: v }), t.placeholderTassels)}
                            </div>
                        </div>

                        {/* Additional Toggles */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                            {renderCheckbox(t.neckSlit, shirt.neckSlit, v => setShirt({ ...shirt, neckSlit: v }))}
                            {renderCheckbox(t.loopBtn, shirt.neckLoopButton, v => setShirt({ ...shirt, neckLoopButton: v }))}
                            {renderCheckbox(t.overlap, shirt.neckOverlap, v => setShirt({ ...shirt, neckOverlap: v }))}
                            {renderCheckbox(t.fullSleeve, shirt.sleeveFull, v => setShirt({ ...shirt, sleeveFull: v }))}
                            {renderCheckbox(t.damanPlates, shirt.damanPlates, v => setShirt({ ...shirt, damanPlates: v }))}
                            {renderCheckbox(t.damanLace, shirt.damanLace, v => setShirt({ ...shirt, damanLace: v }))}
                            {renderCheckbox(t.trouserPlates, trouser.trouserPlates, v => setTrouser({ ...trouser, trouserPlates: v }))}
                            {renderCheckbox(t.paunchaLace, trouser.paunchaLace, v => setTrouser({ ...trouser, paunchaLace: v }))}
                        </div>

                        {/* Reference Image Upload */}
                        <div className="pt-4 border-t border-slate-100">
                            <div className={`flex items-center justify-between mb-2 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
                                <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider ">{t.uploadImage}</label>
                                {referenceImage && (
                                    <button onClick={() => setReferenceImage('')} className="text-red-500 text-xs hover:underline flex items-center gap-1">
                                        <X className="w-3 h-3" /> Remove
                                    </button>
                                )}
                            </div>

                            <div className="flex flex-col gap-3">
                                {referenceImage ? (
                                    <div className="relative w-full h-64 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 group">
                                        <img src={referenceImage} alt="Reference" className="w-full h-full object-contain" />
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-3">
                                        <div
                                            onClick={() => imageInputRef.current?.click()}
                                            className="h-32 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 hover:border-slate-400 transition-colors group"
                                        >
                                            <Upload className="w-8 h-8 text-slate-400 group-hover:text-slate-600 mb-2" />
                                            <span className="text-xs font-bold text-slate-500 group-hover:text-slate-700">Upload File</span>
                                            <input
                                                type="file"
                                                ref={imageInputRef}
                                                className="hidden"
                                                accept="image/*"
                                                capture="environment"
                                                onChange={handleImageUpload}
                                            />
                                        </div>

                                        <div
                                            onClick={fetchLibraryDesigns}
                                            className="h-32 border-2 border-dashed border-indigo-200 bg-indigo-50/50 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-indigo-50 hover:border-indigo-300 transition-colors group"
                                        >
                                            <ImageIcon className="w-8 h-8 text-indigo-400 group-hover:text-indigo-600 mb-2" />
                                            <span className="text-xs font-bold text-indigo-600 group-hover:text-indigo-700">{loadingDesigns ? 'Loading...' : 'Select from Library'}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Shirt Measurements */}
                    <section className={`p-6 rounded-2xl shadow-sm border space-y-5 ${isTailor ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100'}`}>
                        <div className={`flex items-center gap-2 mb-2 border-b border-slate-200/50 pb-3 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
                            <Scissors className={`w-5 h-5 ${isTailor ? 'text-yellow-600' : 'text-slate-900'}`} />
                            <h3 className={`font-bold uppercase text-sm tracking-wide ${isTailor ? 'text-slate-900' : 'text-slate-800'}`}>{t.shirt}</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                            {renderInput(t.shoulder, shirt.shoulder, v => setShirt({ ...shirt, shoulder: v }))}
                            {renderInput(t.chest, shirt.chest, v => setShirt({ ...shirt, chest: v }))}
                            {renderInput(t.waist, shirt.waist, v => setShirt({ ...shirt, waist: v }))}
                            {renderInput(t.hip, shirt.hip, v => setShirt({ ...shirt, hip: v }))}
                            {renderInput(t.lengthFront, shirt.lengthFront, v => setShirt({ ...shirt, lengthFront: v }))}
                            {renderInput(t.lengthBack, shirt.lengthBack, v => setShirt({ ...shirt, lengthBack: v }))}
                            {renderInput(t.damanWidth, shirt.daman, v => setShirt({ ...shirt, daman: v }))}
                            {renderInput(t.slit, shirt.slitLength, v => setShirt({ ...shirt, slitLength: v }))}
                            {renderInput(t.armhole, shirt.armhole, v => setShirt({ ...shirt, armhole: v }))}
                            {renderInput(t.sleeve, shirt.sleeveLength, v => setShirt({ ...shirt, sleeveLength: v }))}
                            {renderInput(t.bicep, shirt.bicep, v => setShirt({ ...shirt, bicep: v }))}
                            {renderInput(t.cuff, shirt.cuffWidth, v => setShirt({ ...shirt, cuffWidth: v }))}
                            {renderInput(t.neckWidth, shirt.neckWidth, v => setShirt({ ...shirt, neckWidth: v }))}
                            {renderInput(t.neckDepthF, shirt.neckDepthFront, v => setShirt({ ...shirt, neckDepthFront: v }))}
                            {renderInput(t.neckDepthB, shirt.neckDepthBack, v => setShirt({ ...shirt, neckDepthBack: v }))}

                            <div className="col-span-2 pt-2 border-t border-slate-100 mt-2">
                                <label className={`block text-[10px] uppercase font-bold text-slate-500 mb-1.5 tracking-wider ${alignClass}`}>{t.fabric}</label>
                                <select value={shirt.fabricType} onChange={e => setShirt({ ...shirt, fabricType: e.target.value })} dir={dirClass} className={`w-full p-3 bg-white border rounded-xl focus:outline-none font-medium text-black shadow-sm appearance-none ${alignClass} ${isTailor ? 'border-slate-300 focus:border-yellow-600 focus:ring-1 focus:ring-yellow-600' : 'border-slate-200 focus:border-slate-900 focus:ring-1 focus:ring-slate-900'}`}>
                                    {fabricOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                            </div>
                        </div>
                    </section>

                    {/* Trouser Measurements */}
                    <section className={`p-6 rounded-2xl shadow-sm border space-y-5 ${isTailor ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100'}`}>
                        <div className={`flex items-center gap-2 mb-2 border-b border-slate-200/50 pb-3 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
                            <MoveVertical className={`w-5 h-5 ${isTailor ? 'text-yellow-600' : 'text-slate-900'}`} />
                            <h3 className={`font-bold uppercase text-sm tracking-wide ${isTailor ? 'text-slate-900' : 'text-slate-800'}`}>{t.trouser}</h3>
                        </div>

                        {/* Style selector */}
                        <div className="pt-2">
                            {renderSelect(t.trouserStyle, trouser.style, trouserStyleOptions, v => setTrouser({ ...trouser, style: v as any }))}
                        </div>

                        {/* Style badge */}
                        {trouser.style && trouser.style !== 'Simple' && (
                            <div className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
                                ['Palazzo', 'Bell Bottom', 'Bootcut'].includes(trouser.style) ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                                ['Shalwar', 'Patiala', 'Dhoti'].includes(trouser.style) ? 'bg-green-50 text-green-700 border border-green-200' :
                                ['Churidar', 'Cigarette', 'Tapered'].includes(trouser.style) ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                                'bg-slate-50 text-slate-700 border border-slate-200'
                            }`}>
                                <span>✓</span>
                                {['Palazzo', 'Bell Bottom', 'Bootcut'].includes(trouser.style) && `${trouser.style} — Wide flare. Ghera measurement important.`}
                                {['Shalwar', 'Patiala', 'Dhoti'].includes(trouser.style) && `${trouser.style} — Puffy style. Pauncha (ankle) is narrow.`}
                                {['Churidar', 'Cigarette', 'Tapered'].includes(trouser.style) && `${trouser.style} — Slim fit. Very narrow ankle.`}
                                {trouser.style === 'Trouser/Pant' && 'Straight cut. Western style trouser.'}
                            </div>
                        )}

                        {/* Common measurements */}
                        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                            {renderInput(t.waist, trouser.waist, v => setTrouser({ ...trouser, waist: v }))}
                            {renderInput(t.hip, trouser.hip, v => setTrouser({ ...trouser, hip: v }))}
                            {renderInput(t.thigh, trouser.thigh, v => setTrouser({ ...trouser, thigh: v }))}
                            {renderInput(t.length, trouser.length, v => setTrouser({ ...trouser, length: v }))}

                            {/* Shalwar / Patiala: show inseam & crotch */}
                            {(['Shalwar', 'Patiala', 'Dhoti', 'Simple'].includes(trouser.style || '') || !trouser.style) && (
                                <>
                                    {renderInput(t.inseam, trouser.inseam, v => setTrouser({ ...trouser, inseam: v }))}
                                    {renderInput(t.crotch, trouser.crotchDepth, v => setTrouser({ ...trouser, crotchDepth: v }))}
                                </>
                            )}

                            {/* Knee & Calf — for slim styles */}
                            {['Churidar', 'Cigarette', 'Tapered', 'Straight Cut', 'Trouser/Pant'].includes(trouser.style || '') && (
                                <>
                                    {renderInput(t.knee, trouser.knee, v => setTrouser({ ...trouser, knee: v }))}
                                    {renderInput(t.calf, trouser.calf, v => setTrouser({ ...trouser, calf: v }), 'Optional')}
                                </>
                            )}

                            {/* Ankle/Pauncha — everyone */}
                            {renderInput(t.ankle, trouser.ankleOpening, v => setTrouser({ ...trouser, ankleOpening: v }))}

                            {/* Ghera — Palazzo/Bell Bottom/Bootcut only */}
                            {['Palazzo', 'Bell Bottom', 'Bootcut'].includes(trouser.style || '') && (
                                <div className="col-span-2">
                                    {renderInput(language === 'ur' ? 'گھیرا (چوڑائی)' : 'Ghera / Width (Palazzo Width)', trouser.ghera || '', v => setTrouser({ ...trouser, ghera: v } as any))}
                                </div>
                            )}
                        </div>

                        {/* Style-specific options */}
                        <div className={`pt-3 border-t border-slate-100 grid grid-cols-2 gap-3`}>
                            {/* Always show pauncha lace */}
                            {renderCheckbox(t.paunchaLace, trouser.paunchaLace, v => setTrouser({ ...trouser, paunchaLace: v }))}
                            {/* Trouser plates — only for some styles */}
                            {renderCheckbox(t.trouserPlates, trouser.trouserPlates, v => setTrouser({ ...trouser, trouserPlates: v }))}

                            {/* Palazzo/wide: Lace at bottom */}
                            {['Palazzo', 'Bell Bottom'].includes(trouser.style || '') && (
                                <div className="col-span-2">
                                    {renderInput(language === 'ur' ? 'پائنچے کی لیس' : 'Bottom Lace / Trim', (trouser as any).bottomLace || '', v => setTrouser({ ...trouser, ...({ bottomLace: v } as any) }))}
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Additional Comments (Public & Admin) */}
                    <section className={`p-6 rounded-2xl shadow-sm border space-y-4 ${isTailor ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100'}`}>
                        <div className={`flex items-center gap-2 mb-2 border-b border-slate-200/50 pb-3 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
                            <MessageSquare className={`w-5 h-5 ${isTailor ? 'text-yellow-600' : 'text-slate-900'}`} />
                            <h3 className={`font-bold uppercase text-sm tracking-wide ${isTailor ? 'text-slate-900' : 'text-slate-800'}`}>{t.customerComment}</h3>
                        </div>
                        <textarea
                            value={customerComment}
                            onChange={e => setCustomerComment(e.target.value)}
                            dir={dirClass}
                            className={`w-full p-4 border rounded-xl focus:outline-none transition-all text-sm leading-relaxed text-black ${alignClass} ${isTailor ? 'bg-white border-slate-300 focus:ring-2 focus:ring-yellow-500' : 'bg-white border-slate-200 focus:ring-2 focus:ring-slate-900'}`}
                            rows={3}
                            placeholder={t.placeholderCustomerComment}
                        />
                    </section>
                </div>

                {/* Right Column: Auto-Measure & Visualizer (Sticky on desktop) */}
                <div className="xl:col-span-1 space-y-6">

                    {/* 1. Body Stats Calculator */}
                    <section className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl border border-slate-800">
                        <div className={`flex items-center gap-2 mb-4 text-yellow-500 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
                            <Calculator className="w-5 h-5" />
                            <h3 className="font-bold uppercase text-sm tracking-wide">{t.autoMeasure}</h3>
                        </div>

                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className={`block text-[10px] uppercase font-bold text-slate-400 mb-1 ${alignClass}`}>{t.heightFt}</label>
                                    <input type="number" value={bodyStats.heightFt} onChange={e => setBodyStats({ ...bodyStats, heightFt: e.target.value })} dir={dirClass} className={`w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold focus:border-yellow-600 focus:outline-none ${alignClass}`} placeholder="5" />
                                </div>
                                <div>
                                    <label className={`block text-[10px] uppercase font-bold text-slate-400 mb-1 ${alignClass}`}>{t.heightIn}</label>
                                    <input type="number" value={bodyStats.heightIn} onChange={e => setBodyStats({ ...bodyStats, heightIn: e.target.value })} dir={dirClass} className={`w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold focus:border-yellow-600 focus:outline-none ${alignClass}`} placeholder="4" />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className={`block text-[10px] uppercase font-bold text-slate-400 mb-1 ${alignClass}`}>{t.weight}</label>
                                    <input type="number" value={bodyStats.weight} onChange={e => setBodyStats({ ...bodyStats, weight: e.target.value })} dir={dirClass} className={`w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold focus:border-yellow-600 focus:outline-none ${alignClass}`} placeholder="60" />
                                </div>
                                <div>
                                    <label className={`block text-[10px] uppercase font-bold text-slate-400 mb-1 ${alignClass}`}>{t.age}</label>
                                    <input type="number" value={bodyStats.age} onChange={e => setBodyStats({ ...bodyStats, age: e.target.value })} dir={dirClass} className={`w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold focus:border-yellow-600 focus:outline-none ${alignClass}`} placeholder="30" />
                                </div>
                            </div>

                            <button
                                onClick={handleAutoCalculate}
                                className="w-full bg-yellow-600 hover:bg-yellow-500 text-black font-bold py-3 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 mt-2"
                            >
                                <Wand2 className="w-4 h-4" /> {t.calculate}
                            </button>
                            <p className={`text-[10px] text-slate-400 leading-tight ${alignClass}`}>
                                Calculates estimated measurements based on body stats and standard tailoring ratios.
                            </p>
                        </div>
                    </section>

                    {/* 2. Visualizer Diagram */}
                    <div className="sticky top-24 h-[500px]">
                        <MeasurementVisualizer shirt={shirt} trouser={trouser} language={language} />
                    </div>

                </div>

                {/* Bottom Notes Section */}
                {isTailor && (
                    <div className="xl:col-span-3 space-y-6">

                        {/* Specific Tailor Instructions (New) */}
                        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                            <div className={`flex items-center gap-2 text-slate-900 mb-2 border-b border-slate-100 pb-3 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
                                <FileText className="w-5 h-5 text-blue-600" />
                                <h3 className="font-bold uppercase text-sm tracking-wide">{t.instructions}</h3>
                            </div>
                            <textarea
                                value={instructions}
                                onChange={e => setInstructions(e.target.value)}
                                dir={dirClass}
                                className={`w-full p-4 bg-blue-50/50 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-400 focus:outline-none transition-all text-sm leading-relaxed text-black placeholder-slate-400 ${alignClass}`}
                                rows={3}
                                placeholder={t.placeholderInstructions}
                            />
                        </section>

                        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                            <div className={`flex items-center justify-between text-slate-900 mb-2 border-b border-slate-100 pb-3 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
                                <div className={`flex items-center gap-2 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
                                    <NotebookPen className="w-5 h-5 text-yellow-600" />
                                    <h3 className="font-bold uppercase text-sm tracking-wide">{t.generalNotes}</h3>
                                </div>
                                <button onClick={handleAnalyze} disabled={isAnalyzing} className="text-xs flex items-center gap-2 text-white bg-slate-900 px-4 py-2 rounded-lg font-bold hover:bg-slate-800 transition-all shadow-sm transform active:scale-95">
                                    {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin text-yellow-500" /> : <Wand2 className="w-3.5 h-3.5 text-yellow-500" />}
                                    {isAnalyzing ? 'Analyzing...' : 'AI Analysis'}
                                </button>
                            </div>
                            <textarea value={notes} onChange={e => setNotes(e.target.value)} className="w-full p-4 bg-yellow-50/50 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:outline-none transition-all text-sm leading-relaxed text-black" rows={4} placeholder="Private notes..." />
                            {aiAnalysis && (
                                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg mt-4">
                                    <h4 className="text-xs font-bold text-yellow-500 mb-3 flex items-center gap-2 uppercase tracking-wider"><Ruler className="w-4 h-4" /> System Analysis</h4>
                                    <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{aiAnalysis}</p>
                                </div>
                            )}
                        </section>
                    </div>
                )}

                {/* Public Footer Submit */}
                {!isTailor && (
                    <div className="xl:col-span-3">
                        <button onClick={handleSave} className="w-full bg-slate-900 text-white font-bold py-4 rounded-xl shadow-xl hover:bg-black transition-colors">{t.submit}</button>
                    </div>
                )}
                {/* DESIGN SELECTION MODAL */}
                {showDesignModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                        <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
                            <div className="p-4 border-b flex items-center justify-between bg-gray-50">
                                <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                                    <Palette className="w-5 h-5 text-indigo-600" /> Select Design
                                </h3>
                                <button onClick={() => setShowDesignModal(false)} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                                    <X className="w-5 h-5 text-gray-500" />
                                </button>
                            </div>

                            <div className="p-6 overflow-y-auto bg-gray-100 flex-1">
                                {loadingDesigns ? (
                                    <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
                                ) : libraryDesigns.length === 0 ? (
                                    <div className="text-center py-10 text-gray-500">No designs found in the library.</div>
                                ) : (
                                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                        {libraryDesigns.map(design => (
                                            <div
                                                key={design.id}
                                                onClick={() => handleSelectDesign(design)}
                                                className="group relative bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-xl hover:ring-2 hover:ring-indigo-500 cursor-pointer transition-all border border-gray-200"
                                            >
                                                <div className="aspect-[4/5] overflow-hidden bg-gray-100">
                                                    <img src={design.imageUrl} alt={design.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                                </div>
                                                <div className="p-3">
                                                    <h4 className="font-bold text-sm text-gray-900 truncate">{design.title}</h4>
                                                    <p className="text-xs text-gray-500">{design.category}</p>
                                                </div>
                                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
