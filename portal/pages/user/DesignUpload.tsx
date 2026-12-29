import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DesignService } from '../../services/designService';
import type { DesignCategory } from '../../types';
import { Upload, ArrowLeft, Image as ImageIcon, X } from 'lucide-react';

const categories: DesignCategory[] = ['Traditional', 'Modern', 'Casual', 'Formal', 'Bridal', 'Fusion', 'Lawn', 'Abaya'];

export const DesignUpload: React.FC = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        category: 'Modern' as DesignCategory,
        visibility: 'Public' as 'Public' | 'Private',
        tags: '',
    });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            setError('Please select an image file');
            return;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            setError('Image size must be less than 5MB');
            return;
        }

        setImageFile(file);
        setError('');

        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!imagePreview) {
            setError('Please select an image');
            return;
        }

        setError('');
        setLoading(true);

        try {
            await DesignService.upload({
                title: formData.title,
                description: formData.description || undefined,
                category: formData.category,
                imageUrl: imagePreview, // Base64 image
                visibility: formData.visibility,
                tags: formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag !== ''),
            });
            navigate('/user/designs');
        } catch (err: any) {
            setError(err.message || 'Failed to upload design');
        } finally {
            setLoading(false);
        }
    };

    const removeImage = () => {
        setImageFile(null);
        setImagePreview('');
    };

    return (
        <div className="max-w-4xl mx-auto pb-24">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
                <button
                    onClick={() => navigate('/user/designs')}
                    className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                    <ArrowLeft className="w-6 h-6" />
                </button>
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Upload Design</h1>
                    <p className="text-gray-600 mt-1">Share your fashion inspiration with the community</p>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Image Upload - Pinterest Style */}
                <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
                    <h2 className="text-lg font-bold text-gray-800 mb-4">Design Image *</h2>

                    {!imagePreview ? (
                        <label className="flex flex-col items-center justify-center w-full h-96 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-yellow-500 hover:bg-gray-50 transition">
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <Upload className="w-16 h-16 text-gray-400 mb-4" />
                                <p className="mb-2 text-lg font-semibold text-gray-700">
                                    Click to upload design image
                                </p>
                                <p className="text-sm text-gray-500">PNG, JPG, JPEG (MAX. 5MB)</p>
                                <p className="text-xs text-gray-400 mt-2">Fashion, dress, or clothing related images only</p>
                            </div>
                            <input
                                type="file"
                                className="hidden"
                                accept="image/*"
                                onChange={handleImageSelect}
                            />
                        </label>
                    ) : (
                        <div className="relative">
                            <img
                                src={imagePreview}
                                alt="Preview"
                                className="w-full h-auto max-h-[500px] object-contain rounded-xl border border-gray-200"
                            />
                            <button
                                type="button"
                                onClick={removeImage}
                                className="absolute top-4 right-4 bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg transition"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    )}
                </div>

                {/* Design Details */}
                <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200 space-y-4">
                    <h2 className="text-lg font-bold text-gray-800 mb-4">Design Details</h2>

                    {/* Title */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Title *
                        </label>
                        <input
                            type="text"
                            required
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                            placeholder="e.g., Elegant Bridal Lehenga, Modern Sharara Design"
                            maxLength={200}
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Description
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                            placeholder="Describe the design, fabric, occasion, or any special details..."
                            rows={4}
                        />
                    </div>

                    {/* Category */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Category *
                        </label>
                        <select
                            required
                            value={formData.category}
                            onChange={(e) => setFormData({ ...formData, category: e.target.value as DesignCategory })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                        >
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Visibility */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Visibility
                        </label>
                        <div className="flex gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="visibility"
                                    value="Public"
                                    checked={formData.visibility === 'Public'}
                                    onChange={(e) => setFormData({ ...formData, visibility: e.target.value as 'Public' | 'Private' })}
                                    className="w-4 h-4 text-yellow-600 focus:ring-yellow-500"
                                />
                                <span className="text-gray-700">Public - Everyone can see</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="visibility"
                                    value="Private"
                                    checked={formData.visibility === 'Private'}
                                    onChange={(e) => setFormData({ ...formData, visibility: e.target.value as 'Public' | 'Private' })}
                                    className="w-4 h-4 text-yellow-600 focus:ring-yellow-500"
                                />
                                <span className="text-gray-700">Private - Only you can see</span>
                            </label>
                        </div>
                    </div>

                    {/* Tags */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Tags (comma separated)
                        </label>
                        <input
                            type="text"
                            value={formData.tags}
                            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                            placeholder="e.g., Eid, Wedding, Party, Summer, Office"
                        />
                        <p className="text-xs text-gray-500 mt-1">Help others find your design by adding relevant tags</p>
                    </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex gap-4">
                    <button
                        type="button"
                        onClick={() => navigate('/user/designs')}
                        className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 px-6 rounded-lg transition"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading || !imagePreview}
                        className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-black font-bold py-3 px-6 rounded-lg shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Upload className="w-5 h-5" />
                        {loading ? 'Uploading...' : 'Upload Design'}
                    </button>
                </div>
            </form>
        </div>
    );
};
