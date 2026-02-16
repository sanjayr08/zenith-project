
import { PayPalButtons, usePayPalScriptReducer, PayPalScriptProvider } from "@paypal/react-paypal-js";
import api from "../services/api";
import { toast } from "sonner";

interface Props {
    planId: string;
}

const ButtonWrapper = ({ planId }: Props) => {
    const [{ isPending }] = usePayPalScriptReducer();

    return (
        <div className="w-full max-w-md mx-auto relative z-0">
            {isPending && <div className="text-center py-4">Loading PayPal Interface...</div>}
            <PayPalButtons
                style={{
                    layout: "vertical",
                    shape: "rect",
                    color: "black",
                    label: "subscribe"
                }}
                createSubscription={(data, actions) => {
                    return actions.subscription.create({
                        plan_id: planId // Using the plan ID explicitly
                    });
                }}
                onApprove={async (data, actions) => {
                    // Alert as requested
                    alert("Subscription ID: " + data.subscriptionID);

                    try {
                        toast.loading('Activating subscription (Saving to DB)...');
                        await api.post('/paypal/subscription/save', {
                            subscriptionId: data.subscriptionID,
                            planId: planId
                        });
                        toast.dismiss();
                        toast.success('Subscription activated! You now have premium access.');
                        // Reload or redirect to dashboard
                        setTimeout(() => window.location.href = '/dashboard', 1500);
                    } catch (error) {
                        toast.dismiss();
                        toast.error('Failed to save subscription. Please contact support.');
                        console.error(error);
                    }
                }}
                onError={(err) => {
                    toast.error('PayPal encountered an error. Please try again.');
                    console.error("PayPal Error:", err);
                }}
            />
        </div>
    );
}

export default function PayPalSubscriptionButton({ planId }: Props) {
    const initialOptions = {
        clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID,
        vault: true,
        intent: "subscription"
    };

    return (
        <PayPalScriptProvider options={initialOptions}>
            <ButtonWrapper planId={planId} />
        </PayPalScriptProvider>
    );
}
