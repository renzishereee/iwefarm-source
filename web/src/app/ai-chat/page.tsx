import { FormEvent, useEffect, useRef, useState } from "react";
import { Bot, Loader2, MessageCircle, Plus, Send, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { aiChatApi, AIChatMessage } from "@/lib/api";

const SESSION_STORAGE_KEY = "iwefarm_ai_chat_session_id";

const welcomeMessage: AIChatMessage = {
    id: "welcome",
    role: "assistant",
    content: "Xin chào, tôi có thể hỗ trợ thông tin sản phẩm, cây của bạn, đơn hàng và thanh toán trên iWE FARM.",
};

const cleanError = (error: unknown) => {
    if (typeof error === "object" && error && "response" in error) {
        const response = (error as { response?: { data?: { message?: string } } }).response;
        if (response?.data?.message) return response.data.message;
    }

    if (error instanceof Error) return error.message;
    return "Không thể xử lý chatbot. Vui lòng thử lại sau.";
};

const normalizeMessages = (rawMessages: unknown): AIChatMessage[] => {
    if (!Array.isArray(rawMessages)) return [];

    return rawMessages
        .filter((message): message is Record<string, unknown> => Boolean(message && typeof message === "object"))
        .map((message) => ({
            id: String(message.id || `${message.role || "message"}-${Math.random()}`),
            role: message.role === "assistant" ? "assistant" : "user",
            content: String(message.content || "").trim(),
            created_at: typeof message.created_at === "string" ? message.created_at : undefined,
        }))
        .filter((message) => message.content);
};

const formatAssistantMessage = (content: string) => {
    return content
        .replace(/\*\*/g, "")
        .replace(/\s+(?=\d+\.\s)/g, "\n")
        .replace(/\s+(?=(?:Tất cả|Các sản phẩm|Còn)\b)/g, "\n")
        .trim();
};

export default function AIChatPage() {
    const [messages, setMessages] = useState<AIChatMessage[]>([welcomeMessage]);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const endRef = useRef<HTMLDivElement | null>(null);

    const scrollToBottom = () => {
        window.requestAnimationFrame(() => {
            endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
        });
    };

    useEffect(() => {
        const storedSessionId = window.localStorage.getItem(SESSION_STORAGE_KEY);
        if (!storedSessionId) {
            setIsLoading(false);
            return;
        }

        let cancelled = false;
        aiChatApi
            .getSessionMessages(storedSessionId)
            .then((response) => {
                if (cancelled) return;
                const loadedMessages = normalizeMessages(response?.data?.messages);
                setSessionId(storedSessionId);
                setMessages(loadedMessages.length ? loadedMessages : [welcomeMessage]);
                setError(null);
                scrollToBottom();
            })
            .catch((err) => {
                if (!cancelled) setError(cleanError(err));
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(scrollToBottom, [messages, isSending]);

    const handleNewChat = () => {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        setSessionId(null);
        setMessages([welcomeMessage]);
        setError(null);
    };

    const handleSubmit = async (event?: FormEvent) => {
        event?.preventDefault();
        const text = input.trim();
        if (!text || isSending) return;

        const localMessage: AIChatMessage = {
            id: `local-${Date.now()}`,
            role: "user",
            content: text,
        };

        setInput("");
        setMessages((current) => [...current, localMessage]);
        setIsSending(true);
        setError(null);

        try {
            const response = await aiChatApi.sendMessage({ message: text, session_id: sessionId, source: "web" });
            const nextSessionId = String(response?.data?.session_id || "");
            const assistant = response?.data?.message;

            if (!nextSessionId || !assistant?.content) {
                throw new Error("Phản hồi chatbot không hợp lệ.");
            }

            window.localStorage.setItem(SESSION_STORAGE_KEY, nextSessionId);
            setSessionId(nextSessionId);
            setMessages((current) => [
                ...current,
                {
                    id: assistant.id || `assistant-${Date.now()}`,
                    role: "assistant",
                    content: String(assistant.content),
                    created_at: assistant.created_at,
                },
            ]);
        } catch (err) {
            setError(cleanError(err));
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="min-h-[calc(100vh-160px)] bg-slate-50">
            <div className="mx-auto flex min-h-[calc(100vh-160px)] max-w-5xl flex-col px-4 py-6 sm:px-6 lg:px-8">
                <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white">
                            <Bot className="h-6 w-6" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-xl font-semibold text-slate-950">Trợ lý iWE FARM</h1>
                            <p className="text-sm text-slate-600">Hỗ trợ thông tin sản phẩm, đơn hàng, cây trồng và thanh toán.</p>
                        </div>
                    </div>
                    <Button variant="outline" onClick={handleNewChat} disabled={isSending}>
                        <Plus className="mr-2 h-4 w-4" />
                        Chat mới
                    </Button>
                </div>

                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border bg-white shadow-sm">
                    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
                        {isLoading ? (
                            <div className="flex h-full min-h-72 items-center justify-center text-slate-500">
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Đang tải lịch sử chat...
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {messages.map((message) => {
                                    const isUser = message.role === "user";
                                    return (
                                        <div key={message.id} className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
                                            {!isUser && (
                                                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white">
                                                    <Bot className="h-4 w-4" />
                                                </div>
                                            )}
                                            <div
                                                className={`max-w-[82%] rounded-lg px-4 py-3 text-sm leading-6 ${
                                                    isUser
                                                        ? "bg-emerald-700 text-white"
                                                        : "border bg-slate-50 text-slate-900"
                                                }`}
                                            >
                                                <p className="whitespace-pre-wrap break-words">
                                                    {isUser ? message.content : formatAssistantMessage(message.content)}
                                                </p>
                                            </div>
                                            {isUser && (
                                                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700">
                                                    <User className="h-4 w-4" />
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                                {isSending && (
                                    <div className="flex items-center gap-3 text-sm text-slate-500">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white">
                                            <Bot className="h-4 w-4" />
                                        </div>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Đang trả lời...
                                    </div>
                                )}
                                <div ref={endRef} />
                            </div>
                        )}
                    </div>

                    {error && (
                        <div className="border-t bg-red-50 px-4 py-3 text-sm text-red-700 sm:px-6">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="border-t bg-white p-3 sm:p-4">
                        <div className="flex items-end gap-2">
                            <Textarea
                                value={input}
                                onChange={(event) => setInput(event.target.value)}
                                placeholder="Nhập câu hỏi cho trợ lý iWE FARM..."
                                className="min-h-11 flex-1 resize-none"
                                disabled={isSending || isLoading}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" && !event.shiftKey) {
                                        event.preventDefault();
                                        handleSubmit();
                                    }
                                }}
                            />
                            <Button type="submit" size="icon" className="h-11 w-11" disabled={!input.trim() || isSending || isLoading}>
                                {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
