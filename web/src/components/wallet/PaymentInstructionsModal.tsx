import { QrPaymentPanel } from "@/components/payment/QrPaymentPanel";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { QrCode } from "lucide-react";

interface DepositResponse {
    success: boolean;
    message: string;
    data: {
        transaction: {
            id: number;
            wallet_id: number;
            user_id: number;
            type: string;
            amount: number;
            balance_after: number;
            created_at: string;
            updated_at: string;
            status: string;
        };
        vietqrLink: string;
        bank_code: string;
        bank_account: string;
        bank_account_name: string;
        amount: number;
        description: string;
    };
}

interface PaymentInstructionsModalProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    transactionData: DepositResponse["data"] | null;
}

const PaymentInstructionsModal = ({ isOpen, onOpenChange, transactionData }: PaymentInstructionsModalProps) => {
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <QrCode className="h-5 w-5" />
                        Hướng dẫn chuyển khoản
                    </DialogTitle>
                </DialogHeader>
                {transactionData && (
                    <QrPaymentPanel
                        data={transactionData}
                        note="Vui lòng chuyển đúng số tiền và nội dung. Số dư ví sẽ được cập nhật sau khi admin xác nhận giao dịch."
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};

export default PaymentInstructionsModal;
