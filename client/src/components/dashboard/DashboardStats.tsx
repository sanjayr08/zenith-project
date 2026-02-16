import React from 'react';
import { IndianRupee, ShoppingBag, Package, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import clsx from 'clsx';

interface MetricProps {
    label: string;
    value: string | number;
    trend?: number; // percentage
    trendLabel?: string;
    icon: React.ElementType;
    color: 'primary' | 'blue' | 'orange' | 'rose';
}

const MetricCard: React.FC<MetricProps> = ({ label, value, trend, trendLabel, icon: Icon, color }) => {
    const colorStyles = {
        primary: 'bg-primary/10 text-primary border-primary/20',
        blue: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
        orange: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
        rose: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
    };

    return (
        <div className="glass-card p-6 border-white/5 bg-white/50 hover:shadow-lg transition-all duration-300">
            <div className="flex items-start justify-between mb-4">
                <div className={clsx("p-3 rounded-xl border", colorStyles[color])}>
                    <Icon className="w-6 h-6" />
                </div>
                {trend !== undefined && (
                    <div className={clsx(
                        "flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full",
                        trend >= 0 ? "bg-primary/10 text-primary" : "bg-rose-500/10 text-rose-600"
                    )}>
                        {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        <span>{Math.abs(trend)}%</span>
                    </div>
                )}
            </div>
            <div>
                <p className="text-sm font-medium text-slate-500 mb-1">{label}</p>
                <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
                {trendLabel && (
                    <p className="text-xs text-slate-400 mt-2">{trendLabel}</p>
                )}
            </div>
        </div>
    );
};

interface DashboardStatsProps {
    todaySalesCount: number;
    todayRevenue: number;
    itemsSold: number;
    lowStockCount: number;
}

const DashboardStats: React.FC<DashboardStatsProps> = ({
    todaySalesCount,
    todayRevenue,
    itemsSold,
    lowStockCount
}) => {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <MetricCard
                label="Today's Revenue"
                value={`₹${todayRevenue.toLocaleString()}`}
                trend={12}
                trendLabel="vs. yesterday"
                icon={IndianRupee}
                color="primary"
            />
            <MetricCard
                label="Sales Count"
                value={todaySalesCount}
                trend={5}
                trendLabel="vs. yesterday"
                icon={ShoppingBag}
                color="blue"
            />
            <MetricCard
                label="Items Sold"
                value={itemsSold}
                trend={8}
                trendLabel="vs. yesterday"
                icon={Package}
                color="orange"
            />
            <MetricCard
                label="Low Stock Alerts"
                value={lowStockCount}
                trend={-2} // Negative is good here? Context matters, but let's assume red is warning.
                trendLabel="Requires attention"
                icon={AlertTriangle}
                color="rose"
            />
        </div>
    );
};

export default DashboardStats;
