import React from 'react';
import { toast } from '@/hooks/use-toast';
import { Bell, CheckCircle, AlertCircle, Info } from 'lucide-react';

interface FirebaseToastOptions {
    title: string;
    body: string;
    type?: 'new_order' | 'order_status_updated' | 'system' | 'payment' | 'other';
    duration?: number;
}

const getNotificationIcon = (type: string) => {
    switch (type) {
        case 'new_order':
        case 'order_status_updated':
            return <CheckCircle className="h-5 w-5 text-green-600" />;
        case 'payment':
            return <AlertCircle className="h-5 w-5 text-blue-600" />;
        case 'system':
            return <Info className="h-5 w-5 text-orange-600" />;
        default:
            return <Bell className="h-5 w-5 text-blue-600" />;
    }
};

const getToastStyle = (type: string) => {
    switch (type) {
        case 'new_order':
        case 'order_status_updated':
            return "border-green-200 bg-green-50 text-green-900";
        case 'payment':
            return "border-blue-200 bg-blue-50 text-blue-900";
        case 'system':
            return "border-orange-200 bg-orange-50 text-orange-900";
        default:
            return "border-blue-200 bg-blue-50 text-blue-900";
    }
};

export const showFirebaseToast = ({ title, body, type = 'other', duration = 6000 }: FirebaseToastOptions) => {
    const icon = getNotificationIcon(type);
    const className = getToastStyle(type);

    toast({
        duration,
        className: `${className} border-l-4`,
        description: (
            <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5">
                    {icon}
                </div>
                <div className="flex-1">
                    <h4 className="font-semibold text-sm mb-1">{title}</h4>
                    <p className="text-sm opacity-90">{body}</p>
                </div>
            </div>
        ),
    });
};

export default showFirebaseToast;