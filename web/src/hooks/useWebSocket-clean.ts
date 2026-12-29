import { useEffect, useRef, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { useToast } from "@/hooks/use-toast";

interface UseWebSocketProps {
    onNewMessage?: (data: any) => void;
    onMessageUpdated?: (data: any) => void;
    onMessageDeleted?: (data: any) => void;
    onUserOnline?: (data: any) => void;
    onUserOffline?: (data: any) => void;
    onUserTyping?: (data: any) => void;
    onMessageRead?: (data: any) => void;
    onConversationList?: (data: any) => void;
    onConversationListUpdate?: (data: any) => void;
    onUserStatusUpdate?: (data: any) => void;
}

export const useWebSocket = ({
    onNewMessage,
    onMessageUpdated,
    onMessageDeleted,
    onUserOnline,
    onUserOffline,
    onUserTyping,
    onMessageRead,
    onConversationList,
    onConversationListUpdate,
    onUserStatusUpdate,
}: UseWebSocketProps = {}) => {
    const { toast } = useToast();
    const [isConnected, setIsConnected] = useState(false);
    const [onlineUsers, setOnlineUsers] = useState<any[]>([]);
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        const token = localStorage.getItem("auth_token");

        if (!token) {
            return;
        }

        if (socketRef.current && socketRef.current.connected) {
            return;
        }

        try {
            const wsUrl = import.meta.env.VITE_WS_URL;

            const socket = io(wsUrl, {
                auth: {
                    token: token,
                },
                transports: ["websocket", "polling"],
                timeout: 20000,
                forceNew: true,
                reconnection: true,
                reconnectionDelay: 2000,
                reconnectionAttempts: 10,
                secure: wsUrl.startsWith("https://"),
                withCredentials: true,
                autoConnect: true,
                upgrade: true,
                rememberUpgrade: false,
            });

            socketRef.current = socket;

            socket.on("connect", () => {
                setIsConnected(true);
            });

            socket.on("disconnect", (reason) => {
                setIsConnected(false);

                if (reason === "io server disconnect") {
                } else if (reason === "io client disconnect") {
                } else if (reason === "ping timeout") {
                } else if (reason === "transport close") {
                } else {
                }
            });

            socket.on("reconnect", (attemptNumber) => {
                setIsConnected(true);
            });

            socket.on("reconnecting", (attemptNumber) => {
                setIsConnected(false);
            });

            socket.on("reconnect_failed", () => {
                console.error("❌ Failed to reconnect after all attempts");
                setIsConnected(false);
            });

            socket.on("connect_error", (error) => {
                console.error("❌ Connection error:", error);
                setIsConnected(false);
            });

            socket.on("newMessage", (data) => {
                if (data?.message && !data.message._processed) {
                    data.message._processed = Date.now();
                    onNewMessage?.(data);
                } else {
                    console.log("⚠️ Skipping duplicate or invalid message:", data);
                }
            });

            socket.on("messageUpdated", (data) => {
                onMessageUpdated?.(data);
            });

            socket.on("messageDeleted", (data) => {
                onMessageDeleted?.(data);
            });

            socket.on("userOnline", (data) => {
                setOnlineUsers((prev) => {
                    if (!prev.some((u) => u.id === data.userId)) {
                        return [...prev, data.user];
                    }
                    return prev;
                });
                onUserOnline?.(data);
            });

            socket.on("userOffline", (data) => {
                setOnlineUsers((prev) => prev.filter((u) => u.id !== data.userId));
                onUserOffline?.(data);
            });

            socket.on("userTyping", (data) => {
                onUserTyping?.(data);
            });

            socket.on("messageRead", (data) => {
                onMessageRead?.(data);
            });

            socket.on("conversationList", (data) => {
                onConversationList?.(data);
            });

            socket.on("conversationListUpdate", (data) => {
                onConversationListUpdate?.(data);
            });

            socket.on("userStatusUpdate", (data) => {
                onUserStatusUpdate?.(data);
            });

            socket.on("error", (error) => {
                console.error("📡 Socket error:", error);
            });

            return () => {
                if (socket) {
                    socket.disconnect();
                }
            };
        } catch (error) {
            console.error("❌ Failed to create WebSocket connection:", error);
            setIsConnected(false);
        }
    }, []);

    useEffect(() => {
        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current = null;
            }
        };
    }, []);

    const joinConversation = useCallback(
        (otherUserId: number) => {
            if (socketRef.current && isConnected) {
                socketRef.current.emit("joinConversation", { otherUserId });
            }
        },
        [isConnected]
    );

    const leaveConversation = useCallback(
        (otherUserId: number) => {
            if (socketRef.current && isConnected) {
                socketRef.current.emit("leaveConversation", { otherUserId });
            }
        },
        [isConnected]
    );

    const getConversationList = useCallback(() => {
        if (socketRef.current && isConnected) {
            socketRef.current.emit("getConversationList");
        }
    }, [isConnected]);

    const getConversationMessages = (otherUserId: number, options?: { page?: number; limit?: number; beforeMessageId?: number }) => {
        if (socketRef.current && isConnected) {
            const { page = 1, limit = 20, beforeMessageId } = options || {};
            const params: any = { otherUserId, page, limit };
            if (beforeMessageId) {
                params.beforeMessageId = beforeMessageId;
            }
            socketRef.current.emit("getConversationMessages", params);
        }
    };

    const sendMessage = useCallback(
        (to_user_id: number, content: string, attachments?: any[]) => {
            if (socketRef.current && isConnected) {
                socketRef.current.emit("sendMessage", { to_user_id, content, attachments });
            }
        },
        [isConnected]
    );

    const updateMessage = (messageId: number, content: string) => {
        if (socketRef.current && isConnected) {
            socketRef.current.emit("updateMessage", { messageId, content });
        }
    };

    const deleteMessage = (messageId: number) => {
        if (socketRef.current && isConnected) {
            socketRef.current.emit("deleteMessage", { messageId });
        }
    };

    const sendTyping = (otherUserId: number, isTyping: boolean) => {
        if (socketRef.current && isConnected) {
            socketRef.current.emit("typing", { otherUserId, isTyping });
        }
    };

    const markAsRead = (messageId: number) => {
        if (socketRef.current && isConnected) {
            socketRef.current.emit("markAsRead", { messageId });
        }
    };

    const markMessagesAsRead = (otherUserId: number, messageIds?: number[]) => {
        if (socketRef.current && isConnected) {
            console.log(`👁️ Marking messages as read for user ${otherUserId}`);
            socketRef.current.emit("markMessagesAsRead", { otherUserId, messageIds });
        }
    };

    return {
        socket: socketRef.current,
        isConnected,
        onlineUsers,
        joinConversation,
        leaveConversation,
        getConversationList,
        getConversationMessages,
        sendMessage,
        updateMessage,
        deleteMessage,
        sendTyping,
        markAsRead,
        markMessagesAsRead,
    };
};
