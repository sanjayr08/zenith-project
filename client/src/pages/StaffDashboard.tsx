import React, { Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { Sparkles, Calendar, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import DatasetUploadWidget from '../components/DatasetUploadWidget';
import AboutSection from '../components/AboutSection';
import DashboardStats from '../components/dashboard/DashboardStats';
import RecentSalesTable from '../components/dashboard/RecentSalesTable';
import InventoryQuickView from '../components/dashboard/InventoryQuickView';
import { Loader2 } from 'lucide-react';

// Lazy load the chart for performance
const SalesTrendChart = React.lazy(() => import('../components/dashboard/SalesTrendChart'));

const StaffDashboard: React.FC = () => {
    const { user } = useAuth();
    const today = new Date();

    // Fetch only permitted data
    const { data: salesData } = useQuery({
        queryKey: ['mySales'],
        queryFn: () => api.get('/sales/history').then(res => res.data.data)
    });

    const { data: inventoryData } = useQuery({
        queryKey: ['inventoryStatus'],
        queryFn: () => api.get('/inventory/status').then(res => res.data.data)
    });

    // Calculated Stats
    const todaySalesCount = salesData?.filter((s: any) => new Date(s.createdAt).toDateString() === today.toDateString()).length || 0;

    // Ensure totalAmount is a valid number
    const todayRevenue = salesData
        ?.filter((s: any) => new Date(s.createdAt).toDateString() === today.toDateString())
        .reduce((acc: number, curr: any) => acc + (Number(curr.totalAmount) || 0), 0) || 0;

    // Fix itemsSold calculation
    const itemsSold = salesData
        ?.filter((s: any) => new Date(s.createdAt).toDateString() === today.toDateString())
        .reduce((acc: number, curr: any) => acc + (curr.items?.length || 0), 0) || 0;

    const totalItems = inventoryData?.reduce((acc: number, curr: any) => acc + (curr.totalStock || 0), 0) || 0;
    const lowStockCount = inventoryData?.filter((i: any) => i.totalStock < 10).length || 0; // Assuming threshold 10
    const expiringSoonCount = 5; // Placeholder/Mock for now as backend might not return this yet

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                            <Sparkles className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">Staff Portal</span>
                    </div>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-slate-800 tracking-tight leading-tight">
                        Welcome back, {user?.name?.split(' ')[0]}
                    </h1>
                    <div className="flex items-center gap-2 mt-2 text-slate-500 text-sm font-medium">
                        <Calendar className="w-4 h-4" />
                        <span>{today.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <Link to="/sales" className="btn-primary shadow-primary/25 hover:shadow-primary/50">
                        <Plus className="w-5 h-5 mr-2" />
                        New Sale
                    </Link>
                </div>
            </div>

            {/* KPI Stats */}
            <DashboardStats
                todaySalesCount={todaySalesCount}
                todayRevenue={todayRevenue}
                itemsSold={itemsSold}
                lowStockCount={lowStockCount}
            />

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left Column (Analytics & Tables) */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Sales Chart */}
                    <Suspense fallback={
                        <div className="h-[300px] glass-card flex items-center justify-center">
                            <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
                        </div>
                    }>
                        <SalesTrendChart />
                    </Suspense>

                    {/* Recent Transactions */}
                    <RecentSalesTable sales={salesData || []} />
                </div>

                {/* Right Column (Inventory & Utilities) */}
                <div className="lg:col-span-1 space-y-6">
                    <InventoryQuickView
                        totalItems={totalItems}
                        lowStockCount={lowStockCount}
                        expiringSoonCount={expiringSoonCount}
                    />

                    <DatasetUploadWidget
                        title="Quick Upload"
                        datasetType="SALES"
                        iconColor="orange"
                    />

                    <AboutSection />
                </div>
            </div>
        </div>
    );
};

export default StaffDashboard;
