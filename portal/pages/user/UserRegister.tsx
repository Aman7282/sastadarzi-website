import SignupCaptcha from '../../../shared/SignupCaptcha';
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserAuthService } from '../../services/userAuthService';
import sastaLogo from '../../assets/logo.png';
import { Mail, Lock, User, Phone, MapPin, CheckCircle, AlertCircle } from 'lucide-react';
import { validateEmail, validatePhone, validatePassword, validatePasswordMatch, validateName } from '../../utils/validation';

export const UserRegister: React.FC = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
        city: '',
    });

    // Field-specific validation states
    const [fieldErrors, setFieldErrors] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
    });

    // Field touched states (to show validation only after user interacts)
    const [touched, setTouched] = useState({
        name: false,
        email: false,
        phone: false,
        password: false,
        confirmPassword: false,
    });

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Validate individual field
    const validateField = (field: string, value: string) => {
        let validationResult;

        switch (field) {
            case 'name':
                validationResult = validateName(value);
                break;
            case 'email':
                validationResult = validateEmail(value);
                break;
            case 'phone':
                validationResult = validatePhone(value);
                break;
            case 'password':
                validationResult = validatePassword(value);
                break;
            case 'confirmPassword':
                validationResult = validatePasswordMatch(formData.password, value);
                break;
            default:
                return;
        }

        setFieldErrors(prev => ({
            ...prev,
            [field]: validationResult.valid ? '' : (validationResult.error || '')
        }));
    };

    // Handle field blur (when user leaves the field)
    const handleBlur = (field: string) => {
        setTouched(prev => ({ ...prev, [field]: true }));
        validateField(field, formData[field as keyof typeof formData]);
    };

    // Handle field change
    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));

        // If field was already touched, validate on change
        if (touched[field as keyof typeof touched]) {
            validateField(field, value);
        }

        // Special case: revalidate confirmPassword when password changes
        if (field === 'password' && touched.confirmPassword) {
            validateField('confirmPassword', formData.confirmPassword);
        }
    };

    const [challenge, refresh] = useState(0);
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Mark all fields as touched
        setTouched({
            name: true,
            email: true,
            phone: true,
            password: true,
            confirmPassword: true,
        });

        // Validate all fields
        const nameValidation = validateName(formData.name);
        const emailValidation = validateEmail(formData.email);
        const phoneValidation = validatePhone(formData.phone);
        const passwordValidation = validatePassword(formData.password);
        const confirmPasswordValidation = validatePasswordMatch(formData.password, formData.confirmPassword);

        // Update all field errors
        setFieldErrors({
            name: nameValidation.valid ? '' : (nameValidation.error || ''),
            email: emailValidation.valid ? '' : (emailValidation.error || ''),
            phone: phoneValidation.valid ? '' : (phoneValidation.error || ''),
            password: passwordValidation.valid ? '' : (passwordValidation.error || ''),
            confirmPassword: confirmPasswordValidation.valid ? '' : (confirmPasswordValidation.error || ''),
        });

        // Check if any validation failed
        if (!nameValidation.valid || !emailValidation.valid || !phoneValidation.valid ||
            !passwordValidation.valid || !confirmPasswordValidation.valid) {
            setError('Please fix the errors above before submitting.');
            return;
        }

        setLoading(true);

        try {
            const fields = new FormData(e.currentTarget as HTMLFormElement);
            await UserAuthService.register({
                captchaId: String(fields.get('captchaId') || ''),
                captchaAnswer: String(fields.get('captchaAnswer') || ''),
                name: formData.name,
                email: formData.email,
                phone: formData.phone,
                password: formData.password,
                city: formData.city || undefined,
            });

            navigate('/user/login', {
                state: { message: 'Registration successful! Please login.' },
            });
        } catch (err: any) {
            refresh(n => n+1);
            // Check if it's a duplicate email error
            if (err.message && err.message.includes('already registered')) {
                setFieldErrors(prev => ({ ...prev, email: err.message }));
                setError('');
            } else {
                setError(err.message || 'Registration failed');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="flex items-center justify-center mb-4">
                        <img src={sastaLogo} alt="Sasta Darzi" className="h-24 w-auto" />
                    </div>
                    <p className="text-gray-600">Create your account</p>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
                        {error}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Name Field */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            <User className="w-4 h-4 inline mr-2" />
                            Full Name *
                        </label>
                        <div className="relative">
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) => handleChange('name', e.target.value)}
                                onBlur={() => handleBlur('name')}
                                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent ${touched.name && fieldErrors.name
                                    ? 'border-red-300 bg-red-50'
                                    : touched.name && !fieldErrors.name
                                        ? 'border-green-300 bg-green-50'
                                        : 'border-gray-300'
                                    }`}
                                placeholder="Enter your full name"
                            />
                            {touched.name && !fieldErrors.name && (
                                <CheckCircle className="absolute right-3 top-3.5 w-5 h-5 text-green-500" />
                            )}
                            {touched.name && fieldErrors.name && (
                                <AlertCircle className="absolute right-3 top-3.5 w-5 h-5 text-red-500" />
                            )}
                        </div>
                        {touched.name && fieldErrors.name && (
                            <p className="text-red-600 text-xs mt-1 ml-1">{fieldErrors.name}</p>
                        )}
                    </div>

                    {/* Email Field */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            <Mail className="w-4 h-4 inline mr-2" />
                            Email *
                        </label>
                        <div className="relative">
                            <input
                                type="email"
                                required
                                value={formData.email}
                                onChange={(e) => handleChange('email', e.target.value)}
                                onBlur={() => handleBlur('email')}
                                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent ${touched.email && fieldErrors.email
                                    ? 'border-red-300 bg-red-50'
                                    : touched.email && !fieldErrors.email
                                        ? 'border-green-300 bg-green-50'
                                        : 'border-gray-300'
                                    }`}
                                placeholder="your@email.com"
                            />
                            {touched.email && !fieldErrors.email && (
                                <CheckCircle className="absolute right-3 top-3.5 w-5 h-5 text-green-500" />
                            )}
                            {touched.email && fieldErrors.email && (
                                <AlertCircle className="absolute right-3 top-3.5 w-5 h-5 text-red-500" />
                            )}
                        </div>
                        {touched.email && fieldErrors.email && (
                            <p className="text-red-600 text-xs mt-1 ml-1">{fieldErrors.email}</p>
                        )}
                    </div>

                    {/* Phone Field */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            <Phone className="w-4 h-4 inline mr-2" />
                            Phone *
                        </label>
                        <div className="relative">
                            <input
                                type="tel"
                                required
                                value={formData.phone}
                                onChange={(e) => handleChange('phone', e.target.value)}
                                onBlur={() => handleBlur('phone')}
                                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent ${touched.phone && fieldErrors.phone
                                    ? 'border-red-300 bg-red-50'
                                    : touched.phone && !fieldErrors.phone
                                        ? 'border-green-300 bg-green-50'
                                        : 'border-gray-300'
                                    }`}
                                placeholder="+92 300 1234567 or 0300-1234567"
                            />
                            {touched.phone && !fieldErrors.phone && (
                                <CheckCircle className="absolute right-3 top-3.5 w-5 h-5 text-green-500" />
                            )}
                            {touched.phone && fieldErrors.phone && (
                                <AlertCircle className="absolute right-3 top-3.5 w-5 h-5 text-red-500" />
                            )}
                        </div>
                        {touched.phone && fieldErrors.phone && (
                            <p className="text-red-600 text-xs mt-1 ml-1">{fieldErrors.phone}</p>
                        )}
                        {!touched.phone && (
                            <p className="text-gray-500 text-xs mt-1 ml-1">International: +1 234 567 8900, +92 300 1234567, etc.</p>
                        )}
                    </div>

                    {/* City Field */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            <MapPin className="w-4 h-4 inline mr-2" />
                            City
                        </label>
                        <input
                            type="text"
                            value={formData.city}
                            onChange={(e) => handleChange('city', e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                            placeholder="Karachi, Lahore, etc."
                        />
                    </div>

                    {/* Password Field */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            <Lock className="w-4 h-4 inline mr-2" />
                            Password *
                        </label>
                        <div className="relative">
                            <input
                                type="password"
                                required
                                value={formData.password}
                                onChange={(e) => handleChange('password', e.target.value)}
                                onBlur={() => handleBlur('password')}
                                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent ${touched.password && fieldErrors.password
                                    ? 'border-red-300 bg-red-50'
                                    : touched.password && !fieldErrors.password
                                        ? 'border-green-300 bg-green-50'
                                        : 'border-gray-300'
                                    }`}
                                placeholder="At least 10 characters"
                                minLength={6}
                            />
                            {touched.password && !fieldErrors.password && (
                                <CheckCircle className="absolute right-3 top-3.5 w-5 h-5 text-green-500" />
                            )}
                            {touched.password && fieldErrors.password && (
                                <AlertCircle className="absolute right-3 top-3.5 w-5 h-5 text-red-500" />
                            )}
                        </div>
                        {touched.password && fieldErrors.password && (
                            <p className="text-red-600 text-xs mt-1 ml-1">{fieldErrors.password}</p>
                        )}
                    </div>

                    {/* Confirm Password Field */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            <Lock className="w-4 h-4 inline mr-2" />
                            Confirm Password *
                        </label>
                        <div className="relative">
                            <input
                                type="password"
                                required
                                value={formData.confirmPassword}
                                onChange={(e) => handleChange('confirmPassword', e.target.value)}
                                onBlur={() => handleBlur('confirmPassword')}
                                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent ${touched.confirmPassword && fieldErrors.confirmPassword
                                    ? 'border-red-300 bg-red-50'
                                    : touched.confirmPassword && !fieldErrors.confirmPassword
                                        ? 'border-green-300 bg-green-50'
                                        : 'border-gray-300'
                                    }`}
                                placeholder="Re-enter password"
                            />
                            {touched.confirmPassword && !fieldErrors.confirmPassword && (
                                <CheckCircle className="absolute right-3 top-3.5 w-5 h-5 text-green-500" />
                            )}
                            {touched.confirmPassword && fieldErrors.confirmPassword && (
                                <AlertCircle className="absolute right-3 top-3.5 w-5 h-5 text-red-500" />
                            )}
                        </div>
                        {touched.confirmPassword && fieldErrors.confirmPassword && (
                            <p className="text-red-600 text-xs mt-1 ml-1">{fieldErrors.confirmPassword}</p>
                        )}
                    </div>

                    <SignupCaptcha key={challenge} />
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-black font-bold py-3 px-4 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                    >
                        {loading ? 'Creating Account...' : 'Create Account'}
                    </button>
                </form>

                {/* Login Link */}
                <div className="mt-6 text-center">
                    <p className="text-gray-600">
                        Already have an account?{' '}
                        <Link to="/user/login" className="text-yellow-600 font-semibold hover:underline">
                            Login here
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};
