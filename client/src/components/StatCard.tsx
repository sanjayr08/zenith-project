import React from 'react';
import type { LucideIcon } from 'lucide-react';
import clsx from 'clsx';

interface StatCardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    trend?: string;
    trendDirection?: 'up' | 'down' | 'neutral';
    color?: 'blue' | 'green' | 'red' | 'yellow';
}

const StatCard: React.FC<StatCardProps> = ({
    title,
    value,
    icon: Icon,
    trend,
    trendDirection = 'neutral',
    color = 'blue'
}) => {
    const colorStyles = {
        blue: 'from-blue-500 to-indigo-600 text-blue-100 shadow-blue-200',
        green: 'from-primary to-accent text-black shadow-primary/20',
        red: 'from-rose-500 to-red-600 text-rose-100 shadow-rose-200',
        yellow: 'from-amber-500 to-orange-600 text-amber-100 shadow-amber-200',
    };

    const iconStyles = {
        blue: 'bg-blue-50 text-blue-600',
        green: 'bg-primary/10 text-primary border border-primary/20',
        red: 'bg-rose-50 text-rose-600',
        yellow: 'bg-amber-50 text-amber-600',
    };

    return (
        <div className="glass-card p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl group relative overflow-hidden">
            {/* Background Accent */}
            <div className={clsx(
                "absolute -right-4 -top-4 w-24 h-24 rounded-full blur-3xl opacity-20 bg-gradient-to-br transition-all duration-500 group-hover:opacity-30",
                colorStyles[color]
            )} />

            <div className="flex items-center justify-between mb-4 relative z-10">
                <div className={clsx('p-3 rounded-2xl shadow-lg border border-white/5 transition-transform duration-300 group-hover:rotate-12', iconStyles[color], 'bg-opacity-10 backdrop-blur-md')}>
                    <Icon className="w-6 h-6" />
                </div>
                {trend && (
                    <span className={clsx(
                        'text-xs font-bold px-2 py-1 rounded-lg backdrop-blur-md border border-white/5 shadow-lg',
                        trendDirection === 'up' && 'bg-primary/10 text-primary',
                        trendDirection === 'down' && 'bg-rose-500/10 text-rose-400',
                        trendDirection === 'neutral' && 'bg-slate-500/10 text-slate-400'
                    )}>
                        {trend}
                    </span>
                )}
            </div>

            <div className="relative z-10">
                <p className="font-semibold text-slate-400 tracking-wide uppercase text-[10px] mb-1">{title}</p>
                <div className="flex items-baseline gap-2">
                    <h3 className="text-3xl font-extrabold text-white tracking-tight drop-shadow-sm">{value}</h3>
                    {trendDirection !== 'neutral' && (
                        <span className="text-[10px] text-slate-500 font-medium">vs last month</span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default StatCard;
