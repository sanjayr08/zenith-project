import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import DatasetAnalysisCard from '../components/DatasetAnalysisCard';
import LiveSalesDashboard from '../components/LiveSalesDashboard';
import { Sparkles, Loader2, Activity, FileText } from 'lucide-react';
import clsx from 'clsx';

const Analytics: React.FC = () => {
    const [viewMode, setViewMode] = useState<'reports' | 'live'>('live');

    const { data: datasetAnalyses, isLoading, error } = useQuery({
        queryKey: ['datasetAnalyses'],
        queryFn: () => api.get('/dataset-analysis/analyses').then(res => res.data.data)
    });

    return (
        <div className="animate-fade-in pb-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                <div>
                    <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
                        <Sparkles className="w-8 h-8 text-indigo-400" />
                        Performance Analytics
                    </h1>
                    <p className="text-slate-400 font-medium mt-2 text-lg">
                        Real-time profit tracking and AI-powered dataset insights.
                    </p>
                </div>

                <div className="flex bg-slate-800/50 p-1 rounded-xl border border-white/5 backdrop-blur-sm">
                    <button
                        onClick={() => setViewMode('live')}
                        className={clsx(
                            "px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all",
                            viewMode === 'live'
                                ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/25"
                                : "text-slate-400 hover:text-white hover:bg-white/5"
                        )}
                    >
                        <Activity className="w-4 h-4" />
                        Live Sales Data
                    </button>
                    <button
                        onClick={() => setViewMode('reports')}
                        className={clsx(
                            "px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all",
                            viewMode === 'reports'
                                ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/25"
                                : "text-slate-400 hover:text-white hover:bg-white/5"
                        )}
                    >
                        <FileText className="w-4 h-4" />
                        Dataset Reports
                    </button>
                </div>
            </div>

            {viewMode === 'live' ? (
                <LiveSalesDashboard />
            ) : (
                <>
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center min-h-[40vh]">
                            <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                            <p className="text-slate-500 font-medium">Loading analysis reports...</p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
                            <div className="p-4 bg-rose-500/10 rounded-full mb-4 border border-rose-500/20">
                                <Sparkles className="w-8 h-8 text-rose-500" />
                            </div>
                            <h3 className="text-lg font-bold text-white">Failed to load analytics</h3>
                            <p className="text-slate-400 mt-2">Please try refreshing the page.</p>
                        </div>
                    ) : (
                        <div>
                            <div className="flex items-center justify-end mb-6">
                                <div className="px-4 py-2 bg-slate-800/50 rounded-xl border border-white/5 shadow-sm">
                                    <span className="text-sm font-bold text-slate-400">
                                        Total Reports: <span className="text-indigo-400 text-lg ml-1">{datasetAnalyses?.length || 0}</span>
                                    </span>
                                </div>
                            </div>

                            {datasetAnalyses && datasetAnalyses.length > 0 ? (
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    {datasetAnalyses.map((analysis: any) => (
                                        <DatasetAnalysisCard key={analysis.id} analysis={analysis} />
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-24 glass-card bg-slate-900/50 border-dashed border-2 border-slate-700">
                                    <div className="p-6 bg-slate-800/50 rounded-full mb-6 border border-slate-700">
                                        <Sparkles className="w-12 h-12 text-slate-500" />
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-300">No Analysis Reports</h3>
                                    <p className="text-slate-500 mt-2 max-w-md text-center">
                                        Upload a dataset in the Staff Dashboard to generate AI-powered insights here.
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default Analytics;
