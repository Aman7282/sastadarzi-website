import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DesignService } from '../../services/designService';
import type { Design, DesignComment } from '../../types';
import { ArrowLeft, Heart, MessageCircle, Send, Trash2, User, Bookmark, CheckCircle, Image as ImageIcon } from 'lucide-react';

export const UserDesignDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [design, setDesign] = useState<(Design & { comments: DesignComment[] }) | null>(null);
    const [loading, setLoading] = useState(true);
    const [commentText, setCommentText] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (id) {
            loadDesign(id);
        }
    }, [id]);

    const loadDesign = async (designId: string) => {
        try {
            const data = await DesignService.getById(designId);
            setDesign(data);
        } catch (err) {
            console.error('Failed to load design:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleLike = async () => {
        if (!design) return;
        try {
            const { liked } = await DesignService.toggleLike(design.id);
            setDesign(prev => prev ? {
                ...prev,
                isLikedByCurrentUser: liked,
                likesCount: liked ? prev.likesCount + 1 : prev.likesCount - 1
            } : null);
        } catch (err) {
            alert('Failed to like design');
        }
    };

    const handleSave = async () => {
        if (!design) return;
        try {
            const { saved } = await DesignService.toggleSave(design.id);
            setDesign(prev => prev ? {
                ...prev,
                isSavedByCurrentUser: saved
            } : null);
        } catch (err) {
            alert('Failed to save design');
        }
    };

    const handleSubmitComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!design || !commentText.trim()) return;

        setSubmitting(true);
        try {
            await DesignService.addComment(design.id, commentText);
            setCommentText('');
            loadDesign(design.id); // Reload to get new comment
        } catch (err) {
            alert('Failed to post comment');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="flex justify-center p-10">Loading design...</div>;
    if (!design) return <div className="p-10 text-center">Design not found</div>;

    return (
        <div className="max-w-5xl mx-auto p-4 md:p-8 pb-20">
            <button
                onClick={() => navigate('/user/designs')}
                className="flex items-center gap-2 text-gray-600 hover:text-black mb-6 transition"
            >
                <ArrowLeft size={20} /> Back to Library
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Image Section */}
                <div className="bg-white rounded-3xl shadow-lg border border-gray-100 overflow-hidden">
                    <img
                        src={design.imageUrl}
                        alt={design.title}
                        className="w-full h-auto object-cover max-h-[600px]"
                    />
                </div>

                {/* Info & Interaction Section */}
                <div className="flex flex-col h-full space-y-6">
                    <div className="bg-white p-6 rounded-3xl shadow-md border border-gray-100">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900">{design.title}</h1>
                                <p className="text-gray-500 font-medium">{design.category}</p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={handleSave}
                                    className={`flex flex-col items-center gap-1 p-2 rounded-xl transition ${design.isSavedByCurrentUser ? 'bg-yellow-50 text-yellow-600' : 'bg-gray-50 text-gray-400 hover:text-yellow-500'
                                        }`}
                                    title={design.isSavedByCurrentUser ? 'Unsave' : 'Save to My Designs'}
                                >
                                    <Bookmark className={`w-6 h-6 ${design.isSavedByCurrentUser ? 'fill-current' : ''}`} />
                                    <span className="text-[10px] font-bold uppercase">{design.isSavedByCurrentUser ? 'Saved' : 'Save'}</span>
                                </button>
                                <button
                                    onClick={handleLike}
                                    className={`flex flex-col items-center gap-1 p-2 rounded-xl transition ${design.isLikedByCurrentUser ? 'bg-red-50 text-red-500' : 'bg-gray-50 text-gray-400 hover:text-red-400'
                                        }`}
                                >
                                    <Heart className={`w-6 h-6 ${design.isLikedByCurrentUser ? 'fill-current' : ''}`} />
                                    <span className="text-xs font-bold">{design.likesCount}</span>
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center gap-4 mb-6 text-sm">
                            <div className="flex items-center gap-1 text-green-600 font-bold bg-green-50 px-3 py-1.5 rounded-xl border border-green-100">
                                <CheckCircle size={14} />
                                Used in {design.usage_count || design.usageCount || 0} orders
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col sm:flex-row gap-3 mb-6">
                            <button
                                onClick={() => {
                                    if (confirm(`Do you want to start a new order with "${design.title}"?`)) {
                                        // Simple simulation of ordering
                                        alert('Redirecting to order creation... (Feature coming soon)');
                                    }
                                }}
                                className="flex-1 bg-black text-white font-bold py-3 px-6 rounded-2xl shadow-lg hover:bg-gray-800 transition flex items-center justify-center gap-2"
                            >
                                <Send className="w-5 h-5 rotate-45" />
                                Order Now
                            </button>
                            <button
                                onClick={() => {
                                    alert(`"${design.title}" set as your reference image for future orders.`);
                                }}
                                className="flex-1 bg-white text-black border-2 border-gray-200 font-bold py-3 px-6 rounded-2xl hover:border-black transition flex items-center justify-center gap-2"
                            >
                                <ImageIcon className="w-5 h-5" />
                                Use as Reference
                            </button>
                        </div>

                        <div className="space-y-2 mb-6">
                            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">About this design</h3>
                            <p className="text-gray-600 leading-relaxed">{design.description || 'No description provided.'}</p>
                        </div>

                        {design.tags && design.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-6">
                                {design.tags.map(tag => (
                                    <span key={tag} className="text-xs font-semibold bg-gray-100 text-gray-600 px-3 py-1 rounded-full border border-gray-200">
                                        #{tag}
                                    </span>
                                ))}
                            </div>
                        )}

                        <div className="flex items-center gap-2 text-xs text-gray-400 uppercase font-bold tracking-wider pt-4 border-t border-gray-50">
                            <span className="bg-gray-100 px-2 py-1 rounded">By {design.userName || 'Unknown'}</span>
                            <span>•</span>
                            <span>{new Date((design.createdAt || Date.now() / 1000) * 1000).toLocaleDateString()}</span>
                        </div>
                    </div>

                    {/* Comments Section */}
                    <div className="bg-white p-6 rounded-3xl shadow-md border border-gray-100 flex-1 flex flex-col">
                        <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                            <MessageCircle className="w-5 h-5" />
                            Comments ({design.commentsCount})
                        </h3>

                        <div className="flex-1 overflow-y-auto max-h-[400px] space-y-4 mb-4 pr-2 custom-scrollbar">
                            {design.comments.length === 0 ? (
                                <p className="text-center text-gray-400 py-10 italic">No comments yet. Be the first to share your thoughts!</p>
                            ) : (
                                design.comments.map(comment => (
                                    <div key={comment.id} className="bg-gray-50 p-4 rounded-2xl">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="font-bold text-sm text-gray-800">{comment.userName}</span>
                                            <span className="text-xs text-gray-400">{new Date(comment.createdAt * 1000).toLocaleDateString()}</span>
                                        </div>
                                        <p className="text-gray-700 text-sm">{comment.comment}</p>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Comment Input */}
                        <form onSubmit={handleSubmitComment} className="relative mt-auto">
                            <input
                                type="text"
                                value={commentText}
                                onChange={e => setCommentText(e.target.value)}
                                placeholder="Add a comment..."
                                className="w-full p-4 pr-12 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:bg-white transition"
                            />
                            <button
                                type="submit"
                                disabled={submitting || !commentText.trim()}
                                className="absolute right-2 top-2 p-2 bg-black text-white rounded-xl hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};
