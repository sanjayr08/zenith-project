import React from 'react';
import { Package, AlertOctagon, CalendarClock, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

interface InventoryQuickViewProps {
    totalItems: number;
    lowStockCount: number;
    expiringSoonCount: number;
}

const InventoryQuickView: React.FC<InventoryQuickViewProps> = ({
    totalItems,
    lowStockCount,
    expiringSoonCount
}) => {
    return (
        <div className="glass-card bg-gradient-to-br from-indigo-500/5 to-purple-500/5 border-white/20 p-6">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-bold text-slate-800">Inventory Status</h3>
                    <p className="text-sm text-slate-500">Quick stock overview</p>
                </div>
                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-500">
                    <Package className="w-5 h-5" />
                </div>
            </div>

            <div className="space-y-4 mb-6">
                <div className="flex items-center justify-between p-3 bg-white/50 rounded-xl border border-white/40">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 text-primary rounded-lg">
                            <Package className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-medium text-slate-600">Total Items</span>
                    </div>
                    <span className="text-lg font-bold text-slate-800">{totalItems}</span>
                </div>

                <div className="flex items-center justify-between p-3 bg-white/50 rounded-xl border border-white/40">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                            <AlertOctagon className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-medium text-slate-600">Low Stock</span>
                    </div>
                    <span className="text-lg font-bold text-amber-600">{lowStockCount}</span>
                </div>

                <div className="flex items-center justify-between p-3 bg-white/50 rounded-xl border border-white/40">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                            <CalendarClock className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-medium text-slate-600">Expiring Soon</span>
                    </div>
                    <span className="text-lg font-bold text-rose-600">{expiringSoonCount}</span>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <Link to="/inventory" className="btn-secondary justify-center text-sm py-2.5">
                    View Stock
                </Link>
                <Link to="/sales" className="btn-primary justify-center text-sm py-2.5 shadow-indigo-500/20">
                    <Plus className="w-4 h-4 mr-1" />
                    New Sale
                </Link>
            </div>
        </div>
    );
};

export default InventoryQuickView;
