import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Package, DollarSign, Activity, AlertTriangle, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const PurchaseAnalytics: React.FC = () => {
    const { data, isLoading } = useQuery({
        queryKey: ['purchaseSummary'],
        queryFn: () => api.get('/analytics/purchases/summary').then(res => res.data.data)
    });

    if (isLoading) return <div className="p-8 text-center text-slate-500">Loading analytics...</div>;
    if (!data) return <div className="p-8 text-center text-slate-500">No data available</div>;

    const { overview, drugSummary, supplierSummary, expiryAnalysis } = data;

    // Charts Data Preparation
    const qtyByDrugData = drugSummary
        .sort((a: any, b: any) => b.totalQty - a.totalQty)
        .slice(0, 5); // Top 5

    const supplierData = supplierSummary.map((s: any) => ({
        name: s.supplierName,
        value: s.totalValue
    }));

    const expiryData = [
        { name: '< 90 Days', value: expiryAnalysis.lessThan90Days, color: '#f43f5e' },
        { name: '90-180 Days', value: expiryAnalysis.between90And180Days, color: '#f59e0b' },
        { name: '> 180 Days', value: expiryAnalysis.moreThan180Days, color: '#fbbf24' },
    ];

    const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b'];

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-12">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
                <Link to="/staff/dashboard" className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                    <ArrowLeft className="w-5 h-5 text-slate-500" />
                </Link>
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Purchase Analytics</h1>
                    <p className="text-slate-500">Insights from purchase history and inventory risk analysis.</p>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="glass-card p-6 bg-white/60">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
                            <Package className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Stock</span>
                    </div>
                    <div className="text-3xl font-black text-slate-800">{overview.totalQuantity}</div>
                    <div className="text-sm text-slate-500 mt-1">Units Received</div>
                </div>

                <div className="glass-card p-6 bg-white/60">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-primary/10 rounded-xl text-primary">
                            <DollarSign className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Invested Value</span>
                    </div>
                    <div className="text-3xl font-black text-slate-800">₹{overview.totalPurchaseValue.toLocaleString()}</div>
                    <div className="text-sm text-slate-500 mt-1">Total Cost</div>
                </div>

                <div className="glass-card p-6 bg-white/60">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
                            <Activity className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Unique Drugs</span>
                    </div>
                    <div className="text-3xl font-black text-slate-800">{overview.uniqueDrugs}</div>
                    <div className="text-sm text-slate-500 mt-1">In Inventory</div>
                </div>

                <div className="glass-card p-6 bg-white/60">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
                            <AlertTriangle className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Critical Expiry</span>
                    </div>
                    <div className="text-3xl font-black text-slate-800">{expiryAnalysis.lessThan90Days + expiryAnalysis.expired}</div>
                    <div className="text-sm text-slate-500 mt-1">Batches &lt; 90 Days</div>
                </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="glass-card p-8 bg-white/60">
                    <h3 className="text-lg font-bold text-slate-800 mb-6">Top Drugs by Quantity Received</h3>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={qtyByDrugData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                <XAxis dataKey="drugName" hide />
                                <YAxis />
                                <Tooltip
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    cursor={{ fill: '#F1F5F9' }}
                                />
                                <Bar dataKey="totalQty" fill="#6366f1" radius={[4, 4, 0, 0]} name="Quantity" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="glass-card p-8 bg-white/60">
                    <h3 className="text-lg font-bold text-slate-800 mb-6">Supplier Spend Distribution</h3>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={supplierData}
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {supplierData.map((entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Expiry Risk & Table */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 glass-card p-8 bg-white/60">
                    <h3 className="text-lg font-bold text-slate-800 mb-6">Expiry Risk Buckets</h3>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={expiryData} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                                <XAxis type="number" />
                                <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                                <Tooltip />
                                <Bar dataKey="value" name="Batches" radius={[0, 4, 4, 0]}>
                                    {expiryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="lg:col-span-2 glass-card p-8 bg-white/60">
                    <h3 className="text-lg font-bold text-slate-800 mb-6">Batch Expiry Watchlist</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                                    <th className="pb-3 pl-2">Drug Name</th>
                                    <th className="pb-3">Batch #</th>
                                    <th className="pb-3">Expiry Date</th>
                                    <th className="pb-3 text-right pr-2">Status</th>
                                </tr>
                            </thead>
                            <tbody className="text-sm">
                                {expiryAnalysis.batches.slice(0, 5).map((batch: any, index: number) => (
                                    <tr key={index} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                                        <td className="py-3 pl-2 font-medium text-slate-700">{batch.drugName}</td>
                                        <td className="py-3 text-slate-500">{batch.batchNumber}</td>
                                        <td className="py-3 text-slate-500">{batch.expiryDate}</td>
                                        <td className="py-3 text-right pr-2">
                                            <span className={`px-2 py-1 rounded text-[10px] font-bold ${batch.status === 'EXPIRED' ? 'bg-rose-100 text-rose-500' :
                                                batch.status === 'CRITICAL' ? 'bg-orange-100 text-orange-500' :
                                                    batch.status === 'WARNING' ? 'bg-amber-100 text-amber-500' :
                                                        'bg-primary/10 text-primary'
                                                }`}>
                                                {batch.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {expiryAnalysis.batches.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="py-8 text-center text-slate-400 italic">No risky batches found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PurchaseAnalytics;
