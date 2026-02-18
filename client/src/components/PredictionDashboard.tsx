import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import {
    TrendingUp,
    AlertTriangle,
    ShoppingCart,
    DollarSign,
    Brain,
    RefreshCcw,
    ChevronRight,
    Loader2
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const PredictionDashboard: React.FC = () => {
    // Fetch Analytics Summary
    const { data: summary, isLoading: isLoadingSummary } = useQuery({
        queryKey: ['prediction-dashboard-summary'],
        queryFn: () => api.get('/predictions/dashboard').then(res => res.data.data)
    });

    const { data: reorderItems, isLoading: isLoadingReorder } = useQuery({
        queryKey: ['reorder-recommendations'],
        queryFn: () => api.get('/predictions/reorder').then(res => res.data.data)
    });

    if (isLoadingSummary || isLoadingReorder) {
        return (
            <div className="flex flex-col items-center justify-center py-32 space-y-4">
                <Loader2 className="w-12 h-12 text-primary animate-spin" />
                <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Generating AI Insights...</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                            <Brain className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">AI Analytics Engine</span>
                    </div>
                    <h1 className="text-4xl font-extrabold text-white tracking-tight leading-tight">
                        Predictive Insights
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 italic">
                        Real-time forecasts derived from transaction history.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={() => api.post('/predictions/train')}
                        className="btn-premium px-6 py-3 flex items-center gap-2 font-bold text-sm shadow-primary/20"
                    >
                        <RefreshCcw className="w-4 h-4" />
                        Retrain Models
                    </button>
                </div>
            </div>

            {/* Grid Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Demand Forecast Table */}
                <div className="lg:col-span-2 glass-card p-8 bg-slate-900/40">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                <TrendingUp className="w-5 h-5 text-primary" />
                                Demand Projections
                            </h3>
                            <p className="text-sm text-slate-500 font-medium mt-1">Next 30-day volume predictions per category</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        {summary?.demandStats?.map((stat: any, idx: number) => (
                            <div key={idx} className="group">
                                <div className="flex justify-between items-end mb-2">
                                    <span className="text-sm font-bold text-slate-300 uppercase tracking-wider">{stat.category}</span>
                                    <div className="text-right">
                                        <span className="text-xs font-bold text-slate-500 block text-[9px] mb-0.5 uppercase tracking-widest">FORECASTED</span>
                                        <span className="text-lg font-black text-primary">+{stat.predictedIncrease}%</span>
                                    </div>
                                </div>
                                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                                    <div
                                        className="h-full bg-gradient-to-r from-primary/40 to-primary transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(255,215,0,0.3)]"
                                        style={{ width: `${stat.confidence * 100}%` }}
                                    />
                                </div>
                                <div className="flex justify-between mt-1 px-1">
                                    <span className="text-[10px] font-bold text-slate-600 uppercase">Confidence Score</span>
                                    <span className="text-[10px] font-bold text-slate-600 uppercase">{(stat.confidence * 100).toFixed(0)}%</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Reorder Alerts */}
                <div className="lg:col-span-1 glass-card p-8 bg-slate-900/40 border-primary/10">
                    <div className="mb-8">
                        <h3 className="text-xl font-bold text-white flex items-center gap-2">
                            <ShoppingCart className="w-5 h-5 text-primary" />
                            Smart Reorder
                        </h3>
                        <p className="text-sm text-slate-500 font-medium mt-1 italic font-serif">Algorithmic procurement alerts</p>
                    </div>

                    <div className="space-y-4">
                        {Array.isArray(reorderItems) && reorderItems.slice(0, 4).map((item: any, idx: number) => (
                            <div key={idx} className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-primary/30 transition-all group">
                                <div className="flex justify-between items-start mb-2">
                                    <h4 className="font-bold text-slate-200 group-hover:text-primary transition-colors">{item.drugName}</h4>
                                    <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-black rounded-full border border-primary/20 uppercase tracking-tighter">
                                        Priority: {item.priority}
                                    </span>
                                </div>
                                <div className="flex justify-between items-end">
                                    <div className="text-[10px] text-slate-500 font-bold uppercase">
                                        Recommended Qty: <span className="text-white">{item.recommendedOrderQty}</span>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[9px] text-slate-600 font-bold uppercase mb-0.5 tracking-[0.1em]">EST. LEAD TIME</p>
                                        <p className="text-xs font-black text-slate-300">{item.leadTimeDays} Days</p>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {!reorderItems?.length && (
                            <div className="py-12 text-center opacity-40 italic">
                                <p className="text-sm text-slate-400">Inventory levels are optimized.</p>
                            </div>
                        )}

                        <button className="w-full py-4 mt-6 flex items-center justify-center gap-2 border border-white/10 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-white/5 transition-all">
                            View Procurement Hub <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Profit Trajectory */}
            <div className="glass-card p-8 bg-slate-900/40">
                <div className="mb-8">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-primary" />
                        Profit Margin Trajectory
                    </h3>
                    <p className="text-sm text-slate-500 font-medium mt-1">Linear regression of net margins against transaction volume</p>
                </div>

                <div className="h-96 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={summary?.profitHistory || []}>
                            <defs>
                                <linearGradient id="colorProfitPred" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#FFD700" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#FFD700" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                            <XAxis
                                dataKey="date"
                                stroke="#475569"
                                fontSize={11}
                                fontWeight={700}
                                tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            />
                            <YAxis
                                stroke="#475569"
                                fontSize={11}
                                fontWeight={700}
                                tickFormatter={(val) => `₹${val / 1000}k`}
                            />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,215,0,0.2)', borderRadius: '12px', color: '#fff' }}
                                itemStyle={{ color: '#FFD700', fontWeight: 800 }}
                            />
                            <Area
                                type="monotone"
                                dataKey="profit"
                                stroke="#FFD700"
                                strokeWidth={4}
                                fillOpacity={1}
                                fill="url(#colorProfitPred)"
                                dot={{ fill: '#FFD700', r: 4 }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default PredictionDashboard;
