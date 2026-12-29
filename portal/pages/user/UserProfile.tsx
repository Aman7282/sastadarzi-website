import React, { useState, useEffect } from 'react';
import { UserAuthService } from '../../services/userAuthService';
import type { User } from '../../types';
import { User as UserIcon, Mail, Phone, MapPin, Camera, Save } from 'lucide-react';

export const UserProfile: React.FC = () => {
    const [user, setUser] = useState<User | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        city: '',
    });
    const [profileImage, setProfileImage] = useState<string>('');
    const [imagePreview, setImagePreview] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            const data = await UserAuthService.getProfile();
            setUser(data);
            setFormData({
                name: data.name,
                phone: data.phone,
                city: data.city || '',
            });
            setProfileImage(data.profileImage || '');
            setImagePreview(data.profileImage || '');
        } catch (err: any) {
            setError(err.message || 'Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setError('Please select an image file');
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setError('Image size must be less than 2MB');
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result as string);
            setError('');
        };
        reader.readAsDataURL(file);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setSaving(true);

        try {
            await UserAuthService.updateProfile({
                name: formData.name,
                phone: formData.phone,
                city: formData.city || undefined,
                profileImage: imagePreview || undefined,
            });
            setSuccess('Profile updated successfully!');
            loadProfile();
        } catch (err: any) {
            setError(err.message || 'Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="text-center py-12 text-gray-600">Loading profile...</div>;
    }

    return (
        <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-800">My Profile</h1>
                <p className="text-gray-600 mt-1">Manage your account information</p>
            </div>

            {/* Messages */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                    {error}
                </div>
            )}
            {success && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6">
                    {success}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Profile Image Section */}
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
                        <h2 className="text-lg font-bold text-gray-800 mb-4">Profile Picture</h2>

                        <div className="flex flex-col items-center">
                            <div className="relative">
                                <div className="w-40 h-40 rounded-full overflow-hidden bg-gray-100 border-4 border-yellow-400 shadow-lg">
                                    {imagePreview ? (
                                        <img
                                            src={imagePreview}
                                            alt="Profile"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <UserIcon className="w-20 h-20 text-gray-400" />
                                        </div>
                                    )}
                                </div>
                                <label className="absolute bottom-0 right-0 bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-black p-3 rounded-full cursor-pointer shadow-lg transition">
                                    <Camera className="w-5 h-5" />
                                    <input
                                        type="file"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleImageSelect}
                                    />
                                </label>
                            </div>
                            <p className="text-sm text-gray-500 mt-4 text-center">
                                Click camera icon to upload new photo
                            </p>
                            <p className="text-xs text-gray-400 mt-1">Max size: 2MB</p>
                        </div>
                    </div>

                    {/* Account Info */}
                    <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200 mt-6">
                        <h2 className="text-lg font-bold text-gray-800 mb-4">Account Info</h2>
                        <div className="space-y-3 text-sm">
                            <div className="flex items-center gap-2 text-gray-600">
                                <Mail className="w-4 h-4" />
                                <span className="font-medium">Email:</span>
                            </div>
                            <p className="text-gray-800 ml-6">{user?.email}</p>

                            <div className="text-xs text-gray-500 mt-4 pt-4 border-t border-gray-200">
                                Member since: {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Profile Form */}
                <div className="lg:col-span-2">
                    <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
                        <h2 className="text-lg font-bold text-gray-800 mb-6">Personal Information</h2>

                        <div className="space-y-4">
                            {/* Name */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <UserIcon className="w-4 h-4 inline mr-2" />
                                    Full Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                                    placeholder="Enter your full name"
                                />
                            </div>

                            {/* Phone */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <Phone className="w-4 h-4 inline mr-2" />
                                    Phone Number *
                                </label>
                                <input
                                    type="tel"
                                    required
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                                    placeholder="0300-1234567"
                                />
                            </div>

                            {/* City */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <MapPin className="w-4 h-4 inline mr-2" />
                                    City
                                </label>
                                <input
                                    type="text"
                                    value={formData.city}
                                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                                    placeholder="Karachi, Lahore, Islamabad, etc."
                                />
                            </div>

                            {/* Submit Button */}
                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-black font-bold py-3 px-6 rounded-lg shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Save className="w-5 h-5" />
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* Additional Info */}
                    <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 rounded-xl p-6 mt-6 border border-yellow-200">
                        <h3 className="font-bold text-gray-800 mb-2">Need to change your password?</h3>
                        <p className="text-sm text-gray-600">
                            For security reasons, password changes require email verification. Please contact support or use the "Forgot Password" option on the login page.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
