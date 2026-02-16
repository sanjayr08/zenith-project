
import { useEffect, useState } from 'react';
import api from '../services/api';
import PayPalSubscriptionButton from '../components/PayPalSubscriptionButton';
import { toast } from 'sonner';

export default function Subscription() {
    const [status, setStatus] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStatus();
    }, []);

    const fetchStatus = async () => {
        try {
            const res = await api.get('/paypal/subscription/status');
            setStatus(res.data.data);
        } catch (error) {
            console.error("Failed to fetch subscription status", error);
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = async () => {
        if (!confirm('Are you sure you want to cancel your subscription? You will lose premium access immediately.')) return;
        try {
            toast.loading('Cancelling subscription...');
            await api.post('/paypal/subscription/cancel');
            toast.dismiss();
            toast.success('Subscription cancelled successfully');
            fetchStatus();
        } catch (error) {
            toast.dismiss();
            toast.error('Failed to cancel subscription');
            console.error(error);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading subscription details...</div>;

    const planId = import.meta.env.VITE_PAYPAL_PLAN_ID || "P-3WO078028D554522MM5Z5Q3Q"; // Default sandbox plan ID

    return (
        <div className="p-6 max-w-4xl mx-auto space-y-6">
            <h1 className="text-3xl font-bold text-slate-100">Subscription Management</h1>

            {status?.active ? (
                <div className="bg-primary/5 p-6 rounded-lg border border-primary/20 shadow-lg">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-semibold text-primary">Active Subscription</h2>
                        <span className="px-3 py-1 bg-primary/20 text-primary text-xs rounded-full border border-primary/30">
                            ACTIVE
                        </span>
                    </div>
                    <p className="text-slate-300 mb-6">You have full access to all premium features.</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 text-sm text-slate-400 bg-slate-900/50 p-4 rounded-md">
                        <div>
                            <span className="block text-xs uppercase tracking-wider text-slate-500 mb-1">Plan ID</span>
                            <span className="font-mono">{status.details?.planId}</span>
                        </div>
                        <div>
                            <span className="block text-xs uppercase tracking-wider text-slate-500 mb-1">Re-billing Date</span>
                            <span>{status.details?.nextBillingDate ? new Date(status.details.nextBillingDate).toLocaleDateString() : 'N/A'}</span>
                        </div>
                        <div>
                            <span className="block text-xs uppercase tracking-wider text-slate-500 mb-1">Subscription ID</span>
                            <span className="font-mono text-xs">{status.details?.subscriptionId}</span>
                        </div>
                        <div>
                            <span className="block text-xs uppercase tracking-wider text-slate-500 mb-1">Start Date</span>
                            <span>{status.details?.startDate ? new Date(status.details.startDate).toLocaleDateString() : 'N/A'}</span>
                        </div>
                    </div>

                    <button
                        onClick={handleCancel}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors text-sm font-medium focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-slate-900"
                    >
                        Cancel Subscription
                    </button>
                    <p className="mt-2 text-xs text-slate-500">Cancellation is immediate and non-reversible.</p>
                </div>
            ) : (
                <div className="bg-slate-800/50 p-8 rounded-lg border border-slate-700 shadow-xl">
                    <div className="text-center mb-8">
                        <h2 className="text-2xl font-bold text-white mb-2">Upgrade to Premium</h2>
                        <p className="text-slate-400 max-w-md mx-auto">
                            Unlock advanced analytics, unlimited inventory tracking, and priority support.
                        </p>
                    </div>

                    <div className="max-w-sm mx-auto bg-white p-6 rounded-xl shadow-lg">
                        <div className="text-center mb-6">
                            <span className="text-3xl font-bold text-slate-900">$29</span>
                            <span className="text-slate-500">/month</span>
                        </div>
                        <PayPalSubscriptionButton planId={planId} />
                        <p className="text-xs text-center text-slate-400 mt-4">
                            Secure payment via PayPal. Cancel anytime.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
