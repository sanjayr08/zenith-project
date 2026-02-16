import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingCart, TrendingUp, Truck, LogOut, BrainCircuit, Users, Menu, X, CreditCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import clsx from 'clsx';

const Layout: React.FC = () => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    const navigation = [
        // Common Routes
        {
            name: 'Dashboard',
            href: user?.role === 'STAFF' ? '/staff/dashboard' : '/admin/dashboard',
            icon: LayoutDashboard,
            roles: ['ADMIN', 'STAFF']
        },
        {
            name: 'Sales',
            href: '/sales',
            icon: ShoppingCart,
            roles: ['ADMIN', 'STAFF']
        },
        {
            name: 'Inventory',
            href: '/inventory',
            icon: Package,
            roles: ['ADMIN', 'STAFF']
        },
        // Admin Only Routes
        {
            name: 'Analytics',
            href: '/analytics',
            icon: TrendingUp,
            roles: ['ADMIN']
        },
        {
            name: 'AI Insights',
            href: '/insights',
            icon: BrainCircuit,
            roles: ['ADMIN']
        },
        {
            name: 'Purchase',
            href: '/purchase',
            icon: Truck,
            roles: ['ADMIN']
        },
        {
            name: 'Users',
            href: '/users',
            icon: Users,
            roles: ['ADMIN']
        },
        {
            name: 'Subscription',
            href: '/subscription',
            icon: CreditCard,
            roles: ['ADMIN', 'STAFF']
        }
    ].filter(item => user?.role && item.roles.includes(user.role));

    // Close sidebar when route changes on mobile
    React.useEffect(() => {
        setIsSidebarOpen(false);
    }, [location.pathname]);

    return (
        <div className="min-h-screen bg-[#f8fafc] flex selection:bg-primary/10">
            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 z-20 md:hidden backdrop-blur-sm transition-opacity"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={clsx(
                "fixed top-0 left-0 h-full w-72 glass-sidebar z-30 transition-transform duration-300 ease-in-out md:translate-x-0",
                isSidebarOpen ? "translate-x-0" : "-translate-x-full"
            )}>
                <div className="flex items-center justify-between px-8 h-20">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-primary to-accent rounded-xl shadow-lg shadow-primary/20">
                            <LayoutDashboard className="w-6 h-6 text-white" />
                        </div>
                        <span className="text-xl font-bold bg-gradient-to-r from-white to-primary/60 bg-clip-text text-transparent">
                            Zenith Pharma
                        </span>
                    </div>
                    <button
                        onClick={() => setIsSidebarOpen(false)}
                        className="md:hidden text-slate-400 hover:text-white p-1"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <nav className="flex-1 overflow-y-auto py-6">
                    <ul className="space-y-1.5 px-4">
                        {navigation.map((item) => {
                            const isActive = location.pathname === item.href;
                            return (
                                <li key={item.name}>
                                    <Link
                                        to={item.href}
                                        className={clsx(
                                            'nav-link group',
                                            isActive
                                                ? 'nav-link-active'
                                                : 'text-slate-500 hover:bg-white hover:shadow-sm hover:text-slate-900'
                                        )}
                                    >
                                        <item.icon
                                            className={clsx(
                                                'mr-3 h-5 w-5 transition-all duration-300',
                                                isActive ? 'text-primary scale-110' : 'text-slate-400 group-hover:text-slate-600'
                                            )}
                                        />
                                        <span className={isActive ? 'font-semibold' : ''}>{item.name}</span>
                                        {isActive && (
                                            <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary shadow-lg shadow-primary/50" />
                                        )}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className="p-6">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 mb-4 transition-all duration-300 hover:shadow-md">
                        <div className="flex items-center">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent-indigo/20 flex items-center justify-center text-primary font-bold shadow-inner">
                                {user?.name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <div className="ml-3 overflow-hidden">
                                <p className="text-sm font-semibold text-slate-900 truncate">{user?.name}</p>
                                <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">{user?.role}</p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="w-full flex items-center justify-center px-4 py-3 rounded-xl text-sm font-bold text-slate-500 hover:bg-red-50 hover:text-red-600 border border-transparent hover:border-red-100 transition-all duration-300"
                    >
                        <LogOut className="w-4 h-4 mr-2" />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 md:ml-72 min-h-screen flex flex-col">
                {/* Mobile Header with Toggle */}
                <div className="md:hidden h-16 bg-white/50 backdrop-blur-md border-b border-slate-200/50 flex items-center px-4 sticky top-0 z-10">
                    <button
                        onClick={toggleSidebar}
                        className="p-2 -ml-2 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100/50"
                    >
                        <Menu className="w-6 h-6" />
                    </button>
                    <span className="ml-4 font-bold text-slate-700">Zenith Pharma</span>
                </div>

                <div className="p-4 md:p-8 max-w-[1600px] mx-auto animate-fade-in w-full">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default Layout;
