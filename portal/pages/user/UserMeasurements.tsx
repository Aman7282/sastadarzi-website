import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SavedMeasurementsService } from '../../services/savedMeasurementsService';
import type { SavedMeasurementSet } from '../../types';
import { Plus, Ruler, Star, Trash2, Edit } from 'lucide-react';

export const UserMeasurements: React.FC = () => {
    const [measurements, setMeasurements] = useState<SavedMeasurementSet[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadMeasurements();
    }, []);

    const loadMeasurements = async () => {
        try {
            const data = await SavedMeasurementsService.getAll();
            setMeasurements(data);
        } catch (err) {
            console.error('Failed to load measurements:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this measurement set?')) return;

        try {
            await SavedMeasurementsService.delete(id);
            loadMeasurements();
        } catch (err: any) {
            alert(err.message || 'Failed to delete');
        }
    };

    const handleSetDefault = async (id: string) => {
        try {
            await SavedMeasurementsService.setDefault(id);
            loadMeasurements();
        } catch (err: any) {
            alert(err.message || 'Failed to set default');
        }
    };

    if (loading) {
        return <div className="text-center py-12 text-gray-600">Loading measurements...</div>;
    }

    return (
        <div className="max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">My Measurements</h1>
                    <p className="text-gray-600 mt-1">Manage your saved measurement sets</p>
                </div>
                <Link
                    to="/user/measurements/new"
                    className="flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-black font-bold px-6 py-3 rounded-lg shadow-lg transition"
                >
                    <Plus className="w-5 h-5" />
                    Add New
                </Link>
            </div>

            {/* Measurements Grid */}
            {measurements.length === 0 ? (
                <div className="bg-white rounded-xl shadow-md p-12 text-center border border-gray-200">
                    <Ruler className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-700 mb-2">No measurements saved yet</h3>
                    <p className="text-gray-500 mb-6">Start by adding your first measurement set</p>
                    <Link
                        to="/user/measurements/new"
                        className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-yellow-600 text-black font-bold px-6 py-3 rounded-lg shadow-lg hover:from-yellow-500 hover:to-yellow-700 transition"
                    >
                        <Plus className="w-5 h-5" />
                        Add Measurement
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {measurements.map((measurement) => (
                        <div
                            key={measurement.id}
                            className="bg-white rounded-xl shadow-md p-6 border border-gray-200 hover:shadow-lg transition"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <Ruler className="w-5 h-5 text-yellow-600" />
                                    <h3 className="font-bold text-lg text-gray-800">{measurement.label}</h3>
                                </div>
                                {measurement.isDefault && (
                                    <span className="flex items-center gap-1 bg-yellow-100 text-yellow-800 text-xs font-semibold px-2 py-1 rounded-full border border-yellow-300">
                                        <Star className="w-3 h-3 fill-current" />
                                        Default
                                    </span>
                                )}
                            </div>

                            <div className="space-y-2 mb-4 text-sm text-gray-600">
                                <div className="flex justify-between">
                                    <span>Shirt measurements:</span>
                                    <span className="font-semibold text-gray-800">
                                        {Object.keys(measurement.shirt || {}).length} fields
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Trouser measurements:</span>
                                    <span className="font-semibold text-gray-800">
                                        {Object.keys(measurement.trouser || {}).length} fields
                                    </span>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                {!measurement.isDefault && (
                                    <button
                                        onClick={() => handleSetDefault(measurement.id)}
                                        className="flex-1 flex items-center justify-center gap-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-3 py-2 rounded-lg transition text-sm"
                                    >
                                        <Star className="w-4 h-4" />
                                        Set Default
                                    </button>
                                )}
                                <Link
                                    to={`/user/measurements/edit/${measurement.id}`}
                                    className="flex-1 flex items-center justify-center gap-1 bg-blue-100 hover:bg-blue-200 text-blue-700 font-medium px-3 py-2 rounded-lg transition text-sm"
                                >
                                    <Edit className="w-4 h-4" />
                                    Edit
                                </Link>
                                <button
                                    onClick={() => handleDelete(measurement.id)}
                                    className="flex items-center justify-center gap-1 bg-red-100 hover:bg-red-200 text-red-700 font-medium px-3 py-2 rounded-lg transition text-sm"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
