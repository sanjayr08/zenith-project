import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { Search, Filter, AlertCircle, CheckCircle, Package, Info } from 'lucide-react';
import clsx from 'clsx';
import { useSearchParams } from 'react-router-dom';

const Inventory: React.FC = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [search, setSearch] = useState(searchParams.get('search') || '');

    // Update URL when search changes
    useEffect(() => {
        if (search) {
            setSearchParams({ search });
        } else {
            setSearchParams({});
        }
    }, [search, setSearchParams]);

    const { data: inventory, isLoading } = useQuery({
        queryKey: ['inventory'],
        queryFn: () => api.get('/inventory/status').then(res => res.data.data)
    });

    const filteredInventory = inventory?.filter((item: any) =>
        item.drugName?.toLowerCase().includes(search.toLowerCase()) ||
        item.drugId?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-8 animate-fade-in max-w-[1400px] mx-auto pb-12">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2">Inventory Ledger</h1>
                    <p className="text-slate-500 font-medium">Manage and track your drug stock across all batches.</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="relative group">
                        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                        <input
                            type="text"
                            placeholder="Enter drug name or batch ID..."
                            className="pl-12 input-premium w-full md:w-80 shadow-sm"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <button className="p-3 glass-card bg-white border-slate-200 text-slate-600 hover:text-primary hover:border-primary/30 transition-all">
                        <Filter className="w-5 h-5" />
                    </button>
                </div>
            </div>

            <div className="glass-card overflow-hidden bg-white/50">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-slate-50/50 border-b border-slate-100">
                                <th className="px-8 py-5 text-left text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.2em]">Drug Details</th>
                                <th className="px-8 py-5 text-left text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.2em]">Batches & Expiry</th>
                                <th className="px-8 py-5 text-left text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.2em]">Total Stock</th>
                                <th className="px-8 py-5 text-left text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.2em]">Valuation</th>
                                <th className="px-8 py-5 text-left text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.2em]">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100/50">
                            {isLoading && (
                                <tr>
                                    <td colSpan={5} className="px-8 py-20 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Scanning Vault...</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                            {filteredInventory?.map((item: any) => (
                                <tr key={item._id} className="hover:bg-primary/[0.02] transition-colors group">
                                    <td className="px-8 py-6 max-w-sm">
                                        <div className="flex items-start gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 group-hover:from-primary/10 group-hover:to-primary/5 group-hover:text-primary transition-all duration-300 shrink-0">
                                                <Package className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <div className="text-base font-bold text-slate-900 group-hover:text-primary transition-colors">{item.drugDetails?.name}</div>
                                                <div className="text-xs font-semibold text-slate-400 uppercase tracking-tighter mb-1">{item.drugDetails?.manufacturer}</div>
                                                {item.drugDetails?.description && (
                                                    <div className="flex items-start gap-1 mt-2 text-xs text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                                        <Info className="w-3 h-3 mt-0.5 text-slate-400 shrink-0" />
                                                        <span className="leading-relaxed">{item.drugDetails.description}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex flex-wrap gap-2">
                                            {item.batches.map((b: any, idx: number) => {
                                                const expiryDate = new Date(b.expiryDate);
                                                const receivedDate = new Date(b.receivedAt);
                                                const now = new Date();
                                                const diffTime = expiryDate.getTime() - now.getTime();
                                                const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                                const isExpired = daysLeft < 0;
                                                const isCritical = daysLeft > 0 && daysLeft <= 30;

                                                return (
                                                    <div key={idx} className={clsx(
                                                        "px-3 py-2 rounded-xl border text-[11px] font-bold transition-all hover:scale-105 min-w-[200px]",
                                                        isExpired
                                                            ? "bg-rose-50 border-rose-100 text-rose-600 shadow-sm shadow-rose-100"
                                                            : isCritical
                                                                ? "bg-amber-50 border-amber-100 text-amber-700 shadow-sm shadow-amber-100"
                                                                : "bg-white border-slate-100 text-slate-600 hover:border-primary/20"
                                                    )}>
                                                        <div className="flex justify-between items-center mb-1">
                                                            <span className="opacity-70"><span className="opacity-50 mr-1">#</span>{b.batchNumber}</span>
                                                            <span className={clsx("text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider", isExpired ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-500")}>
                                                                Qty: {b.quantityRemaining}
                                                            </span>
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1.5 opacity-80 text-[10px] uppercase tracking-tight">
                                                            <div>
                                                                <div className="text-[8px] opacity-50">Purchased</div>
                                                                {receivedDate.toLocaleDateString()}
                                                            </div>
                                                            <div className="text-right">
                                                                <div className="text-[8px] opacity-50">Expires</div>
                                                                {expiryDate.toLocaleDateString()}
                                                            </div>
                                                        </div>

                                                        <div className={clsx("mt-1.5 pt-1.5 border-t text-center text-[10px]",
                                                            isExpired ? "border-rose-200 text-rose-700" : "border-slate-100 text-slate-500"
                                                        )}>
                                                            {isExpired
                                                                ? <span className="font-extrabold flex items-center justify-center gap-1"><AlertCircle className="w-3 h-3" /> EXPIRED {Math.abs(daysLeft)} Days Ago</span>
                                                                : <span><span className={clsx("font-extrabold", isCritical ? "text-amber-600" : "text-primary")}>{daysLeft} Days</span> left</span>
                                                            }
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="text-lg font-extrabold text-slate-900">{item.totalQuantity}</div>
                                        <div className="text-[10px] font-bold text-slate-400 uppercase">Units</div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="text-lg font-extrabold text-slate-900 tracking-tight">₹{item.value.toLocaleString()}</div>
                                        <div className="text-[10px] font-bold text-slate-400 uppercase">Valuation</div>
                                    </td>
                                    <td className="px-8 py-6">
                                        {item.totalQuantity < (item.drugDetails?.minReorderLevel || 10) ? (
                                            <div className="inline-flex items-center px-4 py-1.5 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 text-[11px] font-bold uppercase tracking-wider shadow-sm shadow-rose-100">
                                                <AlertCircle className="w-3.5 h-3.5 mr-1.5" />
                                                Critically Low
                                            </div>
                                        ) : (
                                            <div className="inline-flex items-center px-4 py-1.5 rounded-2xl bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold uppercase tracking-wider shadow-sm shadow-primary/10">
                                                <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                                                Shelf Safe
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {!isLoading && filteredInventory?.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-8 py-32 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="p-6 bg-slate-50 rounded-full">
                                                <Search className="w-12 h-12 text-slate-300" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-bold text-slate-900">No matches found</h3>
                                                <p className="text-sm font-medium text-slate-500">Try adjusting your search filters</p>
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Inventory;
