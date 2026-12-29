import VerifyIdentity from "@/components/trading/VerifyIdentity";

export default function IdentityVerification() {
    return (
        <div className="min-h-screen bg-emerald-50/40">
            <section className="border-b bg-white">
                <div className="container mx-auto max-w-4xl px-4 py-8">
                    <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Xác minh tài khoản</p>
                    <h1 className="mt-2 text-3xl font-bold text-emerald-950">Xác minh CCCD</h1>
                    <p className="mt-3 max-w-2xl text-muted-foreground">
                        Hoàn tất xác minh giấy tờ tùy thân để đủ điều kiện nhận ưu đãi cây sâm 1 năm và sử dụng các tính năng cần xác thực.
                    </p>
                </div>
            </section>
            <main className="container mx-auto max-w-4xl px-4 py-6">
                <VerifyIdentity defaultOpen />
            </main>
        </div>
    );
}
