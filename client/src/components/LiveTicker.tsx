import React, { useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { BadgeDollarSign } from 'lucide-react';

const LiveTicker: React.FC = () => {
    const socket = useSocket();
    const [sales, setSales] = useState<any[]>([]);

    useEffect(() => {
        if (!socket) return;

        socket.on('sale:created', (sale: any) => {
            const newSale = {
                id: sale.id,
                amount: sale.totalAmount,
                time: new Date().toLocaleTimeString(),
            };
            setSales(prev => [newSale, ...prev].slice(0, 5)); // Keep last 5
        });

        return () => {
            socket.off('sale:created');
        };
    }, [socket]);

    if (sales.length === 0) return null;

    return (
        <div className="w-full bg-slate-900 text-white overflow-hidden py-2 px-4 shadow-lg mb-6 rounded-lg flex items-center gap-4">
            <div className="flex items-center gap-2 text-primary font-bold whitespace-nowrap">
                <BadgeDollarSign className="w-4 h-4 animate-pulse" />
                <span className="uppercase tracking-wider text-xs">Live Sales</span>
            </div>
            <div className="flex-1 overflow-hidden relative h-6">
                <div className="animate-marquee whitespace-nowrap flex gap-8 items-center absolute w-full">
                    {sales.map((sale) => (
                        <span key={sale.id} className="text-sm font-medium flex items-center gap-2">
                            <span className="text-slate-400">#{sale.id.slice(0, 8)}</span>
                            <span className="text-primary/80 font-bold">₹{sale.amount}</span>
                            <span className="text-slate-500 text-xs">({sale.time})</span>
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default LiveTicker;
