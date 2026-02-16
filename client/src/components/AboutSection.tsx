import React from 'react';
import { Heart, Activity, GitBranch, ShieldCheck } from 'lucide-react';

const AboutSection: React.FC = () => {
    return (
        <div className="mt-12 mb-8 animate-fade-in-up">
            <div className="glass-card p-8 bg-gradient-to-br from-slate-900/50 to-indigo-900/10 border-white/5 relative overflow-hidden">
                {/* Background Decor */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-violet-500/5 rounded-full blur-3xl -ml-32 -mb-32 pointer-events-none"></div>

                <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                    <div>
                        <div className="flex items-center gap-2 mb-4">
                            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                <Activity className="w-5 h-5" />
                            </div>
                            <h3 className="text-lg font-bold text-white tracking-wide uppercase text-sm">System Information</h3>
                        </div>
                        <h2 className="text-3xl font-extrabold text-white mb-4 leading-tight">
                            Zenith <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">Pharma</span> AI
                        </h2>
                        <p className="text-slate-400 leading-relaxed mb-6">
                            Next-generation pharmaceutical management system powered by advanced AI algorithms for predictive inventory analysis, sales optimization, and intelligent profitability tracking.
                        </p>

                        <div className="flex flex-wrap gap-4">
                            <div className="px-4 py-2 rounded-lg bg-slate-800/50 border border-white/5 flex items-center gap-2 text-xs font-semibold text-slate-300">
                                <ShieldCheck className="w-4 h-4 text-primary" />
                                Secure Encryption
                            </div>
                            <div className="px-4 py-2 rounded-lg bg-slate-800/50 border border-white/5 flex items-center gap-2 text-xs font-semibold text-slate-300">
                                <GitBranch className="w-4 h-4 text-violet-400" />
                                v2.4.0 (Stable)
                            </div>
                        </div>
                    </div>

                    <div className="glass-card p-6 bg-black/20 border-white/5">
                        <h4 className="text-sm font-bold text-slate-300 mb-4 uppercase tracking-wider">Developer & Support</h4>
                        <div className="space-y-4">
                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white font-bold shadow-lg shadow-indigo-500/20">
                                    SJ
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-white">Sanjay J</p>
                                    <p className="text-xs text-slate-400">Lead Developer & Architect</p>
                                    <p className="text-xs text-indigo-400 mt-1">sanjay@zenithpharma.ai</p>
                                </div>
                            </div>

                            <div className="h-px bg-white/5 w-full"></div>

                            <div className="flex justify-between items-center text-xs text-slate-500">
                                <span>© 2025 Zenith Pharma. All rights reserved.</span>
                                <div className="flex items-center gap-1 text-rose-400">
                                    <span>Made with</span>
                                    <Heart className="w-3 h-3 fill-current" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AboutSection;
