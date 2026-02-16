import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { BrainCircuit, AlertTriangle, TrendingUp, RefreshCw, Package } from 'lucide-react';
import clsx from 'clsx';

const Insights: React.FC = () => {
    const { data: recommendations, isLoading: loadingRecs } = useQuery({
        queryKey: ['reorder'],
        queryFn: () => api.get('/analytics/reorder').then(res => res.data.data.recommendations)
    });

    const { data: velocity, isLoading: loadingVel } = useQuery({
        queryKey: ['velocity'],
        queryFn: () => api.get('/analytics/velocity').then(res => res.data.data.velocity)
    });

    return (
        <div className="space-y-10 animate-fade-in max-w-[1400px] mx-auto pb-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2">
                <div>
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg shadow-indigo-200 text-white">
                            <BrainCircuit className="w-8 h-8 animate-pulse" />
                        </div>
                        <span className="text-xs font-black uppercase tracking-[0.3em] text-indigo-500">Autonomous Intelligence</span>
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">AI Command Center</h1>
                    <p className="text-slate-500 font-medium text-lg mt-1">Predictive analytics and automated stock optimization.</p>
                </div>
                <div className="flex items-center gap-4 p-2 bg-indigo-50 rounded-2xl border border-indigo-100/50">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-indigo-600 shadow-sm">
                        <RefreshCw className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest leading-none mb-1">Last Analysis</div>
                        <div className="text-sm font-bold text-indigo-900 leading-none">2 minutes ago</div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

                {/* Reorder Recommendations */}
                <div className="space-y-6">
                    <div className="flex items-center justify-between px-2">
                        <h2 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-500" />
                            Inventory Warnings
                        </h2>
                        <span className="text-xs font-bold text-primary hover:underline cursor-pointer">Configure Thresholds →</span>
                    </div>

                    {loadingRecs && (
                        <div className="flex flex-col items-center justify-center py-20 gap-4 glass-card bg-white/50">
                            <div className="w-10 h-10 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Synthesizing suggestions...</p>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4">
                        {recommendations?.map((rec: any) => (
                            <div key={rec._id} className="glass-card p-6 bg-white/60 border-indigo-100/50 hover:bg-white hover:shadow-2xl transition-all duration-300 group">
                                <div className="flex justify-between items-start mb-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                                            <Package className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <h3 className="font-extrabold text-slate-900 text-lg leading-tight">{rec.drug?.name}</h3>
                                            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-tighter mt-1">
                                                Current: <span className="text-slate-900">{rec.currentStock} Units</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className={clsx(
                                        "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border",
                                        rec.priority === 'URGENT'
                                            ? 'bg-rose-50 text-rose-600 border-rose-100 shadow-sm shadow-rose-100'
                                            : 'bg-amber-50 text-amber-600 border-amber-100 shadow-sm shadow-amber-100'
                                    )}>
                                        {rec.priority}
                                    </div>
                                </div>

                                <div className="relative p-4 bg-slate-50/50 rounded-2xl border border-white mb-6">
                                    <div className="absolute -top-2 -left-2 text-indigo-500 bg-white rounded-lg shadow-sm">
                                        <BrainCircuit className="w-5 h-5 p-1" />
                                    </div>
                                    <p className="text-sm font-semibold text-slate-600 italic leading-relaxed pl-2">
                                        "{rec.reasoning}"
                                    </p>
                                </div>

                                <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100/50">
                                    <div className="flex items-center gap-4">
                                        <div>
                                            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Lead Time</div>
                                            <div className="text-xs font-bold text-slate-900">{rec.leadTimeDays} Days</div>
                                        </div>
                                        <div className="w-px h-6 bg-slate-200" />
                                        <div>
                                            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Est. ROI</div>
                                            <div className="text-xs font-bold text-primary">+18%</div>
                                        </div>
                                    </div>
                                    <button className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary to-accent-indigo text-white rounded-xl text-xs font-black shadow-lg shadow-primary/20 hover:scale-[1.03] transition-all">
                                        ORDER {rec.suggestedReorderQty}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Sales Velocity Insights */}
                <div className="space-y-6">
                    <div className="flex items-center justify-between px-2">
                        <h2 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-primary" />
                            Market Velocity
                        </h2>
                        <span className="text-xs font-bold text-primary hover:underline cursor-pointer">Deep Analysis →</span>
                    </div>

                    {loadingVel && (
                        <div className="flex flex-col items-center justify-center py-20 gap-4 glass-card bg-white/50">
                            <div className="w-10 h-10 border-4 border-primary/10 border-t-primary rounded-full animate-spin" />
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Processing marketplace...</p>
                        </div>
                    )}

                    <div className="glass-card bg-white/60 p-1 border-white/40 shadow-xl shadow-slate-200/50">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-slate-50/50 border-b border-slate-100">
                                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Drug Profile</th>
                                    <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Avg Daily</th>
                                    <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Momentum</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100/50">
                                {velocity?.slice(0, 10).map((v: any) => (
                                    <tr key={v._id} className="hover:bg-indigo-500/[0.02] transition-colors group">
                                        <td className="px-6 py-5">
                                            <div className="font-extrabold text-slate-900 group-hover:text-primary transition-colors">{v.drug?.name}</div>
                                            <div className="text-[10px] font-bold text-slate-400 uppercase mt-0.5 tracking-tighter">Velocity Matrix</div>
                                        </td>
                                        <td className="px-6 py-5 text-right">
                                            <div className="text-base font-black text-slate-900">{v.avgDailySales.toFixed(1)}</div>
                                            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Units</div>
                                        </td>
                                        <td className="px-6 py-5 text-right">
                                            <div className={clsx(
                                                "inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-tight",
                                                v.last30DaysSales > v.last7DaysSales * 4
                                                    ? 'bg-rose-50 text-rose-600'
                                                    : 'bg-primary/10 text-primary'
                                            )}>
                                                {v.last30DaysSales > v.last7DaysSales * 4 ? '↘ Slowing' : '↗ Scaling'}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="p-4 bg-slate-50/50 text-center border-t border-slate-100">
                            <button className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-primary transition-colors">
                                View Full Matix Details
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Insights;
