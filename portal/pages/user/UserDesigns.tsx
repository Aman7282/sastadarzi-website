import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DesignService } from '../../services/designService';
import type { Design, DesignCategory } from '../../types';
import { Image as ImageIcon, Plus, Heart, MessageCircle, Upload, Bookmark, Tag, User } from 'lucide-react';

const categories: DesignCategory[] = ['Traditional', 'Modern', 'Casual', 'Formal', 'Bridal', 'Fusion', 'Lawn', 'Abaya'];

export const UserDesigns: React.FC = () => {
    const [searchParams] = useSearchParams();
    const [designs, setDesigns] = useState<Design[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'browse' | 'my' | 'saved'>(
        (searchParams.get('tab') as any) === 'my' ? 'my' :
            (searchParams.get('tab') as any) === 'saved' ? 'saved' : 'browse'
    );
    const [selectedCategory, setSelectedCategory] = useState<DesignCategory | 'All'>('All');

    useEffect(() => {
        const tab = searchParams.get('tab');
        console.log('[UserDesigns] URL param tab:', tab);
        if (tab && ['browse', 'my', 'saved'].includes(tab)) {
            console.log('[UserDesigns] Setting activeTab to:', tab);
            setActiveTab(tab as any);
        }
    }, [searchParams]);

    useEffect(() => {
        console.log('[UserDesigns] activeTab or selectedCategory changed');
        console.log('[UserDesigns] Current activeTab:', activeTab);
        console.log('[UserDesigns] Current selectedCategory:', selectedCategory);
        loadDesigns();
    }, [activeTab, selectedCategory]);

    const loadDesigns = async () => {
        setLoading(true);
        setDesigns([]); // Clear stale data immediately when switching tabs
        console.log('[UserDesigns] Loading designs for tab:', activeTab);
        try {
            let data: Design[];
            if (activeTab === 'browse') {
                data = await DesignService.browse({
                    category: selectedCategory === 'All' ? undefined : selectedCategory,
                });
            } else if (activeTab === 'my') {
                data = await DesignService.getUserDesigns();
            } else {
                console.log('[UserDesigns] Fetching saved designs...');
                data = await DesignService.getSavedDesigns();
                console.log('[UserDesigns] Saved designs received:', data.length, data);
            }
            console.log('[UserDesigns] Setting designs:', data.length);
            setDesigns(data);
        } catch (err) {
            console.error('Failed to load designs:', err);
            setDesigns([]); // Ensure empty on error — don't show stale data
        } finally {
            setLoading(false);
        }
    };


    const handleLike = async (id: string, e: React.MouseEvent) => {
        e.preventDefault();
        try {
            await DesignService.toggleLike(id);
            // Optimistic update or reload
            loadDesigns();
        } catch (err: any) {
            alert(err.message || 'Failed to like design');
        }
    };

    const handleSave = async (id: string, e: React.MouseEvent) => {
        e.preventDefault();
        try {
            await DesignService.toggleSave(id);
            loadDesigns();
        } catch (err: any) {
            alert(err.message || 'Failed to save design');
        }
    };

    return (
        <div className="max-w-7xl mx-auto pb-20">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Design Library</h1>
                    <p className="text-gray-600 mt-1">Browse and share design inspirations</p>
                </div>
                <Link
                    to="/user/designs/upload"
                    className="flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-black font-bold px-6 py-3 rounded-lg shadow-lg transition"
                >
                    <Upload className="w-5 h-5" />
                    <span className="hidden md:inline">Upload Design</span>
                </Link>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6 border-b border-gray-200 overflow-x-auto">
                <button
                    onClick={() => setActiveTab('browse')}
                    className={`px-6 py-3 font-semibold transition whitespace-nowrap ${activeTab === 'browse'
                        ? 'border-b-2 border-yellow-500 text-yellow-600'
                        : 'text-gray-600 hover:text-gray-800'
                        }`}
                >
                    Browse All
                </button>
                <button
                    onClick={() => setActiveTab('my')}
                    className={`px-6 py-3 font-semibold transition whitespace-nowrap ${activeTab === 'my'
                        ? 'border-b-2 border-yellow-500 text-yellow-600'
                        : 'text-gray-600 hover:text-gray-800'
                        }`}
                >
                    My Uploads
                </button>
                <button
                    onClick={() => setActiveTab('saved')}
                    className={`px-6 py-3 font-semibold transition whitespace-nowrap ${activeTab === 'saved'
                        ? 'border-b-2 border-yellow-500 text-yellow-600'
                        : 'text-gray-600 hover:text-gray-800'
                        }`}
                >
                    Saved Designs
                </button>
            </div>

            {/* Category Filter */}
            {activeTab === 'browse' && (
                <div className="flex gap-2 mb-6 overflow-x-auto pb-2 scrollbar-hide">
                    <button
                        onClick={() => setSelectedCategory('All')}
                        className={`px-4 py-2 rounded-full font-medium transition whitespace-nowrap ${selectedCategory === 'All'
                            ? 'bg-black text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        All
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-4 py-2 rounded-full font-medium transition whitespace-nowrap ${selectedCategory === cat
                                ? 'bg-black text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            )}

            {/* Designs Grid */}
            {loading ? (
                <div className="text-center py-12 text-gray-600">Loading designs...</div>
            ) : designs.length === 0 ? (
                <div className="bg-white rounded-xl shadow-md p-12 text-center border border-gray-200">
                    <ImageIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-700 mb-2">No designs found</h3>
                    <p className="text-gray-500 mb-6">
                        {activeTab === 'my' ? 'Upload your first design' : 'No designs available in this category'}
                    </p>
                    {activeTab === 'my' && (
                        <Link
                            to="/user/designs/upload"
                            className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-yellow-600 text-black font-bold px-6 py-3 rounded-lg shadow-lg hover:from-yellow-500 hover:to-yellow-700 transition"
                        >
                            <Plus className="w-5 h-5" />
                            Upload Design
                        </Link>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {designs.map((design) => (
                        <Link
                            key={design.id}
                            to={`/user/designs/${design.id}`}
                            className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition group border border-gray-200 flex flex-col"
                        >
                            <div className="aspect-[4/5] bg-gray-100 relative overflow-hidden">
                                {design.imageUrl ? (
                                    <img
                                        loading="lazy"
                                        src={design.imageUrl}
                                        alt={design.title}
                                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <ImageIcon className="w-16 h-16 text-gray-300" />
                                    </div>
                                )}

                                <div className="absolute top-2 right-2 flex flex-col gap-2">
                                    <button
                                        onClick={(e) => handleSave(design.id, e)}
                                        className={`p-2 rounded-full shadow-lg backdrop-blur-sm transition ${design.isSavedByCurrentUser
                                            ? 'bg-yellow-500 text-white'
                                            : 'bg-white/90 text-gray-600 hover:bg-yellow-500 hover:text-white'
                                            }`}
                                    >
                                        <Bookmark className={`w-4 h-4 ${design.isSavedByCurrentUser ? 'fill-current' : ''}`} />
                                    </button>
                                </div>

                                {design.usageCount > 0 && (
                                    <div className="absolute top-2 left-2 bg-black/70 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-full flex items-center gap-1 font-medium">
                                        <Tag className="w-3 h-3 text-yellow-400" />
                                        Used in {design.usageCount} orders
                                    </div>
                                )}
                            </div>

                            <div className="p-4 flex-1 flex flex-col">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <h3 className="font-bold text-gray-800 truncate pr-2">{design.title}</h3>
                                        <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                                            <User className="w-3 h-3" />
                                            {design.userName || 'Unknown'}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs font-semibold bg-gray-100 px-2 py-1 rounded text-gray-600">
                                        {design.category}
                                    </div>
                                </div>

                                {/* Tags */}
                                {design.tags && design.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mb-3">
                                        {design.tags.slice(0, 3).map((tag, i) => (
                                            <span key={i} className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-100">
                                                #{tag}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <div className="mt-auto pt-3 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
                                    <button
                                        onClick={(e) => handleLike(design.id, e)}
                                        className={`flex items-center gap-1 transition ${design.isLikedByCurrentUser ? 'text-red-500' : 'hover:text-red-500'}`}
                                    >
                                        <Heart className={`w-4 h-4 ${design.isLikedByCurrentUser ? 'fill-current' : ''}`} />
                                        {design.likesCount}
                                    </button>

                                    <span className="flex items-center gap-1 hover:text-blue-500 transition">
                                        <MessageCircle className="w-4 h-4" />
                                        {design.commentsCount}
                                    </span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
};
