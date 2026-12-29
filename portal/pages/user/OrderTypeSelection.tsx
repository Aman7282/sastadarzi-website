import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Image, Scissors, ArrowRight, Sparkles, Package } from 'lucide-react';

export const OrderTypeSelection: React.FC = () => {
    const navigate = useNavigate();

    const handleLibraryOrder = () => {
        // Navigate to design library
        navigate('/user/designs?order=true');
    };

    const handleCustomOrder = () => {
        // Create a custom order directly (no design)
        navigate('/user/orders/custom');
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center px-4">
            <div className="max-w-5xl w-full">
                {/* Header */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-3xl mb-6 shadow-2xl">
                        <Package className="w-10 h-10 text-black" />
                    </div>
                    <h1 className="text-4xl font-black text-gray-900 mb-3">
                        Start Your Order
                    </h1>
                    <p className="text-xl text-gray-600">
                        Choose how you'd like to proceed with your tailoring order
                    </p>
                </div>

                {/* Two Options */}
                <div className="grid md:grid-cols-2 gap-8">
                    {/* Option 1: Library Design */}
                    <button
                        onClick={handleLibraryOrder}
                        className="group relative bg-white rounded-3xl shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 border-gray-100 hover:border-yellow-400 p-8 text-left hover:scale-[1.02]"
                    >
                        {/* Decorative gradient background */}
                        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500" />

                        <div className="relative">
                            {/* Icon */}
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl mb-6 group-hover:scale-110 transition-transform shadow-lg">
                                <Image className="w-8 h-8 text-white" />
                            </div>

                            {/* Badge */}
                            <div className="inline-flex items-center gap-1 bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-xs font-bold mb-4">
                                <Sparkles className="w-3 h-3" />
                                POPULAR CHOICE
                            </div>

                            {/* Title */}
                            <h2 className="text-2xl font-black text-gray-900 mb-3">
                                Order from Our Library
                            </h2>

                            {/* Description */}
                            <p className="text-gray-600 mb-6 leading-relaxed">
                                Browse our extensive collection of designs and select one that matches your style.
                                Perfect for trying trending designs and getting inspiration.
                            </p>

                            {/* Features */}
                            <ul className="space-y-3 mb-6">
                                <li className="flex items-center gap-3 text-sm text-gray-700">
                                    <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                                        <div className="w-2 h-2 rounded-full bg-purple-500" />
                                    </div>
                                    Browse 100+ ready-made designs
                                </li>
                                <li className="flex items-center gap-3 text-sm text-gray-700">
                                    <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                                        <div className="w-2 h-2 rounded-full bg-purple-500" />
                                    </div>
                                    Filter by category, style & occasion
                                </li>
                                <li className="flex items-center gap-3 text-sm text-gray-700">
                                    <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                                        <div className="w-2 h-2 rounded-full bg-purple-500" />
                                    </div>
                                    See design popularity & reviews
                                </li>
                            </ul>

                            {/* Button */}
                            <div className="flex items-center gap-2 text-purple-600 font-bold group-hover:gap-4 transition-all">
                                Browse Designs
                                <ArrowRight className="w-5 h-5" />
                            </div>
                        </div>
                    </button>

                    {/* Option 2: Custom/Own Fabric */}
                    <button
                        onClick={handleCustomOrder}
                        className="group relative bg-white rounded-3xl shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 border-gray-100 hover:border-yellow-400 p-8 text-left hover:scale-[1.02]"
                    >
                        {/* Decorative gradient background */}
                        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500" />

                        <div className="relative">
                            {/* Icon */}
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl mb-6 group-hover:scale-110 transition-transform shadow-lg">
                                <Scissors className="w-8 h-8 text-white" />
                            </div>

                            {/* Badge */}
                            <div className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-bold mb-4">
                                <Scissors className="w-3 h-3" />
                                CUSTOM ORDER
                            </div>

                            {/* Title */}
                            <h2 className="text-2xl font-black text-gray-900 mb-3">
                                I Have My Own Fabric
                            </h2>

                            {/* Description */}
                            <p className="text-gray-600 mb-6 leading-relaxed">
                                Bring your own fabric and design. We'll stitch it exactly as you want.
                                Ideal for unique pieces or when you already have materials.
                            </p>

                            {/* Features */}
                            <ul className="space-y-3 mb-6">
                                <li className="flex items-center gap-3 text-sm text-gray-700">
                                    <div className="w-5 h-5 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                                        <div className="w-2 h-2 rounded-full bg-yellow-500" />
                                    </div>
                                    Use your own fabric & materials
                                </li>
                                <li className="flex items-center gap-3 text-sm text-gray-700">
                                    <div className="w-5 h-5 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                                        <div className="w-2 h-2 rounded-full bg-yellow-500" />
                                    </div>
                                    Describe your custom design
                                </li>
                                <li className="flex items-center gap-3 text-sm text-gray-700">
                                    <div className="w-5 h-5 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                                        <div className="w-2 h-2 rounded-full bg-yellow-500" />
                                    </div>
                                    Full control over specifications
                                </li>
                            </ul>

                            {/* Button */}
                            <div className="flex items-center gap-2 text-yellow-600 font-bold group-hover:gap-4 transition-all">
                                Start Custom Order
                                <ArrowRight className="w-5 h-5" />
                            </div>
                        </div>
                    </button>
                </div>

                {/* Help Text */}
                <div className="mt-12 text-center">
                    <p className="text-sm text-gray-500">
                        Not sure which option to choose?
                        <button className="text-yellow-600 font-semibold ml-1 hover:underline">
                            Contact us for guidance
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
};
