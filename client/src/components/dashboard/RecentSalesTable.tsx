import React, { useState } from 'react';
import { Search, Download } from 'lucide-react';

interface Sale {
    id: string;
    createdAt: string;
    items: any[];
    totalAmount: number;
    paymentMethod?: string; // Optional if not in data yet
}

interface RecentSalesTableProps {
    sales: Sale[];
}

const RecentSalesTable: React.FC<RecentSalesTableProps> = ({ sales }) => {
    const [searchTerm, setSearchTerm] = useState('');

    // Filter sales based on search term (ID or basically anything accessible)
    // In a real app, this might be server-side search
    const filteredSales = sales?.filter(sale =>
        sale.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sale.totalAmount.toString().includes(searchTerm)
    ) || [];

    const exportCSV = () => {
        // Simple CSV export logic
        const headers = ['Date', 'Time', 'Items Count', 'Total Amount'];
        const rows = filteredSales.map(sale => [
            new Date(sale.createdAt).toLocaleDateString(),
            new Date(sale.createdAt).toLocaleTimeString(),
            sale.items?.length || 0,
            sale.totalAmount
        ]);

        const csvContent = "data:text/csv;charset=utf-8,"
            + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "recent_sales.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="glass-card bg-white/60 border-white/20 p-6 flex flex-col h-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h3 className="text-lg font-bold text-slate-800">Recent Transactions</h3>
                    <p className="text-sm text-slate-500">Overview of recent billing activity</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search transactions..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 w-full sm:w-64"
                        />
                    </div>
                    <button
                        onClick={exportCSV}
                        className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-primary transition-colors"
                        title="Export CSV"
                        aria-label="Export to CSV"
                    >
                        <Download className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-auto -mx-6 px-6">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-slate-100">
                            <th className="py-3 px-2 text-xs font-bold text-slate-500 uppercase tracking-wider">Time</th>
                            <th className="py-3 px-2 text-xs font-bold text-slate-500 uppercase tracking-wider">Items</th>
                            <th className="py-3 px-2 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                            <th className="py-3 px-2 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Amount</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {filteredSales.length > 0 ? (
                            filteredSales.slice(0, 10).map((sale) => (
                                <tr key={sale.id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="py-3 px-2">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-semibold text-slate-700">
                                                {new Date(sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                            <span className="text-[10px] text-slate-400">
                                                {new Date(sale.createdAt).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="py-3 px-2 text-sm text-slate-600">
                                        <div className="flex items-center gap-2">
                                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-xs font-medium text-slate-600">
                                                {sale.items?.length || 0}
                                            </span>
                                            <span className="text-xs text-slate-500">items</span>
                                        </div>
                                    </td>
                                    <td className="py-3 px-2">
                                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                                            Completed
                                        </span>
                                    </td>
                                    <td className="py-3 px-2 text-right">
                                        <span className="text-sm font-bold text-slate-800">
                                            ₹{sale.totalAmount.toLocaleString()}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={4} className="py-12 text-center">
                                    <div className="flex flex-col items-center justify-center text-slate-400">
                                        <Search className="w-8 h-8 mb-2 opacity-50" />
                                        <p className="text-sm">No transactions found.</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            {filteredSales.length > 10 && (
                <div className="mt-4 pt-4 border-t border-slate-100 text-center">
                    <button className="text-sm font-medium text-primary hover:text-primary-focus">
                        View All Transactions
                    </button>
                </div>
            )}
        </div>
    );
};

export default RecentSalesTable;
