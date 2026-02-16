import React from 'react';
import { Link } from 'react-router-dom';

const PublicHome: React.FC = () => {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex flex-col items-center justify-center text-white p-4">
            <div className="max-w-2xl text-center">
                <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                    nxt pharma
                </h1>
                <p className="text-lg text-slate-300 mb-8">
                    Advanced inventory management with AI-driven insights.
                    Secure, efficient, and built for modern healthcare operations.
                </p>
                <div className="flex gap-4 justify-center">
                    <Link to="/login" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors">
                        Employee Login
                    </Link>
                    <Link to="/admin" className="px-6 py-3 bg-slate-700 hover:bg-slate-600 rounded-lg font-semibold transition-colors">
                        Admin Dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default PublicHome;
