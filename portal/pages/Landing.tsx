import React from 'react';
import { Link } from 'react-router-dom';
import { UserCircle, Shield } from 'lucide-react';
import sastaLogo from '../assets/logo.png';

export const Landing: React.FC = () => {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4">
      <div className="max-w-5xl w-full">
        {/* Logo */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-white rounded-3xl px-8 py-4 shadow-2xl shadow-yellow-900/30 inline-block">
              <img src={sastaLogo} alt="Sasta Darzi" className="h-36 w-auto" />
            </div>
          </div>
          <p className="text-gray-600 text-xl">Professional Measurement &amp; Tailoring Portal</p>
        </div>


        {/* Login Cards */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* Customer Card */}
          <Link
            to="/user/login"
            className="bg-white border-2 border-yellow-500 rounded-2xl p-8 hover:bg-yellow-50 transition group shadow-xl"
          >
            <div className="flex justify-center mb-6">
              <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 p-4 rounded-full group-hover:scale-110 transition shadow-lg">
                <UserCircle className="w-12 h-12 text-black" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-3">Customer Portal</h2>
            <p className="text-gray-600 text-center mb-6">
              Place orders, track status, manage measurements, and browse designs
            </p>
            <div className="text-center">
              <span className="text-yellow-400 font-semibold">Login →</span>
            </div>
            <div className="text-center mt-3">
              <Link
                to="/user/register"
                className="text-yellow-300 text-sm hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                New customer? Register here
              </Link>
            </div>
          </Link>

          {/* Admin Card */}
          <Link
            to="/login"
            className="bg-white border-2 border-gray-300 rounded-2xl p-8 hover:bg-gray-50 transition group shadow-xl"
          >
            <div className="flex justify-center mb-6">
              <div className="bg-white p-4 rounded-full group-hover:scale-110 transition shadow-lg">
                <Shield className="w-12 h-12 text-black" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-3">Admin Portal</h2>
            <p className="text-gray-600 text-center mb-6">
              Manage orders, customers, inventory, staff, and finances
            </p>
            <div className="text-center">
              <span className="text-gray-700 font-semibold">Admin Login →</span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};
