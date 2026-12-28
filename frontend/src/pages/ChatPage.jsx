
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
    MessageCircle,
    Send,
    UserRound,
    Loader2,
    Wifi,
    WifiOff,
    ArrowLeft,
} from "lucide-react";

import api from "../api/axios";

function ChatPage() {
    const { userId } = useParams();

    const [conversations, setConversations] = useState([]);
    const [activeConversation, setActiveConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [messageText, setMessageText] = useState("");

    const [loading, setLoading] = useState(true);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [connected, setConnected] = useState(false);
    const [error, setError] = useState("");

    const socketRef = useRef(null);
    const messagesEndRef = useRef(null);

    const currentUsername = localStorage.getItem("username");

    //  all conversations
    const fetchConversations = async () => {
        try {
            const response = await api.get("/api/chat/conversations/");
            setConversations(response.data);
        } catch (error) {
            console.error("Conversation error:", error);
            setError(
                error.response?.data?.error ||
                "Unable to load conversations."
            );
        }
    };

    // Create or open a conversation with a selected user
    useEffect(() => {
        let cancelled = false;

        const initializeChat = async () => {
            setLoading(true);
            setError("");

            try {
                if (userId) {
                    console.log("User ID being sent:", userId);

                    const response = await api.post(
                        "/api/chat/conversations/",
                        {
                            user_id: userId,
                        }
                    );

                    console.log("Conversation response:", response.data);

                    if (!cancelled) {
                        setActiveConversation(response.data);
                        await fetchConversations();
                    }
                }

            } catch (error) {
                if (!cancelled) {
                    setError(
                        error.response?.data?.error ||
                        "Unable to open conversation."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        initializeChat();

        return () => {
            cancelled = true;
        };
    }, [userId]);

    // Open WebSocket and load message history
    useEffect(() => {
        if (!activeConversation) return;

        let cancelled = false;
        let socket = null;

        const openConversation = async () => {
            setMessages([]);
            setMessagesLoading(true);
            setConnected(false);

            try {
                const response = await api.get(
                    `/api/chat/conversations/${activeConversation.id}/messages/`
                );

                if (cancelled) return;

                setMessages(response.data);

                const token = localStorage.getItem("access");

                if (!token) {
                    setError("Please log in again.");
                    return;
                }

                const backendUrl = new URL(api.defaults.baseURL);
                const protocol =
                    backendUrl.protocol === "https:" ? "wss:" : "ws:";

                const socketUrl =
                    `${protocol}//${backendUrl.host}` +
                    `/ws/chat/${activeConversation.id}/` +
                    `?token=${encodeURIComponent(token)}`;

                socket = new WebSocket(socketUrl);
                socketRef.current = socket;

                socket.onopen = () => {
                    if (!cancelled) {
                        setConnected(true);
                        setError("");
                    }
                };

                socket.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);

                        if (data.type === "chat_message") {
                            setMessages((previousMessages) => {
                                const exists = previousMessages.some(
                                    (message) =>
                                        message.id === data.message.id
                                );

                                if (exists) return previousMessages;

                                return [
                                    ...previousMessages,
                                    data.message,
                                ];
                            });
                        }
                    } catch (error) {
                        console.error("Invalid WebSocket message:", error);
                    }
                };

                socket.onerror = () => {
                    if (!cancelled) {
                        setError("Chat connection failed.");
                    }
                };

                socket.onclose = (event) => {
                    if (!cancelled) {
                        setConnected(false);

                        if (event.code === 4401) {
                            setError("Session expired. Please log in again.");
                        } else if (event.code === 4403) {
                            setError("You cannot access this conversation.");
                        } else {
                            setError("Chat connection closed.");
                        }
                    }
                };

            } catch (error) {
                if (!cancelled) {
                    setError(
                        error.response?.data?.error ||
                        "Unable to load messages."
                    );
                }
            } finally {
                if (!cancelled) {
                    setMessagesLoading(false);
                }
            }
        };

        openConversation();

        return () => {
            cancelled = true;

            if (socket) {
                socket.close();
            }

            if (socketRef.current === socket) {
                socketRef.current = null;
            }

            setConnected(false);
        };
    }, [activeConversation?.id]);

    // Scroll to latest message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages]);

    // Send a message
    const handleSendMessage = (e) => {
        e.preventDefault();

        const content = messageText.trim();

        if (!content) return;

        if (content.length > 5000) {
            setError("Messages cannot exceed 5000 characters.");
            return;
        }

        const socket = socketRef.current;

        if (!socket || socket.readyState !== WebSocket.OPEN) {
            setError("Chat is not connected. Please try again.");
            return;
        }

        socket.send(
            JSON.stringify({
                message: content,
            })
        );

        setMessageText("");
        setError("");
    };

    // Select an existing conversation
    const handleSelectConversation = (conversation) => {
        setActiveConversation(conversation);
    };

    const formatTime = (timestamp) => {
        if (!timestamp) return "";

        return new Date(timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const activeOtherUser = activeConversation?.other_user;

    return (
        <div className="flex h-[calc(100vh-80px)] min-h-[500px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            {/* Conversation sidebar */}
            <aside
                className={`w-full flex-col border-r border-slate-200 md:flex md:w-80 ${
                    activeConversation ? "hidden" : "flex"
                }`}
            >
                <div className="border-b border-slate-200 p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#344E41] p-3 text-white">
                            <MessageCircle size={22} />
                        </div>

                        <div>
                            <h2 className="text-lg font-bold text-slate-800">
                                Messages
                            </h2>
                            <p className="text-xs text-slate-500">
                                Your conversations
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {loading && (
                        <div className="flex justify-center p-8">
                            <Loader2 className="animate-spin text-[#344E41]" />
                        </div>
                    )}

                    {!loading && conversations.length === 0 && (
                        <div className="p-6 text-center">
                            <MessageCircle
                                size={35}
                                className="mx-auto mb-3 text-slate-300"
                            />
                            <p className="font-medium text-slate-600">
                                No conversations yet
                            </p>
                            <p className="mt-1 text-sm text-slate-400">
                                Select a team member to start chatting.
                            </p>
                        </div>
                    )}

                    {conversations.map((conversation) => (
                        <button
                            key={conversation.id}
                            onClick={() =>
                                handleSelectConversation(conversation)
                            }
                            className={`flex w-full items-center gap-3 border-b border-slate-100 p-4 text-left transition hover:bg-slate-50 ${
                                activeConversation?.id === conversation.id
                                    ? "bg-[#EAF0EB]"
                                    : ""
                            }`}
                        >
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#344E41] text-white">
                                <UserRound size={21} />
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-slate-800">
                                    {conversation.other_user.username}
                                </p>

                                <p className="truncate text-sm text-slate-500">
                                    {conversation.last_message?.content ||
                                        "Start a conversation"}
                                </p>
                            </div>
                        </button>
                    ))}
                </div>
            </aside>


            <main
                className={`flex min-w-0 flex-1 flex-col ${
                    activeConversation ? "flex" : "hidden md:flex"
                }`}
            >
                {!activeConversation ? (
                    <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                        <div className="mb-4 rounded-full bg-[#EAF0EB] p-6 text-[#344E41]">
                            <MessageCircle size={45} />
                        </div>

                        <h2 className="text-xl font-bold text-slate-700">
                            Welcome to Chat
                        </h2>

                        <p className="mt-2 text-sm text-slate-500">
                            Select a conversation to start messaging.
                        </p>
                    </div>
                ) : (
                    <>
                 

                        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-4 md:px-6">
                            <div className="flex min-w-0 items-center gap-3">
                                <button
                                    onClick={() => setActiveConversation(null)}
                                    className="text-slate-500 md:hidden"
                                >
                                    <ArrowLeft size={22} />
                                </button>

                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#344E41] text-white">
                                    <UserRound size={20} />
                                </div>

                                <div className="min-w-0">
                                    <h3 className="truncate font-bold text-slate-800">
                                        {activeOtherUser?.first_name ||
                                            activeOtherUser?.username}
                                    </h3>

                                    <p className="text-xs text-slate-500">
                                        {activeOtherUser?.username}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 text-xs">
                                {connected ? (
                                    <>
                                        <Wifi
                                            size={16}
                                            className="text-green-600"
                                        />
                                        <span className="text-green-600">
                                            Connected
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <WifiOff
                                            size={16}
                                            className="text-red-500"
                                        />
                                        <span className="text-red-500">
                                            Disconnected
                                        </span>
                                    </>
                                )}
                            </div>
                        </header>

                        
                        <div className="flex-1 space-y-4 overflow-y-auto bg-[#F7F9F7] p-4 md:p-6">
                            {messagesLoading && (
                                <div className="flex justify-center p-6">
                                    <Loader2 className="animate-spin text-[#344E41]" />
                                </div>
                            )}

                            {!messagesLoading && messages.length === 0 && (
                                <div className="py-10 text-center text-sm text-slate-400">
                                    No messages yet. Say hello!
                                </div>
                            )}

                            {messages.map((message) => {
                                const isMine =
                                    message.sender_username === currentUsername;

                                return (
                                    <div
                                        key={message.id}
                                        className={`flex ${
                                            isMine
                                                ? "justify-end"
                                                : "justify-start"
                                        }`}
                                    >
                                        <div
                                            className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm md:max-w-[70%] ${
                                                isMine
                                                    ? "rounded-br-sm bg-[#344E41] text-white"
                                                    : "rounded-bl-sm border border-slate-200 bg-white text-slate-800"
                                            }`}
                                        >
                                            <p className="whitespace-pre-wrap break-words text-sm">
                                                {message.content}
                                            </p>

                                            <p
                                                className={`mt-1 text-right text-[10px] ${
                                                    isMine
                                                        ? "text-green-100"
                                                        : "text-slate-400"
                                                }`}
                                            >
                                                {formatTime(message.timestamp)}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}

                            <div ref={messagesEndRef} />
                        </div>

                        {/* Message input */}
                        <form
                            onSubmit={handleSendMessage}
                            className="flex items-center gap-3 border-t border-slate-200 bg-white p-4"
                        >
                            <input
                                type="text"
                                value={messageText}
                                onChange={(e) =>
                                    setMessageText(e.target.value)
                                }
                                placeholder="Type your message..."
                                maxLength={5000}
                                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#344E41] focus:ring-2 focus:ring-[#344E41]/10"
                            />

                            <button
                                type="submit"
                                disabled={!connected || !messageText.trim()}
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#344E41] text-white transition hover:bg-[#263B35] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <Send size={19} />
                            </button>
                        </form>
                    </>
                )}
            </main>

            {error && (
                <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 shadow-lg">
                    {error}
                </div>
            )}
        </div>
    );
}

export default ChatPage;