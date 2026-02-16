import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { ShoppingBag, CreditCard, History, FileText, Loader2 } from 'lucide-react';
import BillingPos from '../components/BillingPos';

const Sales: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'pos' | 'history'>('pos');

    const { data: sales, isLoading } = useQuery({
        queryKey: ['sales'],
        queryFn: () => api.get('/sales/history').then(res => res.data.data)
    });

    return (
        <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
            {/* Header & Tabs */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold text-white tracking-tight mb-2">Sales Terminal</h1>
                    <p className="text-slate-400 font-medium">Process transactions and audit history.</p>
                </div>

                <div className="flex p-1 bg-slate-900/50 backdrop-blur-xl border border-white/5 rounded-xl">
                    <button
                        onClick={() => setActiveTab('pos')}
                        className={`px-6 py-2.5 rounded-lg flex items-center gap-2 text-sm font-bold transition-all duration-300 ${activeTab === 'pos' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-400 hover:text-white'}`}
                    >
                        <CreditCard className="w-4 h-4" />
                        New Sale (POS)
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`px-6 py-2.5 rounded-lg flex items-center gap-2 text-sm font-bold transition-all duration-300 ${activeTab === 'history' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white'}`}
                    >
                        <History className="w-4 h-4" />
                        Audit Ledger
                    </button>
                </div>
            </div>

            {/* Content Area */}
            {activeTab === 'pos' ? (
                <div className="animate-fade-in-up">
                    <BillingPos />
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 animate-fade-in-up">
                    {isLoading && (
                        <div className="flex flex-col items-center justify-center py-32 space-y-4">
                            <Loader2 className="w-12 h-12 text-primary animate-spin" />
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Loading Records...</p>
                        </div>
                    )}

                    {!isLoading && sales?.length === 0 && (
                        <div className="text-center py-20 bg-white/5 rounded-3xl border border-white/5 border-dashed">
                            <FileText className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                            <h3 className="text-xl font-bold text-slate-300">No Sales Record Found</h3>
                            <p className="text-slate-500 mt-2">Start a new transaction in the POS tab.</p>
                        </div>
                    )}

                    {sales?.map((sale: any) => (
                        <div key={sale._id} className="glass-card p-1 overflow-hidden group hover:shadow-2xl hover:shadow-primary/5 transition-all duration-500">
                            <div className="p-6 md:p-8 bg-slate-900/40 backdrop-blur-sm">
                                <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-6 mb-8">
                                    <div className="flex items-center gap-5">
                                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 group-hover:scale-110 transition-transform duration-500">
                                            <ShoppingBag className="w-7 h-7" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-3 mb-1">
                                                <h3 className="text-xl font-extrabold text-white">Txn #{sale._id.slice(-8).toUpperCase()}</h3>
                                                <span className="px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full text-[10px] font-bold uppercase tracking-widest">Settled</span>
                                            </div>
                                            <p className="text-sm font-semibold text-slate-500 flex items-center gap-2">
                                                {new Date(sale.createdAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}
                                                <span className="w-1 h-1 rounded-full bg-slate-600" />
                                                {sale.items?.length || 0} items
                                            </p>
                                        </div>
                                    </div>
                                    <div className="lg:text-right px-6 py-4 bg-white/5 rounded-2xl border border-white/5 shadow-sm">
                                        <div className="text-3xl font-black text-white tracking-tighter">₹{sale.totalAmount.toLocaleString()}</div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mt-1">Total Revenue</div>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-[0.2em] mb-4">Line Items • Batch Allocated</div>
                                    {sale.items.map((item: any, i: number) => (
                                        <div key={i} className="flex flex-col xl:flex-row xl:items-center justify-between p-4 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 transition-all duration-300 group/item">
                                            <div className="flex items-center gap-4">
                                                <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-500 group-hover/item:text-primary transition-colors">
                                                    <div className="w-2 h-2 rounded-full bg-current" />
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-200 text-sm">{item.drug?.name || 'Unknown Item'}</div>
                                                    <div className="flex flex-wrap gap-2 mt-2">
                                                        <span className="px-2 py-0.5 bg-slate-800 text-[10px] font-bold text-slate-400 rounded border border-white/5">
                                                            Qty: {item.quantitySold}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-8 mt-4 xl:mt-0 xl:pl-8 xl:border-l border-white/5">
                                                <div className="text-center">
                                                    <div className="text-sm font-bold text-slate-300">₹{item.sellingPrice}</div>
                                                    <div className="text-[9px] font-extrabold text-slate-600 uppercase">Unit Price</div>
                                                </div>
                                                <div className="text-right min-w-[80px]">
                                                    <div className="text-sm font-black text-primary">₹{(item.quantitySold * item.sellingPrice).toLocaleString()}</div>
                                                    <div className="text-[9px] font-extrabold text-slate-600 uppercase">Subtotal</div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Sales;

