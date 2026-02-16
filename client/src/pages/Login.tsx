import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { AlertCircle, Loader2, BrainCircuit } from 'lucide-react';

const Login: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const response = await api.post('/auth/login', { email, password });
            console.log('Login Response:', response);
            // Check for success status within the response data
            if (response.data.status === 'success') {
                const { accessToken, user } = response.data.data || {};

                if (!accessToken || !user) {
                    throw new Error(`Invalid data. Keys: ${Object.keys(response.data || {}).join(',')}, DataKeys: ${Object.keys(response.data?.data || {}).join(',')}`);
                }

                login(accessToken, user);
                // Redirect based on role
                if (user.role === 'ADMIN') {
                    navigate('/admin/dashboard');
                } else {
                    navigate('/staff/dashboard');
                }
            } else {
                // If API returns 200 but status is not 'success'
                setError(response.data.message || 'Login failed');
            }
        } catch (err: any) {
            // Handle network errors or non-2xx HTTP responses
            console.error('Login error:', err);
            const errorMessage = err.response?.data?.message || err.message || 'Login failed';
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen relative flex items-center justify-center bg-black overflow-hidden selection:bg-yellow-500/30 p-4">
            {/* Animated Background Orbs */}
            <div className="absolute top-0 -left-4 w-96 h-96 bg-yellow-500 rounded-full mix-blend-multiply filter blur-3xl opacity-[0.15] animate-blob will-change-transform"></div>
            <div className="absolute top-0 -right-4 w-96 h-96 bg-amber-600 rounded-full mix-blend-multiply filter blur-3xl opacity-[0.15] animate-blob animation-delay-2000 will-change-transform"></div>
            <div className="absolute -bottom-32 left-20 w-96 h-96 bg-yellow-600 rounded-full mix-blend-multiply filter blur-3xl opacity-[0.15] animate-blob animation-delay-4000 will-change-transform"></div>

            <div className="glass-card p-10 border-white/10 bg-white/5 backdrop-blur-2xl relative z-10 w-full max-w-md">
                <div className="text-center mb-8">
                    <BrainCircuit className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
                    <h1 className="text-3xl font-extrabold text-yellow-400 mb-2">Welcome Back</h1>
                    <p className="text-yellow-300/80 text-sm">Sign in to your account to continue</p>
                </div>

                {error && (
                    <div className="bg-red-500/20 text-red-300 p-3 rounded-lg flex items-center gap-2 mb-6 text-sm">
                        <AlertCircle className="w-5 h-5" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-xs font-bold text-yellow-300 uppercase tracking-widest mb-2 ml-1" htmlFor="email">
                            Email Address
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="input-premium bg-black/60 border-yellow-500/30 text-yellow-100 focus:bg-black/80 focus:border-yellow-500/60"
                            placeholder="name@nxtpharma.com"
                            required
                        />
                    </div >

                    <div>
                        <label className="block text-xs font-bold text-yellow-300 uppercase tracking-widest mb-2 ml-1" htmlFor="password">
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="input-premium bg-black/60 border-yellow-500/30 text-yellow-100 focus:bg-black/80 focus:border-yellow-500/60"
                            placeholder="••••••••"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="btn-premium w-full py-4 text-base font-bold shadow-xl shadow-primary/25"
                    >
                        {isLoading ? (
                            <div className="flex items-center justify-center">
                                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                                Authenticating...
                            </div>
                        ) : 'Enter Dashboard'}
                    </button>
                </form >

                <div className="mt-8 pt-8 border-t border-yellow-500/10 text-center">
                    <p className="text-yellow-600/60 text-[10px] font-bold uppercase tracking-[0.3em]">
                        Enterprise Grade Security
                    </p>
                </div>
            </div >

            <p className="mt-8 text-center text-yellow-600/60 text-sm font-medium">
                Demo: <span className="text-yellow-400/80">admin@nxtpharma.com</span> / <span className="text-yellow-400/80">admin123</span>
            </p>
        </div>
    );
};



export default Login;
