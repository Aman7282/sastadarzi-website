import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SavedMeasurementsService } from '../../services/savedMeasurementsService';
import type { SavedMeasurementSet, ShirtMeasurements, TrouserMeasurements } from '../../types';
import { Save, ArrowLeft } from 'lucide-react';

export const MeasurementForm: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEdit = !!id;

    const [label, setLabel] = useState('');
    const [shirt, setShirt] = useState<Partial<ShirtMeasurements>>({});
    const [trouser, setTrouser] = useState<Partial<TrouserMeasurements>>({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isEdit && id) {
            loadMeasurement();
        }
    }, [id]);

    const loadMeasurement = async () => {
        try {
            const data = await SavedMeasurementsService.getById(id!);
            setLabel(data.label);
            setShirt(data.shirt || {});
            setTrouser(data.trouser || {});
        } catch (err: any) {
            setError(err.message || 'Failed to load measurement');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await SavedMeasurementsService.save({
                id: isEdit ? id : undefined,
                label,
                shirt: shirt as ShirtMeasurements,
                trouser: trouser as TrouserMeasurements,
            });
            navigate('/user/measurements');
        } catch (err: any) {
            setError(err.message || 'Failed to save measurement');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
                <button
                    onClick={() => navigate('/user/measurements')}
                    className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                    <ArrowLeft className="w-6 h-6" />
                </button>
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">
                        {isEdit ? 'Edit Measurement' : 'Add New Measurement'}
                    </h1>
                    <p className="text-gray-600 mt-1">Save your measurements for quick ordering</p>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Label */}
                <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Measurement Set Label *
                    </label>
                    <input
                        type="text"
                        required
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                        placeholder="e.g., Casual, Eid 2024, Wedding"
                    />
                    <p className="text-sm text-gray-500 mt-2">Give this measurement set a memorable name</p>
                </div>

                {/* Shirt Measurements */}
                <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
                    <h2 className="text-xl font-bold text-gray-800 mb-4">Shirt Measurements</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <MeasurementInput
                            label="Length"
                            value={shirt.lengthFront || ''}
                            onChange={(v) => setShirt({ ...shirt, lengthFront: v })}
                        />
                        <MeasurementInput
                            label="Shoulder"
                            value={shirt.shoulder || ''}
                            onChange={(v) => setShirt({ ...shirt, shoulder: v })}
                        />
                        <MeasurementInput
                            label="Sleeve Length"
                            value={shirt.sleeveLength || ''}
                            onChange={(v) => setShirt({ ...shirt, sleeveLength: v })}
                        />
                        <MeasurementInput
                            label="Chest"
                            value={shirt.chest || ''}
                            onChange={(v) => setShirt({ ...shirt, chest: v })}
                        />
                        <MeasurementInput
                            label="Waist"
                            value={shirt.waist || ''}
                            onChange={(v) => setShirt({ ...shirt, waist: v })}
                        />
                        <MeasurementInput
                            label="Hip"
                            value={shirt.hip || ''}
                            onChange={(v) => setShirt({ ...shirt, hip: v })}
                        />
                        <MeasurementInput
                            label="Neck Width"
                            value={shirt.neckWidth || ''}
                            onChange={(v) => setShirt({ ...shirt, neckWidth: v })}
                        />
                        <MeasurementInput
                            label="Armhole"
                            value={shirt.armhole || ''}
                            onChange={(v) => setShirt({ ...shirt, armhole: v })}
                        />
                    </div>
                </div>

                {/* Trouser Measurements */}
                <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
                    <h2 className="text-xl font-bold text-gray-800 mb-4">Trouser Measurements</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <MeasurementInput
                            label="Length"
                            value={trouser.length || ''}
                            onChange={(v) => setTrouser({ ...trouser, length: v })}
                        />
                        <MeasurementInput
                            label="Waist"
                            value={trouser.waist || ''}
                            onChange={(v) => setTrouser({ ...trouser, waist: v })}
                        />
                        <MeasurementInput
                            label="Hip"
                            value={trouser.hip || ''}
                            onChange={(v) => setTrouser({ ...trouser, hip: v })}
                        />
                        <MeasurementInput
                            label="Thigh"
                            value={trouser.thigh || ''}
                            onChange={(v) => setTrouser({ ...trouser, thigh: v })}
                        />
                        <MeasurementInput
                            label="Ankle Opening"
                            value={trouser.ankleOpening || ''}
                            onChange={(v) => setTrouser({ ...trouser, ankleOpening: v })}
                        />
                        <MeasurementInput
                            label="Inseam"
                            value={trouser.inseam || ''}
                            onChange={(v) => setTrouser({ ...trouser, inseam: v })}
                        />
                    </div>
                </div>

                {/* Submit Button */}
                <div className="flex gap-4">
                    <button
                        type="button"
                        onClick={() => navigate('/user/measurements')}
                        className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 px-6 rounded-lg transition"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-black font-bold py-3 px-6 rounded-lg shadow-lg transition disabled:opacity-50"
                    >
                        <Save className="w-5 h-5" />
                        {loading ? 'Saving...' : isEdit ? 'Update Measurement' : 'Save Measurement'}
                    </button>
                </div>
            </form>
        </div>
    );
};

const MeasurementInput: React.FC<{
    label: string;
    value: string;
    onChange: (value: string) => void;
}> = ({ label, value, onChange }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
        <div className="relative">
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent pr-12"
                placeholder="0"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                inches
            </span>
        </div>
    </div>
);
