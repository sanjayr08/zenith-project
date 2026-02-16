import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import StatCard from '../components/StatCard';
import clsx from 'clsx';
import { DollarSign, Package, AlertTriangle, TrendingUp, Activity, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard: React.FC = () => {
    const { user } = useAuth();
    // Fetch Analytics Data
    const { data: inventoryData } = useQuery({
        queryKey: ['inventoryStatus'],
        queryFn: () => api.get('/inventory/status').then(res => res.data.data.inventory)
    });

    const { data: riskData } = useQuery({
        queryKey: ['expiryRisk'],
        queryFn: () => api.get('/analytics/expiry-risk').then(res => res.data.data.expiryRisks)
    });

    const { data: salesData } = useQuery({
        queryKey: ['salesHistory'],
        queryFn: () => api.get('/sales').then(res => res.data.data.sales)
    });

    // Calculate KPIs
    const totalInventoryValue = inventoryData?.reduce((acc: number, curr: any) => acc + curr.value, 0) || 0;
    const totalItems = inventoryData?.reduce((acc: number, curr: any) => acc + curr.totalQuantity, 0) || 0;
    const totalRiskValue = riskData?.reduce((acc: number, curr: any) => {
        return acc + (curr.batch?.quantity * curr.batch?.purchasePrice || 0);
    }, 0) || 0;

    // Prepare Chart Data
    const chartData = salesData?.slice(0, 10).map((sale: any) => ({
        name: new Date(sale.transactionDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        amount: sale.totalAmount
    })).reverse() || [];

    return (
        <div className="space-y-8 max-w-[1400px] mx-auto pb-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Overview Dashboard</span>
                    </div>
                    <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
                        Hello, {user?.name?.split(' ')[0] || 'Pharmacist'} 👋
                    </h1>
                    <p className="text-slate-500 font-medium mt-1">
                        Here's what's happening in your pharmacy today.
                    </p>
                </div>
                <div className="flex items-center gap-3 px-4 py-2 bg-white rounded-2xl border border-slate-100 shadow-sm text-sm font-bold text-slate-600">
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    System Active: <span className="text-slate-900">{new Date().toLocaleTimeString()}</span>
                </div>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Inventory Value"
                    value={`₹${totalInventoryValue.toLocaleString()}`}
                    icon={DollarSign}
                    color="blue"
                    trendDirection="up"
                    trend="+12"
                />
                <StatCard
                    title="Stock Units"
                    value={totalItems.toLocaleString()}
                    icon={Package}
                    color="green"
                    trendDirection="neutral"
                    trend="Stable"
                />
                <StatCard
                    title="Expiry Risk"
                    value={`₹${totalRiskValue.toLocaleString()}`}
                    icon={AlertTriangle}
                    color="red"
                    trend={`${riskData?.length || 0} Batches`}
                    trendDirection="down"
                />
                <StatCard
                    title="Total Orders"
                    value={salesData?.length || 0}
                    icon={TrendingUp}
                    color="yellow"
                    trendDirection="up"
                    trend="+8"
                />
            </div>

            {/* Charts & Tables Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Sales Chart */}
                <div className="lg:col-span-2 glass-card p-8 bg-white/50">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                <Activity className="w-5 h-5 text-primary" />
                                Growth Analysis
                            </h3>
                            <p className="text-sm text-slate-500 font-medium mt-1">Sales performance over the last 10 transactions</p>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-primary/5 rounded-lg border border-primary/10">
                            <span className="text-xs font-bold text-primary">Live Data</span>
                        </div>
                    </div>

                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis
                                    dataKey="name"
                                    stroke="#94a3b8"
                                    fontSize={11}
                                    fontWeight={600}
                                    tickLine={false}
                                    axisLine={false}
                                    dy={10}
                                />
                                <YAxis
                                    stroke="#94a3b8"
                                    fontSize={11}
                                    fontWeight={600}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(value) => `₹${value >= 1000 ? (value / 1000).toFixed(1) + 'k' : value}`}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                        borderRadius: '16px',
                                        border: '1px solid #f1f5f9',
                                        boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                                        backdropFilter: 'blur(8px)',
                                        padding: '12px'
                                    }}
                                    itemStyle={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}
                                    labelStyle={{ fontSize: '11px', color: '#64748b', fontWeight: 600, marginBottom: '4px' }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="amount"
                                    stroke="#3b82f6"
                                    strokeWidth={4}
                                    fillOpacity={1}
                                    fill="url(#colorAmount)"
                                    dot={{ fill: '#3b82f6', strokeWidth: 3, stroke: '#fff', r: 6 }}
                                    activeDot={{ r: 8, stroke: '#fff', strokeWidth: 4, fill: '#3b82f6' }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Near Expiry List */}
                <div className="glass-card p-8 bg-white/50 border-rose-100/50">
                    <div className="mb-8">
                        <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5 text-rose-500" />
                            Expiry Watch
                        </h3>
                        <p className="text-sm text-slate-500 font-medium mt-1">High risk batches needing attention</p>
                    </div>

                    <div className="space-y-4">
                        {riskData?.slice(0, 5).map((risk: any) => (
                            <div key={risk._id} className="p-4 rounded-2xl bg-white border border-slate-100 transition-all hover:shadow-md hover:scale-[1.02] group">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">{risk.batch?.batchNumber}</span>
                                    <span className={clsx(
                                        "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tight",
                                        risk.riskLevel === 'HIGH' ? "bg-rose-50 text-rose-600 border border-rose-100" : "bg-amber-50 text-amber-600 border border-amber-100"
                                    )}>
                                        {risk.riskLevel} Risk
                                    </span>
                                </div>
                                <h4 className="font-bold text-slate-800 text-sm group-hover:text-primary transition-colors">{risk.drug?.name}</h4>
                                <div className="flex items-center justify-between mt-2">
                                    <p className="text-xs text-slate-500 font-medium">Expires: <span className="text-slate-700">{new Date(risk.batch?.expiryDate).toLocaleDateString()}</span></p>
                                    <div className="px-2 py-1 bg-slate-50 rounded-lg text-xs font-bold text-slate-600">
                                        Qty: {risk.batch?.quantity}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {!riskData?.length && (
                            <div className="py-12 text-center flex flex-col items-center justify-center gap-3">
                                <div className="p-4 bg-primary/10 rounded-full">
                                    <Sparkles className="w-8 h-8 text-primary" />
                                </div>
                                <p className="text-sm font-bold text-slate-400">All samples are shelf-safe!</p>
                            </div>
                        )}
                        {riskData?.length > 5 && (
                            <button className="w-full py-3 text-xs font-bold text-primary hover:text-primary-dark transition-colors">
                                View all risk items →
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
