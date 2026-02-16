import React from 'react';

import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, DollarSign, Package, AlertCircle, Loader2 } from 'lucide-react';
import api from '../services/api';

const LiveSalesDashboard: React.FC = () => {
    const { data: analytics, isLoading } = useQuery({
        queryKey: ['salesAnalytics'],
        queryFn: () => api.get('/sales/analytics').then(res => res.data.data),
        refetchInterval: 30000 // Refresh every 30 seconds
    });

    if (isLoading) {
        return (
            <div className="flex justify-center p-12">
                <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
        );
    }

    if (!analytics) return null;

    const { summary, trend, products } = analytics;

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-card p-6 bg-indigo-500/10 border-indigo-500/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-400">Total Profit</p>
                            <h3 className="text-2xl font-bold text-white mt-1">₹{summary.totalProfit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h3>
                        </div>
                        <div className="p-3 bg-indigo-500/20 rounded-xl">
                            <TrendingUp className="w-6 h-6 text-indigo-400" />
                        </div>
                    </div>
                </div>

                <div className="glass-card p-6 bg-primary/5 border-primary/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-400">Total Revenue</p>
                            <h3 className="text-2xl font-bold text-white mt-1">₹{summary.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h3>
                        </div>
                        <div className="p-3 bg-primary/20 rounded-xl">
                            <DollarSign className="w-6 h-6 text-primary" />
                        </div>
                    </div>
                </div>

                <div className="glass-card p-6 bg-violet-500/10 border-violet-500/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-400">Gross Margin</p>
                            <h3 className="text-2xl font-bold text-white mt-1">{summary.grossMargin.toFixed(1)}%</h3>
                        </div>
                        <div className="p-3 bg-violet-500/20 rounded-xl">
                            <Package className="w-6 h-6 text-violet-400" />
                        </div>
                    </div>
                </div>

                <div className="glass-card p-6 bg-amber-500/10 border-amber-500/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-400">Total Sales</p>
                            <h3 className="text-2xl font-bold text-white mt-1">{summary.totalSales}</h3>
                        </div>
                        <div className="p-3 bg-amber-500/20 rounded-xl">
                            <AlertCircle className="w-6 h-6 text-amber-400" />
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Profit Trend Chart */}
                <div className="lg:col-span-2 glass-card p-6 bg-slate-900/50">
                    <h3 className="text-lg font-bold text-white mb-6">Profit Trend (Last 30 Days)</h3>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={trend}>
                                <defs>
                                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                <XAxis
                                    dataKey="date"
                                    stroke="#64748b"
                                    fontSize={12}
                                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                                />
                                <YAxis
                                    stroke="#64748b"
                                    fontSize={12}
                                    tickFormatter={(value) => `₹${value / 1000} k`}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: 'rgba(15, 23, 42, 0.95)',
                                        borderRadius: '12px',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        color: '#f8fafc'
                                    }}
                                />
                                <Area type="monotone" dataKey="profit" stroke="#34d399" fillOpacity={1} fill="url(#colorProfit)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Top Products Table */}
                <div className="glass-card p-6 bg-slate-900/50">
                    <h3 className="text-lg font-bold text-white mb-6">Top Profitable Products</h3>
                    <div className="overflow-auto max-h-[300px]">
                        <table className="w-full text-left">
                            <thead className="sticky top-0 bg-slate-900/90 backdrop-blur-sm z-10">
                                <tr className="border-b border-white/5">
                                    <th className="pb-3 text-xs font-bold text-slate-500 uppercase">Product</th>
                                    <th className="pb-3 text-xs font-bold text-slate-500 uppercase text-right">Profit</th>
                                    <th className="pb-3 text-xs font-bold text-slate-500 uppercase text-right">Margin</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {products.slice(0, 5).map((product: any, idx: number) => (
                                    <tr key={idx} className="group hover:bg-white/5 transition-colors">
                                        <td className="py-3 text-sm font-medium text-slate-300">{product.name}</td>
                                        <td className="py-3 text-sm font-bold text-white text-right">₹{product.profit.toLocaleString()}</td>
                                        <td className="py-3 text-right">
                                            <span className={`text - xs font - bold px - 2 py - 0.5 rounded - full ${product.margin > 30
                                                ? 'bg-primary/10 text-primary'
                                                : product.margin > 15
                                                    ? 'bg-amber-500/10 text-amber-400'
                                                    : 'bg-rose-500/10 text-rose-400'
                                                } `}>
                                                {product.margin.toFixed(0)}%
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LiveSalesDashboard;
