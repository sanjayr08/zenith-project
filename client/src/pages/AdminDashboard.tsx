import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import StatCard from '../components/StatCard';
import { DollarSign, Package, AlertCircle, ShoppingCart, Sparkles, Download, Plus, Brain } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import LiveTicker from '../components/LiveTicker';
import DatasetAnalysisCard from '../components/DatasetAnalysisCard';
import AboutSection from '../components/AboutSection';
import { toast } from 'sonner';
import PredictionDashboard from '../components/PredictionDashboard';

const AdminDashboard: React.FC = () => {
    const { user } = useAuth();
    const queryClient = useQueryClient();

    // Fetch Analytics Data
    const { data: inventoryData } = useQuery({
        queryKey: ['inventoryStatus'],
        queryFn: () => api.get('/inventory/status').then(res => res.data.data.inventory)
    });

    const { data: riskData } = useQuery({
        queryKey: ['expiryRisk'],
        queryFn: () => api.get('/inventory/expiry-risk').then(res => res.data.data)
    });

    const { data: salesData } = useQuery({
        queryKey: ['salesHistory'],
        queryFn: () => api.get('/sales/history').then(res => res.data.data)
    });

    const { data: datasetAnalyses } = useQuery({
        queryKey: ['datasetAnalyses'],
        queryFn: () => api.get('/dataset-analysis/analyses').then(res => res.data.data)
    });

    // Dummy data for stats and revenue chart
    const stats = {
        revenue: 1234567,
        orders: 234,
        lowStock: 12,
        products: 567
    };

    const revenueData = [
        { name: 'Jan', value: 4000 },
        { name: 'Feb', value: 3000 },
        { name: 'Mar', value: 5000 },
        { name: 'Apr', value: 4500 },
        { name: 'May', value: 6000 },
        { name: 'Jun', value: 5500 },
    ];

    const handleDeleteAnalysis = async (id: string) => {
        try {
            await api.delete(`/dataset-analysis/analyses/${id}`);
            toast.success('Analysis deleted successfully');
            queryClient.invalidateQueries({ queryKey: ['datasetAnalyses'] });
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete analysis');
        }
    };

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            <LiveTicker />

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">Admin Portal</span>
                    </div>
                    <h1 className="text-4xl font-extrabold text-white tracking-tight leading-tight drop-shadow-lg">
                        Dashboard Overview
                    </h1>
                    <p className="text-slate-400 font-medium mt-2 text-lg">
                        Welcome back, {user?.name}
                    </p>
                </div>
                <div className="flex gap-3">
                    <button className="btn-secondary shadow-sm">
                        <Download className="w-5 h-5" />
                        Export Report
                    </button>
                    <button className="btn-primary shadow-primary/20">
                        <Plus className="w-5 h-5" />
                        Add Vendor
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Revenue"
                    value={`₹${stats.revenue.toLocaleString()}`}
                    icon={DollarSign}
                    trend="+12.5%"
                    trendDirection="up"
                    color="green"
                />
                <StatCard
                    title="Active Orders"
                    value={stats.orders}
                    icon={ShoppingCart}
                    trend="+4.3%"
                    trendDirection="up"
                    color="blue"
                />
                <StatCard
                    title="Low Stock Items"
                    value={stats.lowStock}
                    icon={AlertCircle}
                    trend="-2.1%"
                    trendDirection="down"
                    color="red"
                />
                <StatCard
                    title="Total Products"
                    value={stats.products}
                    icon={Package}
                    color="yellow"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Revenue Chart */}
                <div className="lg:col-span-2 glass-card p-8">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-bold text-white uppercase text-[12px] tracking-widest text-primary/80 mb-1">Financial Performance</h3>
                            <h3 className="text-2xl font-bold text-white">Revenue Analytics</h3>
                            <p className="text-sm text-slate-400 font-medium mt-1">Monthly revenue performance</p>
                        </div>
                        <select className="bg-slate-800 border border-white/10 text-sm font-semibold text-slate-300 rounded-lg px-4 py-2 hover:bg-slate-700 transition-colors focus:ring-0 cursor-pointer">
                            <option>Last 6 Months</option>
                            <option>Last Year</option>
                        </select>
                    </div>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={revenueData}>
                                <defs>
                                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#FFD300" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#FFD300" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                <XAxis
                                    dataKey="name"
                                    stroke="#64748b"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                />
                                <YAxis
                                    stroke="#64748b"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(value) => `₹${value / 1000}k`}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                        border: '1px solid rgba(255,215,0,0.2)',
                                        borderRadius: '12px',
                                        color: '#fff'
                                    }}
                                    cursor={{ stroke: '#FFD300', strokeWidth: 2, strokeDasharray: '5 5' }}
                                />
                                <Area type="monotone" dataKey="value" stroke="#FFD700" strokeWidth={4} fillOpacity={1} fill="url(#colorRevenue)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* AI Insights Summary */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="glass-card p-6 bg-gradient-to-b from-slate-900/50 to-slate-900/80 border-primary/20">
                        <div className="flex items-center gap-2 mb-4">
                            <Brain className="w-4 h-4 text-primary" />
                            <h3 className="font-bold text-white uppercase text-[10px] tracking-widest">Prediction Status</h3>
                        </div>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
                                <span className="text-xs text-slate-400">Model Accuracy</span>
                                <span className="text-sm font-black text-primary">94.2%</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
                                <span className="text-xs text-slate-400">Last Trained</span>
                                <span className="text-sm font-bold text-slate-200">2h ago</span>
                            </div>
                            <button
                                onClick={() => api.post('/predictions/train').then(() => toast.success('Retraining initiated'))}
                                className="w-full py-3 bg-primary/10 hover:bg-primary/20 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest rounded-xl transition-all"
                            >
                                Trigger Retraining
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* AI Prediction Dashboard Section */}
            <div className="pt-8 border-t border-white/5">
                <PredictionDashboard />
            </div>

            {/* AI Analysis Reports Section */}
            <div>
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Historical Analysis Reports</h2>
                        <p className="text-slate-400 font-medium">Insights from parsed datasets</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    {datasetAnalyses?.map((analysis: any) => (
                        <DatasetAnalysisCard
                            key={analysis.id}
                            analysis={analysis}
                            onDelete={handleDeleteAnalysis}
                        />
                    ))}
                    {!datasetAnalyses?.length && (
                        <div className="col-span-full py-12 text-center glass-card border-dashed border-2 border-slate-700">
                            <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-700">
                                <Sparkles className="w-8 h-8 text-slate-500" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-300">No Analysis Reports</h3>
                            <p className="text-slate-500">Upload a dataset to generate AI-powered insights.</p>
                        </div>
                    )}
                </div>
            </div>

            <AboutSection />
        </div>
    );
};

export default AdminDashboard;
