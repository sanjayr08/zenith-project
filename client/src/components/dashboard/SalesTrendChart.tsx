import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface ChartData {
    date: string;
    sales: number;
}

interface SalesTrendChartProps {
    data?: ChartData[];
}

// Mock data if none provided
const mockData = [
    { date: 'Mon', sales: 4000 },
    { date: 'Tue', sales: 3000 },
    { date: 'Wed', sales: 2000 },
    { date: 'Thu', sales: 2780 },
    { date: 'Fri', sales: 1890 },
    { date: 'Sat', sales: 2390 },
    { date: 'Sun', sales: 3490 },
];

const SalesTrendChart: React.FC<SalesTrendChartProps> = ({ data = mockData }) => {
    return (
        <div className="glass-card bg-white/60 border-white/20 p-6 flex flex-col h-full min-h-[300px]">
            <div className="mb-6">
                <h3 className="text-lg font-bold text-slate-800">Sales Trend</h3>
                <p className="text-sm text-slate-500">Weekly sales performance</p>
            </div>

            <div className="flex-1 w-full h-[250px] sm:h-auto">
                <ResponsiveContainer width="100%" height="100%" minHeight={200}>
                    <AreaChart
                        data={data}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                        <defs>
                            <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis
                            dataKey="date"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#64748b', fontSize: 12 }}
                            dy={10}
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#64748b', fontSize: 12 }}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                                borderRadius: '12px',
                                border: 'none',
                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                            }}
                            cursor={{ stroke: '#10b981', strokeWidth: 1, strokeDasharray: '4 4' }}
                        />
                        <Area
                            type="monotone"
                            dataKey="sales"
                            stroke="#10b981"
                            strokeWidth={3}
                            fillOpacity={1}
                            fill="url(#colorSales)"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default SalesTrendChart;
