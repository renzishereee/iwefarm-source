import { useState, useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import QRCode from "qrcode";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { QrCode } from "lucide-react";
import {
    ChevronRight,
    ChevronDown,
    Search,
    Users,
    Loader2,
    Phone,
    TrendingUp,
    Coins,
    X,
} from "lucide-react";
import { networkApi, usersApi, AgentRole, NetworkNode } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "@/components/ui/use-toast";
import { AGENT_ROLE_ORDER, roleBadgeClass, useMoney, initials } from "./shared";

function TreeNode({
    node,
    depth,
    selectedId,
    onSelect,
    filters,
}: {
    node: NetworkNode;
    depth: number;
    selectedId: number | null;
    onSelect: (n: NetworkNode) => void;
    filters: { agent_role?: AgentRole; is_active?: boolean };
}) {
    const { t } = useTranslation();
    const money = useMoney();
    const [expanded, setExpanded] = useState(false);
    const canExpand = node.children_count > 0;

    const { data, isLoading } = useQuery({
        queryKey: ["network-tree", node.id, filters],
        queryFn: () =>
            networkApi.getTree({
                parent_id: node.id,
                agent_role: filters.agent_role,
                is_active: filters.is_active,
                limit: 100,
            }),
        enabled: expanded && canExpand,
    });
    const children: NetworkNode[] = data?.data?.children ?? [];

    return (
        <div>
            <div
                className={`flex items-center gap-2 rounded-md px-2 py-2 cursor-pointer hover:bg-muted/60 transition-colors ${
                    selectedId === node.id ? "bg-primary/10 ring-1 ring-primary/30" : ""
                }`}
                style={{ paddingLeft: depth * 20 + 4 }}
                onClick={() => onSelect(node)}
            >
                <button
                    type="button"
                    className="flex h-5 w-5 shrink-0 items-center justify-center text-muted-foreground"
                    onClick={(e) => {
                        e.stopPropagation();
                        if (canExpand) setExpanded((v) => !v);
                    }}
                    aria-label={expanded ? "collapse" : "expand"}
                >
                    {canExpand ? (
                        expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />
                    ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
                    )}
                </button>

                <Avatar className="h-7 w-7 shrink-0">
                    <AvatarImage src={node.avatar_url ?? undefined} />
                    <AvatarFallback className="text-[10px]">{initials(node.full_name)}</AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{node.full_name}</span>
                        <Badge variant="outline" className={`text-[10px] ${roleBadgeClass[node.agent_role]}`}>
                            {t(`network.role.${node.agent_role}`)}
                        </Badge>
                        {!node.is_active && (
                            <Badge variant="outline" className="text-[10px] text-red-600 border-red-300">
                                {t("network.inactive")}
                            </Badge>
                        )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                        {node.phone && (
                            <span className="inline-flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {node.phone}
                            </span>
                        )}
                        {canExpand && (
                            <span className="inline-flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {node.children_count}
                            </span>
                        )}
                    </div>
                </div>

                <div className="hidden sm:block text-right">
                    <div className="text-xs font-medium text-emerald-700">{money(node.personal_sales)}</div>
                    <div className="text-[10px] text-muted-foreground">{t("network.personalSales")}</div>
                </div>
            </div>

            {expanded && (
                <div>
                    {isLoading ? (
                        <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground" style={{ paddingLeft: (depth + 1) * 20 + 8 }}>
                            <Loader2 className="h-3 w-3 animate-spin" /> {t("common.loading")}
                        </div>
                    ) : children.length === 0 ? (
                        <div className="py-1.5 text-xs text-muted-foreground" style={{ paddingLeft: (depth + 1) * 20 + 8 }}>
                            {t("network.noChildren")}
                        </div>
                    ) : (
                        children.map((c) => (
                            <TreeNode key={c.id} node={c} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} filters={filters} />
                        ))
                    )}
                </div>
            )}
        </div>
    );
}

function MemberDetail({
    member,
    viewerAgentRole,
    onClose,
}: {
    member: NetworkNode;
    viewerAgentRole: AgentRole | null;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const money = useMoney();
    const qc = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ["network-member", member.id],
        queryFn: () => networkApi.getMemberSummary(member.id),
    });
    const s = data?.data;

    const { user } = useAuth();
    const isAdmin = user?.role === "admin" || user?.role === "staff";
    const canAssign = isAdmin || viewerAgentRole === "tong_dai_ly" || viewerAgentRole === "dai_ly";
    const assignableRoles: AgentRole[] = isAdmin
        ? ["tong_dai_ly", "dai_ly", "ctv", "customer"]
        : viewerAgentRole === "dai_ly"
            ? ["ctv"]
            : ["dai_ly", "ctv", "customer"];
    const [refCodeInput, setRefCodeInput] = useState("");
    const [showQr, setShowQr] = useState(false);
    const changeReferrerMutation = useMutation({
        mutationFn: (code: string) => usersApi.changeMemberReferrer(member.id, { referral_code: code }),
        onSuccess: (res: { success?: boolean; message?: string }) => {
            if (res?.success) {
                toast({ title: res?.message || t("network.referrerChanged", "Đã đổi người giới thiệu và cập nhật cây") });
                setRefCodeInput("");
                qc.invalidateQueries({ queryKey: ["network-tree"] });
                qc.invalidateQueries({ queryKey: ["network-member", member.id] });
            } else {
                toast({ title: res?.message || t("common.error"), variant: "destructive" });
            }
        },
        onError: (e: unknown) => {
            const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message || t("common.error");
            toast({ title: msg, variant: "destructive" });
        },
    });

    const mutation = useMutation({
        mutationFn: (role: AgentRole) => networkApi.updateMemberRole(member.id, role),
        onSuccess: (res) => {
            if (res?.success) {
                toast({ title: t("network.roleUpdated") });
                qc.invalidateQueries({ queryKey: ["network-tree"] });
                qc.invalidateQueries({ queryKey: ["network-member", member.id] });
            } else {
                toast({ title: res?.message || t("common.error"), variant: "destructive" });
            }
        },
        onError: (e: unknown) => {
            const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message || t("common.error");
            toast({ title: msg, variant: "destructive" });
        },
    });

    return (
        <Card className="p-4 sticky top-4">
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                    <Avatar className="h-11 w-11">
                        <AvatarImage src={member.avatar_url ?? undefined} />
                        <AvatarFallback>{initials(member.full_name)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <div className="font-semibold">{member.full_name}</div>
                        <Badge variant="outline" className={`text-[10px] ${roleBadgeClass[member.agent_role]}`}>
                            {t(`network.role.${member.agent_role}`)}
                        </Badge>
                    </div>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
                    <X className="h-4 w-4" />
                </Button>
            </div>

            {isLoading ? (
                <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}
                </div>
            ) : s ? (
                <div className="mt-4 space-y-4">
                    {member.phone && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Phone className="h-4 w-4" /> {member.phone}
                        </div>
                    )}
                    <div>
                        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                            <TrendingUp className="h-3.5 w-3.5" /> {t("network.sales")}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <Stat label={t("network.today")} value={money(s.personal_sales.today)} />
                            <Stat label={t("network.thisMonth")} value={money(s.personal_sales.this_month)} />
                            <Stat label={t("network.thisYear")} value={money(s.personal_sales.this_year)} />
                            <Stat label={t("network.total")} value={money(s.personal_sales.total)} highlight />
                        </div>
                    </div>
                    <div>
                        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                            <Coins className="h-3.5 w-3.5" /> {t("network.commission")}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <Stat label={t("network.memberEarned")} value={money(s.commission.member_earned_total)} />
                            <Stat label={t("network.iReceived")} value={money(s.commission.i_received_from_member)} />
                        </div>
                    </div>
                    <div className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2 text-sm">
                        <span className="text-muted-foreground">{t("network.f1Count")}</span>
                        <span className="font-semibold">{s.f1_count}</span>
                    </div>
                    {member.referral_code && (
                        <Button variant="outline" className="w-full" onClick={() => setShowQr(true)}>
                            <QrCode className="mr-2 h-4 w-4" />
                            {t("network.createInviteQr", "Tạo QR mời")}
                        </Button>
                    )}
                    {showQr && member.referral_code && (
                        <ReferralQrDialog
                            code={member.referral_code}
                            name={member.full_name}
                            onClose={() => setShowQr(false)}
                        />
                    )}
                    {canAssign && (
                        <div className="border-t pt-3">
                            <div className="mb-1.5 text-xs font-semibold uppercase text-muted-foreground">
                                {t("network.assignRole")}
                            </div>
                            <Select value={member.agent_role} onValueChange={(v) => mutation.mutate(v as AgentRole)} disabled={mutation.isPending}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {assignableRoles.map((r) => (
                                        <SelectItem key={r} value={r}>{t(`network.role.${r}`)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                    {isAdmin && (
                        <div className="border-t pt-3">
                            <div className="mb-1.5 text-xs font-semibold uppercase text-muted-foreground">
                                {t("network.changeReferrer", "Đổi người giới thiệu")}
                            </div>
                            <div className="flex gap-2">
                                <Input
                                    placeholder={t("network.referrerCodePlaceholder", "Mã giới thiệu của người giới thiệu mới")}
                                    value={refCodeInput}
                                    onChange={(e) => setRefCodeInput(e.target.value)}
                                    className="flex-1"
                                />
                                <Button
                                    size="sm"
                                    onClick={() => refCodeInput.trim() && changeReferrerMutation.mutate(refCodeInput.trim())}
                                    disabled={!refCodeInput.trim() || changeReferrerMutation.isPending}
                                >
                                    {changeReferrerMutation.isPending ? "..." : t("common.save", "Lưu")}
                                </Button>
                            </div>
                            <div className="mt-1 text-[11px] text-muted-foreground">
                                {t("network.changeReferrerHint", "Đổi người giới thiệu sẽ cập nhật lại cây hệ thống của thành viên và toàn bộ tuyến dưới.")}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="py-6 text-sm text-muted-foreground">{t("common.error")}</div>
            )}
        </Card>
    );
}

function ReferralQrDialog({ code, name, onClose }: { code: string; name: string; onClose: () => void }) {
    const { t } = useTranslation();
    const webUrl = `${window.location.origin}/register?ref=${encodeURIComponent(code)}`;
    const appUrl = `iwefarm://register?ref=${encodeURIComponent(code)}`;
    const [webQr, setWebQr] = useState("");
    const [appQr, setAppQr] = useState("");
    useEffect(() => {
        QRCode.toDataURL(webUrl, { width: 320, margin: 2, color: { dark: "#10B981", light: "#FFFFFF" } }).then(setWebQr).catch(() => {});
        QRCode.toDataURL(appUrl, { width: 320, margin: 2, color: { dark: "#4D785E", light: "#FFFFFF" } }).then(setAppQr).catch(() => {});
    }, [webUrl, appUrl]);
    const download = (dataUrl: string, suffix: string) => {
        if (!dataUrl) return;
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `qr-moi-${suffix}-${code}.png`;
        a.click();
    };
    return (
        <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t("network.qrTitle", "Mã QR mời")} — {name}</DialogTitle>
                    <DialogDescription>
                        {t("network.qrDesc", "Quét QR để mở màn đăng ký với mã giới thiệu điền sẵn.")} {t("network.qrCode", "Mã")}: <b>{code}</b>
                    </DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col items-center gap-2">
                        <div className="text-sm font-medium">{t("network.qrWeb", "QR Web")}</div>
                        {webQr && <img src={webQr} alt="QR web" className="h-40 w-40 rounded border" />}
                        <Button size="sm" variant="outline" onClick={() => download(webQr, "web")}>{t("common.download", "Tải")}</Button>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                        <div className="text-sm font-medium">{t("network.qrApp", "QR App")}</div>
                        {appQr && <img src={appQr} alt="QR app" className="h-40 w-40 rounded border" />}
                        <Button size="sm" variant="outline" onClick={() => download(appQr, "app")}>{t("common.download", "Tải")}</Button>
                    </div>
                </div>
                <div className="text-[11px] leading-relaxed text-muted-foreground">
                    {t("network.qrHint", "QR Web mở trang đăng ký trên trình duyệt (dùng cho mọi người, kể cả chưa cài app). QR App mở thẳng app đăng ký — chỉ hoạt động khi máy đã cài app iWEFARM.")}
                </div>
            </DialogContent>
        </Dialog>
    );
}

const Stat = ({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) => (
    <div className={`rounded-md border px-3 py-2 ${highlight ? "border-primary/40 bg-primary/5" : ""}`}>
        <div className="text-[10px] uppercase text-muted-foreground">{label}</div>
        <div className={`text-sm font-semibold ${highlight ? "text-primary" : ""}`}>{value}</div>
    </div>
);

const Empty = ({ text }: { text: string }) => (
    <div className="py-16 text-center text-sm text-muted-foreground">{text}</div>
);

function SearchRow({ node, onSelect, selectedId, money }: { node: NetworkNode; onSelect: (n: NetworkNode) => void; selectedId: number | null; money: (v: number) => string }) {
    const { t } = useTranslation();
    return (
        <div
            className={`flex cursor-pointer items-center gap-3 px-2 py-2 hover:bg-muted/60 ${selectedId === node.id ? "bg-primary/10" : ""}`}
            onClick={() => onSelect(node)}
        >
            <Avatar className="h-8 w-8">
                <AvatarImage src={node.avatar_url ?? undefined} />
                <AvatarFallback className="text-[10px]">{initials(node.full_name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{node.full_name}</span>
                    <Badge variant="outline" className={`text-[10px] ${roleBadgeClass[node.agent_role]}`}>
                        {t(`network.role.${node.agent_role}`)}
                    </Badge>
                    {node.level_from_viewer != null && (
                        <span className="text-[10px] text-muted-foreground">{t("network.levelN", { n: node.level_from_viewer })}</span>
                    )}
                </div>
                {node.phone && <div className="text-[11px] text-muted-foreground">{node.phone}</div>}
            </div>
            <div className="text-right text-xs font-medium text-emerald-700">{money(node.personal_sales)}</div>
        </div>
    );
}

export default function TreeView() {
    const { t } = useTranslation();
    const money = useMoney();
    const [rawSearch, setRawSearch] = useState("");
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<AgentRole | "all">("all");
    const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
    const [selected, setSelected] = useState<NetworkNode | null>(null);

    const filters = {
        agent_role: roleFilter === "all" ? undefined : roleFilter,
        is_active: activeFilter === "all" ? undefined : activeFilter === "active",
    };

    const onSearchChange = (v: string) => {
        setRawSearch(v);
        window.clearTimeout((onSearchChange as unknown as { _t?: number })._t);
        (onSearchChange as unknown as { _t?: number })._t = window.setTimeout(() => setSearch(v.trim()), 350);
    };

    const isSearching = search.length > 0;

    const rootQuery = useQuery({
        queryKey: ["network-tree", "root", filters],
        queryFn: () => networkApi.getTree({ ...filters, limit: 100 }),
        enabled: !isSearching,
    });
    const searchQuery = useQuery({
        queryKey: ["network-search", search, filters],
        queryFn: () => networkApi.getTree({ q: search, ...filters, limit: 100 }),
        enabled: isSearching,
    });

    const viewer = rootQuery.data?.data?.viewer;
    const viewerAgentRole: AgentRole | null = viewer?.agent_role ?? null;
    const rootChildren: NetworkNode[] = rootQuery.data?.data?.children ?? [];
    const matches: NetworkNode[] = searchQuery.data?.data?.matches ?? [];
    const loading = isSearching ? searchQuery.isLoading : rootQuery.isLoading;

    return (
        <div>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input className="pl-9" placeholder={t("network.searchPlaceholder")} value={rawSearch} onChange={(e) => onSearchChange(e.target.value)} />
                </div>
                <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as AgentRole | "all")}>
                    <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t("network.allRoles")}</SelectItem>
                        {AGENT_ROLE_ORDER.map((r) => <SelectItem key={r} value={r}>{t(`network.role.${r}`)}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Select value={activeFilter} onValueChange={(v) => setActiveFilter(v as "all" | "active" | "inactive")}>
                    <SelectTrigger className="w-full sm:w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t("network.allStatus")}</SelectItem>
                        <SelectItem value="active">{t("network.active")}</SelectItem>
                        <SelectItem value="inactive">{t("network.inactive")}</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Card className="p-2 lg:col-span-2">
                    {viewer && !isSearching && (
                        <div className="mb-1 flex items-center justify-between border-b px-2 py-2 text-sm">
                            <span className="font-medium">
                                {t("network.myNetwork")} · {t("network.directMembers", { count: viewer.direct_children_count })}
                            </span>
                            <Badge variant="outline" className={`text-[10px] ${roleBadgeClass[viewer.agent_role as AgentRole]}`}>
                                {t(`network.role.${viewer.agent_role}`)}
                            </Badge>
                        </div>
                    )}
                    {loading ? (
                        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}
                        </div>
                    ) : isSearching ? (
                        matches.length === 0 ? <Empty text={t("network.noResults")} /> : (
                            <div className="divide-y">
                                {matches.map((m) => <SearchRow key={m.id} node={m} onSelect={setSelected} selectedId={selected?.id ?? null} money={money} />)}
                            </div>
                        )
                    ) : rootChildren.length === 0 ? (
                        <Empty text={t("network.emptyTree")} />
                    ) : (
                        rootChildren.map((c) => <TreeNode key={c.id} node={c} depth={0} selectedId={selected?.id ?? null} onSelect={setSelected} filters={filters} />)
                    )}
                </Card>
                <div className="lg:col-span-1">
                    {selected ? (
                        <MemberDetail member={selected} viewerAgentRole={viewerAgentRole} onClose={() => setSelected(null)} />
                    ) : (
                        <Card className="flex flex-col items-center justify-center p-8 text-center text-sm text-muted-foreground">
                            <Users className="mb-2 h-8 w-8 opacity-40" />
                            {t("network.selectMember")}
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
