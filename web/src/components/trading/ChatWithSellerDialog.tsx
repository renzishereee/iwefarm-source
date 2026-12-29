import { useEffect, useRef, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, Send } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { messageApi } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

interface Props {
  sellerId: number | null;
  sellerName?: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export default function ChatWithSellerDialog({ sellerId, sellerName, open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const meId = Number(user?.id);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (markRead = false) => {
    if (!sellerId) return;
    try {
      const res = await messageApi.getConversation(sellerId, { page: 1, limit: 100 });
      const list = res?.data?.messages || res?.data || [];
      setMessages(Array.isArray(list) ? list : []);
      if (markRead) { try { await messageApi.markAsRead(sellerId); } catch {  } }
    } catch {  }
  }, [sellerId]);

  useEffect(() => {
    if (!open || !sellerId) return;
    let alive = true;
    setLoading(true);
    load(true).finally(() => { if (alive) setLoading(false); });
    const iv = setInterval(() => load(false), 4000);
    return () => { alive = false; clearInterval(iv); };
  }, [open, sellerId, load]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async () => {
    const content = text.trim();
    if (!content || !sellerId) return;
    setSending(true);
    try {
      await messageApi.createMessage({ to_user_id: sellerId, content });
      setText("");
      await load(false);
    } catch {  } finally { setSending(false); }
  };

  const myLastId = [...messages].reverse().find((m) => Number(m.from_user_id) === meId)?.id;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 gap-0">
        <DialogHeader className="px-4 py-3 border-b">
          <DialogTitle className="text-base">{t("wallet.trading.chat.title", { name: sellerName || "" })}</DialogTitle>
        </DialogHeader>

        <div className="h-[360px] overflow-y-auto px-3 py-3 space-y-2 bg-muted/20">
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : messages.length === 0 ? (
            <div className="text-center text-xs text-muted-foreground py-8">{t("wallet.trading.chat.empty")}</div>
          ) : (
            messages.map((m) => {
              const mine = Number(m.from_user_id) === meId;
              return (
                <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${mine ? "bg-emerald-600 text-white" : "bg-white border"}`}>
                    {m.content && <div className="whitespace-pre-wrap break-words">{m.content}</div>}
                    {Array.isArray(m.attachments) && m.attachments.map((a: string, i: number) => (
                      <img key={i} src={a} alt="" className="mt-1 max-h-40 rounded-lg" />
                    ))}
                    <div className={`mt-0.5 text-[10px] ${mine ? "text-emerald-100" : "text-muted-foreground"}`}>
                      {m.created_at ? new Date(m.created_at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : ""}
                      {mine && m.id === myLastId && (
                        <span className="ml-1">· {m.is_read ? t("wallet.trading.chat.seen") : t("wallet.trading.chat.sent")}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <div className="flex items-center gap-2 border-t p-3">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={t("wallet.trading.chat.placeholder")}
            disabled={sending}
          />
          <Button size="icon" className="bg-emerald-600 hover:bg-emerald-700 shrink-0" onClick={send} disabled={sending || !text.trim()}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
