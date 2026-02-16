import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Minus, Trash2, ShoppingCart, CreditCard, Package, Loader2 } from 'lucide-react';
import api from '../services/api';

const BillingPos: React.FC = () => {
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [cart, setCart] = useState<any[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch Inventory for Search
    const { data: inventory, isLoading: isLoadingInventory } = useQuery({
        queryKey: ['inventory-pos'],
        queryFn: () => api.get('/inventory').then(res => res.data.data)
    });

    // Filter Inventory
    const filteredInventory = useMemo(() => {
        if (!inventory) return [];
        if (!searchTerm) return inventory.slice(0, 10);
        return inventory.filter((item: any) =>
            item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.batches.some((b: any) => b.batchNumber.toLowerCase().includes(searchTerm.toLowerCase()))
        ).slice(0, 5);
    }, [inventory, searchTerm]);

    // Cart Operations
    const addToCart = (item: any) => {
        const existingItem = cart.find(c => c.drugId === item.id);
        const batch = item.batches && item.batches.length > 0 ? item.batches[0] : null;

        if (!batch) {
            alert("No stock available for this item");
            return;
        }

        if (existingItem) {
            setCart(cart.map(c => c.drugId === item.id
                ? { ...c, quantity: c.quantity + 1 }
                : c
            ));
        } else {
            setCart([...cart, {
                drugId: item.id,
                name: item.name,
                batchId: batch.id,
                batchNumber: batch.batchNumber, // Visual only
                price: batch.sellingPrice || 100, // Fallback price if not set
                quantity: 1,
                maxStock: batch.quantityRemaining
            }]);
        }
    };

    const updateQuantity = (drugId: string, delta: number) => {
        setCart(cart.map(item => {
            if (item.drugId === drugId) {
                const newQty = item.quantity + delta;
                if (newQty < 1) return item;
                if (newQty > item.maxStock) {
                    // Optional: Show toast "Max stock reached"
                    return item;
                }
                return { ...item, quantity: newQty };
            }
            return item;
        }));
    };

    const removeFromCart = (drugId: string) => {
        setCart(cart.filter(item => item.drugId !== drugId));
    };

    // Calculations
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.18; // 18% GST Assumption
    const total = subtotal + tax;

    // Checkout
    const checkoutMutation = useMutation({
        mutationFn: (saleData: any) => api.post('/sales', saleData),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['inventory-pos'] }); // Update stock
            setCart([]);
            setSearchTerm('');
            // Optional: Show success toast
        },
        onError: (err: any) => {
            console.error(err);
            alert("Failed to process sale. Please check stock levels.");
        }
    });

    const handleCheckout = () => {
        if (cart.length === 0) return;
        setIsSubmitting(true);

        const payload = {
            items: cart.map(item => ({
                drugId: item.drugId,
                quantity: item.quantity,
                batchId: item.batchId
            }))
        };

        checkoutMutation.mutate(payload, {
            onSettled: () => setIsSubmitting(false)
        });
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)]">
            {/* Left Panel: Item Search & Selection */}
            <div className="lg:col-span-2 flex flex-col gap-6">
                {/* Search Bar */}
                <div className="glass-card p-4 flex items-center gap-4 sticky top-0 z-10 bg-slate-900/50 backdrop-blur-xl border-white/10">
                    <Search className="w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search medicines by name or batch..."
                        className="bg-transparent border-none outline-none text-white w-full placeholder:text-slate-500 font-medium"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        autoFocus
                    />
                    {isLoadingInventory && <Loader2 className="w-4 h-4 text-primary animate-spin" />}
                </div>

                {/* Results Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto pr-2 pb-20">
                    {filteredInventory.map((item: any) => {
                        const batch = item.batches?.[0];
                        const price = batch?.sellingPrice || 100;
                        const stock = batch?.quantityRemaining || 0;
                        const outOfStock = stock === 0;

                        return (
                            <button
                                key={item.id}
                                onClick={() => !outOfStock && addToCart(item)}
                                disabled={outOfStock}
                                className={`glass-card p-4 flex items-center justify-between group transition-all duration-300 text-left ${outOfStock ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:border-primary/50 hover:bg-primary/5'}`}
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${outOfStock ? 'bg-slate-800 text-slate-500' : 'bg-primary/10 text-primary group-hover:bg-primary group-hover:text-black transition-colors'}`}>
                                        <Package className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white group-hover:text-primary transition-colors">{item.name}</h3>
                                        <div className="flex items-center gap-2 text-xs text-slate-400">
                                            <span className="uppercase tracking-wider">Batch: {batch?.batchNumber || 'N/A'}</span>
                                            <span className="w-1 h-1 rounded-full bg-slate-500"></span>
                                            <span className={stock < 10 ? 'text-orange-400 font-bold' : 'text-slate-400'}>
                                                Stock: {stock}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="font-bold text-white text-lg">₹{price}</div>
                                    <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Per Unit</div>
                                </div>
                            </button>
                        );
                    })}

                    {filteredInventory.length === 0 && !isLoadingInventory && (
                        <div className="col-span-full py-12 text-center text-slate-500 flex flex-col items-center">
                            <Package className="w-12 h-12 mb-4 opacity-20" />
                            <p>No products found matching "{searchTerm}"</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Right Panel: Current Cart */}
            <div className="glass-card flex flex-col h-full border-primary/20 bg-slate-900/60 sticky top-4">
                <div className="p-6 border-b border-white/5 bg-white/5">
                    <div className="flex items-center justify-between mb-1">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <ShoppingCart className="w-5 h-5 text-primary" />
                            Current Sale
                        </h2>
                        <span className="text-xs font-bold text-slate-400 bg-slate-800 px-2 py-1 rounded-lg">
                            {cart.length} ITEMS
                        </span>
                    </div>
                </div>

                {/* Cart Items */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {cart.map((item) => (
                        <div key={item.drugId} className="p-3 bg-white/5 rounded-xl border border-white/5 flex flex-col gap-3 group hover:border-primary/30 transition-colors">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h4 className="font-bold text-slate-200 text-sm">{item.name}</h4>
                                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">BATCH: {item.batchNumber}</p>
                                </div>
                                <button onClick={() => removeFromCart(item.drugId)} className="text-slate-600 hover:text-red-400 transition-colors p-1">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3 bg-slate-900 rounded-lg p-1 border border-white/5">
                                    <button onClick={() => updateQuantity(item.drugId, -1)} className="p-1 hover:bg-slate-700 rounded-md text-slate-400 hover:text-white transition-colors">
                                        <Minus className="w-3 h-3" />
                                    </button>
                                    <span className="text-xs font-bold text-white w-4 text-center">{item.quantity}</span>
                                    <button onClick={() => updateQuantity(item.drugId, 1)} className="p-1 hover:bg-emerald-600 rounded-md text-slate-400 hover:text-white transition-colors">
                                        <Plus className="w-3 h-3" />
                                    </button>
                                </div>
                                <div className="font-bold text-primary text-sm">
                                    ₹{(item.price * item.quantity).toLocaleString()}
                                </div>
                            </div>
                        </div>
                    ))}

                    {cart.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-4 opacity-50">
                            <ShoppingCart className="w-12 h-12" />
                            <p className="text-sm font-medium">Cart is empty</p>
                        </div>
                    )}
                </div>

                {/* Totals Section */}
                <div className="p-6 bg-slate-900/80 border-t border-white/10 space-y-4">
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between text-slate-400">
                            <span>Subtotal</span>
                            <span>₹{subtotal.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                            <span>Tax (18%)</span>
                            <span>₹{tax.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-white font-bold text-lg pt-2 border-t border-white/10">
                            <span>Total</span>
                            <span className="text-primary">₹{total.toLocaleString()}</span>
                        </div>
                    </div>

                    <button
                        onClick={handleCheckout}
                        disabled={cart.length === 0 || isSubmitting}
                        className="w-full btn-premium py-4 flex items-center justify-center gap-2 font-bold text-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <>
                                <CreditCard className="w-5 h-5" />
                                Process Payment
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BillingPos;
