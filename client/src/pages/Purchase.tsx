import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { Plus, Trash2, Save, Loader2, ShoppingBag, AlertCircle } from 'lucide-react';

const Purchase: React.FC = () => {
    const queryClient = useQueryClient();
    const [supplierId, setSupplierId] = useState('');
    const [items, setItems] = useState<any[]>([{
        drug: '', batchNumber: '', expiryDate: '', quantity: 0, purchasePrice: 0, sellingPrice: 0
    }]);

    const { data: metadata } = useQuery({
        queryKey: ['metadata'],
        queryFn: () => api.get('/inventory/metadata').then(res => res.data.data)
    });

    const createPOMutation = useMutation({
        mutationFn: (data: any) => api.post('/inventory/purchase', data),
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            for (const item of items) {
                await createPOMutation.mutateAsync({
                    drugId: item.drug,
                    batchNumber: item.batchNumber,
                    supplierId: supplierId || undefined,
                    expiryDate: item.expiryDate,
                    quantity: item.quantity,
                    unitCost: item.purchasePrice
                });
            }
            alert('Purchase Order Created & Stock Ingested!');
            setItems([{ drug: '', batchNumber: '', expiryDate: '', quantity: 0, purchasePrice: 0, sellingPrice: 0 }]);
            setSupplierId('');
            queryClient.invalidateQueries({ queryKey: ['inventory'] });
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed to create PO');
        }
    };

    const handleAddItem = () => {
        setItems([...items, { drug: '', batchNumber: '', expiryDate: '', quantity: 0, purchasePrice: 0, sellingPrice: 0 }]);
    };

    const handleRemoveItem = (index: number) => {
        setItems(items.filter((_, i) => i !== index));
    };

    const handleItemChange = (index: number, field: string, value: any) => {
        const newItems = [...items];
        newItems[index][field] = value;
        setItems(newItems);
    };

    return (
        <div className="max-w-5xl mx-auto space-y-10 animate-fade-in pb-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-8">
                <div>
                    <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2">Inventory Ingestion</h1>
                    <p className="text-slate-500 font-medium text-lg">Record and validate new stock arrivals with precision.</p>
                </div>
                <div className="flex gap-3">
                    <button className="px-5 py-2.5 rounded-xl font-bold bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4" />
                        PO History
                    </button>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
                <div className="glass-card p-8 bg-white/60">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-primary/10 rounded-lg text-primary">
                            <Plus className="w-5 h-5" />
                        </div>
                        <h2 className="text-sm font-extrabold text-slate-400 uppercase tracking-[0.2em]">Source Intelligence</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700 ml-1">Select Supplier</label>
                            <select
                                className="input-premium appearance-none bg-no-repeat bg-[right_1rem_center]"
                                style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' fill=\'none\' viewBox=\'0\' stroke=\'currentColor\'%3E%3Cpath stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'2\' d=\'M19 9l-7 7-7-7\'%3E%3C/path%3E%3C/svg%3E")' }}
                                value={supplierId}
                                onChange={e => setSupplierId(e.target.value)}
                                required
                            >
                                <option value="">-- Choose verified vendor --</option>
                                {metadata?.suppliers?.map((s: any) => (
                                    <option key={s._id} value={s._id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="p-4 bg-primary/[0.03] border border-primary/10 rounded-2xl flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-primary shadow-sm">
                                <AlertCircle className="w-6 h-6" />
                            </div>
                            <p className="text-xs font-semibold text-slate-500 leading-relaxed">
                                Ensure all batch numbers match the physical packaging for accurate FEFO traceability.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="flex items-center justify-between px-2">
                        <div className="flex items-center gap-2">
                            <h2 className="text-sm font-extrabold text-slate-400 uppercase tracking-[0.2em]">Manifest Items</h2>
                            <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md text-[10px] font-bold">{items.length}</span>
                        </div>
                    </div>

                    {items.map((item, index) => (
                        <div key={index} className="glass-card p-8 bg-white/40 border-slate-100/50 relative group/card transition-all duration-300 hover:bg-white/60">
                            <button
                                type="button"
                                onClick={() => handleRemoveItem(index)}
                                className="absolute top-6 right-6 p-2 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all opacity-0 group-hover/card:opacity-100"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>

                            <div className="grid grid-cols-1 md:grid-cols-6 gap-8">
                                <div className="md:col-span-3 space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Drug Identity</label>
                                    <select
                                        className="input-premium"
                                        value={item.drug}
                                        onChange={e => handleItemChange(index, 'drug', e.target.value)}
                                        required
                                    >
                                        <option value="">-- Select drug from registry --</option>
                                        {metadata?.drugs?.map((d: any) => (
                                            <option key={d._id} value={d._id}>{d.name} ({d.unit})</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="md:col-span-3 grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Batch #</label>
                                        <input
                                            type="text"
                                            className="input-premium"
                                            placeholder="B-0000"
                                            value={item.batchNumber}
                                            onChange={e => handleItemChange(index, 'batchNumber', e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Expiry Date</label>
                                        <input
                                            type="date"
                                            className="input-premium"
                                            value={item.expiryDate}
                                            onChange={e => handleItemChange(index, 'expiryDate', e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="md:col-span-2 space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Quantity</label>
                                    <input
                                        type="number"
                                        className="input-premium font-bold text-slate-900"
                                        min="1"
                                        value={item.quantity}
                                        onChange={e => handleItemChange(index, 'quantity', parseInt(e.target.value))}
                                        required
                                    />
                                </div>

                                <div className="md:col-span-2 space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Purchase Cost</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                        <input
                                            type="number"
                                            className="input-premium pl-8 font-bold text-slate-900"
                                            min="0" step="0.01"
                                            value={item.purchasePrice}
                                            onChange={e => handleItemChange(index, 'purchasePrice', parseFloat(e.target.value))}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="md:col-span-2 space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Market Price</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                        <input
                                            type="number"
                                            className="input-premium pl-8 font-bold text-primary"
                                            min="0" step="0.01"
                                            value={item.sellingPrice}
                                            onChange={e => handleItemChange(index, 'sellingPrice', parseFloat(e.target.value))}
                                            required
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="flex flex-col md:flex-row gap-4 justify-between pt-10 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={handleAddItem}
                        className="flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 text-slate-500 font-bold hover:bg-white hover:border-primary/30 hover:text-primary transition-all duration-300"
                    >
                        <Plus className="w-5 h-5" />
                        Append Row
                    </button>

                    <button
                        type="submit"
                        disabled={createPOMutation.isPending}
                        className="btn-premium flex items-center justify-center gap-3 px-12 py-4 text-lg shadow-2xl shadow-primary/20"
                    >
                        {createPOMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
                        Commit Ingestion
                    </button>
                </div>
            </form>
        </div>
    );
};

export default Purchase;
