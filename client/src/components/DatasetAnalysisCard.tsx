import React, { useState } from 'react';
import { FileText, ChevronDown, ChevronUp, Sparkles, AlertCircle, TrendingUp, HelpCircle, Database, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import clsx from 'clsx';
import { useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { toast } from 'sonner';

interface DatasetAnalysisCardProps {
    analysis: {
        id: string;
        fileName: string;
        fileType: string;
        uploadedBy: string;
        uploadedAt: string;
        summary: string;
        insights: Array<{
            title: string;
            description: string;
            type: 'trend' | 'anomaly' | 'pattern' | 'general';
        }>;
        metrics: Record<string, any>;
        rowCount: number;
        periodStart?: string;
        periodEnd?: string;
    };
    onDelete?: (id: string) => void;
}

const DatasetAnalysisCard: React.FC<DatasetAnalysisCardProps> = ({ analysis, onDelete }) => {
    const [isSyncing, setIsSyncing] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const queryClient = useQueryClient();

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    const handleSync = async () => {
        setIsSyncing(true);
        try {
            await api.post(`/dataset-analysis/${analysis.id}/import`);
            toast.success('Dataset synced to inventory successfully!');
            // Invalidate relevant queries to refresh dashboards
            queryClient.invalidateQueries({ queryKey: ['inventoryStatus'] });
            queryClient.invalidateQueries({ queryKey: ['expiryRisk'] });
            queryClient.invalidateQueries({ queryKey: ['inventory'] });
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to sync dataset');
        } finally {
            setIsSyncing(false);
        }
    };

    const handleDelete = async () => {
        if (!onDelete) return;
        if (!window.confirm('Are you sure you want to delete this analysis report? This action cannot be undone.')) return;

        setIsDeleting(true);
        try {
            await onDelete(analysis.id);
        } catch (error) {
            setIsDeleting(false);
        }
    };

    // Prepare chart data from metrics
    const chartData = Object.entries(analysis.metrics)
        .filter(([key, value]) => typeof value === 'number')
        .slice(0, 6)
        .map(([name, value]) => ({
            name: name.replace(/([A-Z])/g, ' $1').trim(),
            value: Number(value)
        }));

    const getInsightIcon = (type: string) => {
        switch (type) {
            case 'trend':
                return <TrendingUp className="w-4 h-4" />;
            case 'anomaly':
                return <Sparkles className="w-4 h-4" />;
            default:
                return <FileText className="w-4 h-4" />;
        }
    };

    const getInsightColor = (type: string) => {
        switch (type) {
            case 'trend':
                return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
            case 'anomaly':
                return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
            case 'pattern':
                return 'bg-primary/10 text-primary border-primary/20';
            default:
                return 'bg-slate-800 text-slate-400 border-slate-700';
        }
    };

    if (!analysis) return null;

    return (
        <div className="glass-card p-6 bg-slate-900/50 border-white/5 hover:shadow-lg transition-all group">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
                        <FileText className="w-6 h-6 text-indigo-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white group-hover:text-indigo-400 transition-colors">{analysis.fileName}</h3>
                        <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                {formatDate(analysis.uploadedAt)}
                            </span>
                            <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 rounded text-xs font-bold uppercase border border-indigo-500/20">
                                {analysis.fileType}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex gap-2 items-center">
                    {onDelete && (
                        <button
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="p-2 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-rose-500/20"
                            title="Delete Report"
                        >
                            <Trash2 className="w-5 h-5" />
                        </button>
                    )}
                    <button
                        onClick={handleSync}
                        disabled={isSyncing}
                        className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-black transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-primary/20"
                        title="Sync to Inventory"
                    >
                        {isSyncing ? <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Database className="w-5 h-5" />}
                    </button>
                    <div className="text-right pl-2 hidden sm:block">
                        <p className="text-xs font-bold text-slate-500 uppercase">Rows</p>
                        <p className="text-2xl font-extrabold text-white">{analysis.rowCount.toLocaleString()}</p>
                    </div>
                </div>
            </div>

            {/* Summary */}
            <div className="mb-4 p-4 bg-gradient-to-r from-indigo-500/5 to-purple-500/5 rounded-xl border border-indigo-500/10">
                {/* Financial Snapshot - Added for User Request */}
                {analysis.metrics && analysis.metrics.totalRevenue !== undefined && (
                    <div className="mb-6 grid grid-cols-3 gap-4">
                        <div className="p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Revenue</div>
                            <div className="text-2xl font-black text-emerald-400">₹{Number(analysis.metrics.totalRevenue).toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
                        </div>
                        <div className="p-4 bg-rose-500/10 rounded-xl border border-rose-500/20">
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Est. Cost</div>
                            <div className="text-2xl font-black text-rose-400">₹{Number(analysis.metrics.totalCost).toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
                        </div>
                        <div className="p-4 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Gross Profit</div>
                            <div className="text-2xl font-black text-indigo-400">₹{Number(analysis.metrics.grossProfit).toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
                        </div>
                    </div>
                )}

                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-yellow-400" />
                    Key Insights
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">{analysis.summary}</p>
            </div>

            {/* Metrics Charts */}
            {chartData.length > 0 && (
                <div className="mb-6">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Key Metrics</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Bar Chart */}
                        <div className="h-64 bg-slate-950/30 rounded-xl p-2 border border-white/5">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                    <XAxis
                                        dataKey="name"
                                        stroke="#64748b"
                                        fontSize={10}
                                        fontWeight={600}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(value) => value.length > 10 ? `${value.substring(0, 10)}...` : value}
                                    />
                                    <YAxis
                                        stroke="#64748b"
                                        fontSize={10}
                                        fontWeight={600}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'rgba(15, 23, 42, 0.95)',
                                            borderRadius: '12px',
                                            border: '1px solid rgba(255,255,255,0.1)',
                                            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.5)',
                                            padding: '8px',
                                            color: '#f8fafc'
                                        }}
                                        itemStyle={{ fontWeight: 700, fontSize: '12px', color: '#f8fafc' }}
                                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                    />
                                    <Bar dataKey="value" fill="#6366f1" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Pie Chart */}
                        <div className="h-64 bg-slate-950/30 rounded-xl p-2 border border-white/5 relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={['#6366f1', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#3b82f6'][index % 6]} stroke="rgba(0,0,0,0.2)" />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'rgba(15, 23, 42, 0.95)',
                                            borderRadius: '12px',
                                            border: '1px solid rgba(255,255,255,0.1)',
                                            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.5)',
                                            color: '#f8fafc'
                                        }}
                                        itemStyle={{ fontWeight: 700, fontSize: '12px', color: '#f8fafc' }}
                                    />
                                    <Legend
                                        verticalAlign="bottom"
                                        height={36}
                                        iconType="circle"
                                        iconSize={8}
                                        wrapperStyle={{ fontSize: '10px', fontWeight: '600', color: '#94a3b8' }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                            {/* Center Text Overlay */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-8">
                                <div className="text-center opacity-50">
                                    <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Distribution</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Insights */}
            {analysis.insights && analysis.insights.length > 0 && (
                <div>
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">AI Insights</h4>
                    <div className="space-y-2">
                        {analysis.insights.slice(0, 3).map((insight, index) => (
                            <div
                                key={index}
                                className={clsx(
                                    'p-3 rounded-lg border flex items-start gap-3 transition-colors hover:bg-white/5',
                                    getInsightColor(insight.type)
                                )}
                            >
                                {getInsightIcon(insight.type)}
                                <div className="flex-1">
                                    <h5 className="text-sm font-bold mb-1 brightness-110">{insight.title}</h5>
                                    <p className="text-xs opacity-80">{insight.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Period */}
            {analysis.periodStart && analysis.periodEnd && (
                <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold">Data Period:</span>
                    <span>
                        {formatDate(analysis.periodStart)} - {formatDate(analysis.periodEnd)}
                    </span>
                </div>
            )}
        </div>
    );
};

export default DatasetAnalysisCard;
