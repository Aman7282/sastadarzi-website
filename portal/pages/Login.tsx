import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthService } from '../services/auth';
import { Lock, Mail, ArrowRight, ChevronLeft } from 'lucide-react';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const user = await AuthService.login(email, password);
      
      if (user) {
        navigate('/dashboard', { replace: true });
      } else {
        setError('Invalid credentials. Please try again.');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      if (err instanceof TypeError && err.message.includes('fetch')) {
        setError('Cannot connect to server. Please check your internet connection.');
      } else {
        setError(err.message || 'Login failed. Please try again.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col p-6">
      <button
        onClick={() => navigate('/')}
        className="text-slate-400 flex items-center gap-2 mb-12 hover:text-white transition-colors"
      >
        <ChevronLeft className="w-4 h-4" /> Back
      </button>

      <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-yellow-500 mb-2">
            Staff Portal
          </h2>
          <p className="text-slate-400 text-sm">
            Enter your email and password to manage the dashboard.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-slate-500" />
              </div>
              <input
                type="email"
                autoFocus
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                className="w-full pl-10 pr-4 py-4 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-yellow-600 focus:ring-1 focus:ring-yellow-600 transition-all"
                placeholder="Email Address"
              />
            </div>
          </div>
          <div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-slate-500" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                className="w-full pl-10 pr-4 py-4 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-yellow-600 focus:ring-1 focus:ring-yellow-600 transition-all"
                placeholder="Password"
              />
            </div>
            {error && (
              <p className="text-red-500 text-xs mt-2 ml-1">{error}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-yellow-600 text-black font-bold py-4 rounded-xl hover:bg-yellow-500 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-yellow-900/20"
          >
            Login <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
