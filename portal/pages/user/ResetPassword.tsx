import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { UserAuthService } from '../../services/userAuthService';
import sastaLogo from '../../assets/logo.png';
import { Lock, AlertCircle, CheckCircle, Eye, EyeOff } from 'lucide-react';

export const ResetPassword: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [verifying, setVerifying] = useState(true);
    const [tokenValid, setTokenValid] = useState(false);
    const [email, setEmail] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    useEffect(() => {
        // Verify token on mount
        const verifyToken = async () => {
            if (!token) {
                setError('No reset token provided');
                setVerifying(false);
                return;
            }

            try {
                const response = await UserAuthService.verifyResetToken(token);
                setTokenValid(response.valid);
                setEmail(response.email);
            } catch (err: any) {
                setError(err.message || 'Invalid or expired reset token');
                setTokenValid(false);
            } finally {
                setVerifying(false);
            }
        };

        verifyToken();
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validation
        if (newPassword.length < 10) {
            setError('Password must be at least 10 characters long');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);

        try {
            await UserAuthService.resetPassword(token!, newPassword);

            // Redirect to login with success message
            navigate('/user/login', {
                state: { message: 'Password reset successfully! Please login with your new password.' }
            });
        } catch (err: any) {
            setError(err.message || 'Failed to reset password');
        } finally {
            setLoading(false);
        }
    };

    // Show loading state while verifying token
    if (verifying) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Verifying reset token...</p>
                </div>
            </div>
        );
    }

    // Show error if token is invalid
    if (!tokenValid) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
                    <div className="text-center mb-6">
                        <div className="flex items-center justify-center mb-4">
                            <img src={sastaLogo} alt="Sasta Darzi" className="h-24 w-auto" />
                        </div>
                    </div>

                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="text-red-800 font-semibold mb-1">Invalid or Expired Link</p>
                                <p className="text-red-700 text-sm">{error || 'This password reset link is invalid or has expired.'}</p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <Link
                            to="/user/forgot-password"
                            className="block w-full bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-black font-bold py-3 px-4 rounded-lg transition text-center shadow-lg"
                        >
                            Request New Reset Link
                        </Link>
                        <Link
                            to="/user/login"
                            className="block w-full text-center text-yellow-600 font-semibold hover:underline"
                        >
                            Back to Login
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="flex items-center justify-center mb-4">
                        <img src={sastaLogo} alt="Sasta Darzi" className="h-24 w-auto" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">Reset Password</h2>
                    <p className="text-gray-600">For: {email}</p>
                </div>

                {/* Success Icon */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                    <div className="flex items-center gap-3">
                        <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                        <p className="text-green-700 text-sm">Token verified! You can now set a new password.</p>
                    </div>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                            <p className="text-red-700">{error}</p>
                        </div>
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            <Lock className="w-4 h-4 inline mr-2" />
                            New Password
                        </label>
                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                required
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent pr-12"
                                placeholder="Enter new password (min 10 characters)"
                                minLength={6}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                            >
                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            <Lock className="w-4 h-4 inline mr-2" />
                            Confirm New Password
                        </label>
                        <div className="relative">
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                required
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent pr-12"
                                placeholder="Confirm new password"
                                minLength={6}
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                            >
                                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    {/* Password Strength Indicator */}
                    {newPassword.length > 0 && (
                        <div className="text-sm">
                            <div className="flex items-center gap-2 mb-1">
                                <div className={`flex-1 h-2 rounded ${newPassword.length < 6 ? 'bg-red-200' :
                                    newPassword.length < 10 ? 'bg-yellow-200' :
                                        'bg-green-200'
                                    }`}>
                                    <div className={`h-full rounded transition-all ${newPassword.length < 6 ? 'bg-red-500 w-1/3' :
                                        newPassword.length < 10 ? 'bg-yellow-500 w-2/3' :
                                            'bg-green-500 w-full'
                                        }`}></div>
                                </div>
                            </div>
                            <p className={`text-xs ${newPassword.length < 6 ? 'text-red-600' :
                                newPassword.length < 10 ? 'text-yellow-600' :
                                    'text-green-600'
                                }`}>
                                {newPassword.length < 6 ? 'Weak - Use at least 10 characters' :
                                    newPassword.length < 10 ? 'Good - Consider using more characters' :
                                        'Strong password'}
                            </p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-black font-bold py-3 px-4 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                    >
                        {loading ? 'Resetting Password...' : 'Reset Password'}
                    </button>
                </form>

                {/* Back to Login Link */}
                <div className="mt-6 text-center">
                    <Link to="/user/login" className="text-yellow-600 font-semibold hover:underline flex items-center justify-center gap-2">
                        <span>←</span> Back to Login
                    </Link>
                </div>
            </div>
        </div>
    );
};
