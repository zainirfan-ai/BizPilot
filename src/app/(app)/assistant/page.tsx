"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Bot,
  Check,
  Copy,
  History,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ApiResponse, ChatConversation, ChatMessage } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

const SUGGESTED_QUESTIONS = [
  "What sold best this month?",
  "Which products are low on stock?",
  "Who are my top 5 customers?",
  "How is my revenue compared to last month?",
  "Write a WhatsApp message for a delayed order",
  "Give me 3 ideas to increase sales this week",
];

interface ConversationDetailResponse {
  conversation: ChatConversation;
  messages: Pick<ChatMessage, "id" | "role" | "content" | "created_at">[];
}

interface StreamResult {
  conversation: ChatConversation;
  userMessage: Pick<ChatMessage, "id" | "role" | "content" | "created_at">;
  assistantMessage: Pick<ChatMessage, "id" | "role" | "content" | "created_at">;
}

function AssistantWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const activeConvId = searchParams.get("c");
  const urlPrefill = searchParams.get("q");

  const [input, setInput] = useState(urlPrefill ?? "");
  const [optimisticMessages, setOptimisticMessages] = useState<
    Pick<ChatMessage, "id" | "role" | "content" | "created_at">[]
  >([]);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [streamStopped, setStreamStopped] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChatConversation | null>(null);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const activeRequestRef = useRef<AbortController | null>(null);

  const {
    data: conversations = [],
    isLoading: loadingConvs,
    isError: conversationsError,
    error: conversationsErrorDetails,
    refetch: refetchConversations,
  } = useQuery<ChatConversation[]>({
    queryKey: ["chat-conversations"],
    queryFn: async () => {
      const res = await fetch("/api/chat/conversations");
      const json = (await res.json()) as ApiResponse<ChatConversation[]>;
      if (!res.ok || !json.data) throw new Error(json.error?.message || "Failed to load chats");
      return json.data;
    },
  });

  const {
    data: activeDetail,
    isLoading: loadingMessages,
    isError: messagesError,
    error: messagesErrorDetails,
    refetch: refetchMessages,
  } = useQuery<ConversationDetailResponse>({
    queryKey: ["chat-conversation", activeConvId],
    enabled: Boolean(activeConvId),
    queryFn: async () => {
      const res = await fetch(`/api/chat/conversations/${activeConvId}`);
      const json = (await res.json()) as ApiResponse<ConversationDetailResponse>;
      if (!res.ok || !json.data) throw new Error(json.error?.message || "Failed to load messages");
      return json.data;
    },
  });

  const localMessages = [
    ...(activeConvId ? activeDetail?.messages ?? [] : []),
    ...optimisticMessages,
  ];
  const lastMessageContent = localMessages[localMessages.length - 1]?.content;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages.length, lastMessageContent]);

  const sendMutation = useMutation({
    mutationFn: async ({
      messageText,
      signal,
    }: {
      messageText: string;
      signal: AbortSignal;
    }): Promise<StreamResult> => {
      const res = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConvId ?? undefined,
          message: messageText,
        }),
        signal,
      });
      if (!res.ok) {
        const json = (await res.json()) as ApiResponse<null>;
        throw new Error(json.error?.message || "Failed to get an AI response.");
      }
      if (!res.body) throw new Error("The assistant did not return a response stream.");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let result: StreamResult | null = null;
      const processFrame = (frame: string) => {
        const lines = frame.split(/\r?\n/);
        const event = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
        const data = lines
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .join("\n");
        if (!event || !data) return;

        let payload: {
          content?: unknown;
          message?: unknown;
        } & Partial<StreamResult>;
        try {
          payload = JSON.parse(data) as typeof payload;
        } catch {
          throw new Error("The assistant returned an invalid response.");
        }

        if (event === "delta" && typeof payload.content === "string") {
          setOptimisticMessages((current) =>
            current.map((message) =>
              message.id === "temp-assistant"
                ? { ...message, content: message.content + payload.content }
                : message
            )
          );
        } else if (event === "done") {
          result = payload as StreamResult;
        } else if (event === "error") {
          throw new Error(
            typeof payload.message === "string"
              ? payload.message
              : "The assistant could not complete the response."
          );
        }
      };

      try {
        while (true) {
          const { value, done } = await reader.read();
          buffer += decoder.decode(value, { stream: !done });
          let boundary = /\r?\n\r?\n/.exec(buffer);
          while (boundary) {
            processFrame(buffer.slice(0, boundary.index));
            buffer = buffer.slice(boundary.index + boundary[0].length);
            boundary = /\r?\n\r?\n/.exec(buffer);
          }
          if (done) {
            if (buffer.trim()) processFrame(buffer);
            break;
          }
        }
      } finally {
        reader.releaseLock();
      }

      if (!result) throw new Error("The assistant ended the response unexpectedly. Please retry.");
      return result;
    },
    onMutate: ({ messageText }) => {
      setLastFailedPrompt(null);
      setSendError(null);
      setStreamStopped(false);
      const optimisticUser = {
        id: `temp-${Date.now()}`,
        role: "user" as const,
        content: messageText,
        created_at: new Date().toISOString(),
      };
      setOptimisticMessages((prev) => [
        ...prev.filter((message) => message.id !== "temp-assistant"),
        optimisticUser,
        {
          id: "temp-assistant",
          role: "assistant" as const,
          content: "",
          created_at: new Date().toISOString(),
        },
      ]);
    },
    onSuccess: (result) => {
      const previous = queryClient.getQueryData<ConversationDetailResponse>([
        "chat-conversation",
        result.conversation.id,
      ]);
      queryClient.setQueryData<ConversationDetailResponse>(
        ["chat-conversation", result.conversation.id],
        {
          conversation: result.conversation,
          messages: [
            ...(previous?.messages ?? []),
            result.userMessage,
            result.assistantMessage,
          ],
        }
      );
      if (!activeConvId) {
        router.replace(`/assistant?c=${result.conversation.id}`);
      }
      setOptimisticMessages([]);
      setStreamStopped(false);
      void queryClient.invalidateQueries({ queryKey: ["chat-conversations"] });
    },
    onError: (err: Error, { messageText }) => {
      if (err.name === "AbortError") {
        setStreamStopped(true);
        return;
      }
      setLastFailedPrompt(messageText);
      setSendError(err.message);
      toast.error(err.message);
    },
    onSettled: (_result, _error, variables) => {
      if (activeRequestRef.current?.signal === variables.signal) {
        activeRequestRef.current = null;
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/chat/conversations/${id}`, { method: "DELETE" });
      const json = (await res.json()) as ApiResponse<{ deleted: boolean }>;
      if (!res.ok) throw new Error(json.error?.message || "Failed to delete conversation");
      return json.data;
    },
    onSuccess: (_data, deletedId) => {
      toast.success("Conversation deleted");
      if (activeConvId === deletedId) {
        setOptimisticMessages([]);
        router.replace("/assistant");
      }
      void queryClient.invalidateQueries({ queryKey: ["chat-conversations"] });
      setDeleteTarget(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSend = (text?: string) => {
    const messageText = (text ?? input).trim();
    if (!messageText || sendMutation.isPending) return;
    setInput("");
    const controller = new AbortController();
    activeRequestRef.current = controller;
    sendMutation.mutate({ messageText, signal: controller.signal });
  };

  const handleNewChat = () => {
    activeRequestRef.current?.abort();
    setOptimisticMessages([]);
    setLastFailedPrompt(null);
    setSendError(null);
    setStreamStopped(false);
    setMobileHistoryOpen(false);
    router.replace("/assistant");
  };

  const handleSelectConv = (id: string) => {
    activeRequestRef.current?.abort();
    setOptimisticMessages([]);
    setLastFailedPrompt(null);
    setSendError(null);
    setStreamStopped(false);
    setMobileHistoryOpen(false);
    router.replace(`/assistant?c=${id}`);
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      toast.error("Could not copy text");
    }
  };

  const renderConversationList = () => (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <Button onClick={handleNewChat} className="h-10 w-full justify-start">
          <MessageSquarePlus className="mr-2 h-4 w-4" />
          New chat
        </Button>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {loadingConvs ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !conversations.length ? (
          conversationsError ? (
            <div className="space-y-2 px-2 py-6 text-center text-xs text-destructive">
              <p>
                {conversationsErrorDetails instanceof Error
                  ? conversationsErrorDetails.message
                  : "Could not load chat history."}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refetchConversations()}
              >
                Retry
              </Button>
            </div>
          ) : (
            <p className="px-2 py-6 text-center text-xs text-muted-foreground">
              No previous conversations yet.
            </p>
          )
        ) : (
          conversations.map((conv) => {
            const active = conv.id === activeConvId;
            return (
              <div
                key={conv.id}
                className={cn(
                  "group flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                  active ? "bg-muted font-medium text-foreground" : "hover:bg-muted/60"
                )}
              >
                <button
                  type="button"
                  onClick={() => handleSelectConv(conv.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate">{conv.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDate(conv.created_at)}
                  </p>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete conversation ${conv.title}`}
                  className="h-7 w-7 shrink-0 text-muted-foreground opacity-70 hover:text-destructive group-hover:opacity-100"
                  onClick={() => setDeleteTarget(conv)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-[calc(100dvh-8rem)] min-h-[360px] gap-4 sm:min-h-[480px]">
      {/* Desktop Conversation Sidebar */}
      <Card className="hidden w-72 shrink-0 overflow-hidden lg:flex lg:flex-col">
        {renderConversationList()}
      </Card>

      {/* Main Chat Panel */}
      <Card className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Chat Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Sheet open={mobileHistoryOpen} onOpenChange={setMobileHistoryOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 lg:hidden"
                    aria-label="Conversation history"
                  />
                }
              >
                <History className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SheetHeader className="border-b border-border px-4 py-3 text-left">
                  <SheetTitle className="font-display">Conversations</SheetTitle>
                </SheetHeader>
                {renderConversationList()}
              </SheetContent>
            </Sheet>

            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none">BizPilot AI Advisor</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Answers using your live shop data
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleNewChat}
            className="lg:hidden"
          >
            <MessageSquarePlus className="mr-1.5 h-3.5 w-3.5" />
            New
          </Button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loadingMessages && activeConvId ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-3/4" />
              <Skeleton className="ml-auto h-12 w-1/2" />
              <Skeleton className="h-24 w-3/4" />
            </div>
          ) : messagesError ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-destructive">
                {messagesErrorDetails instanceof Error
                  ? messagesErrorDetails.message
                  : "Could not load this conversation."}
              </p>
              <Button variant="outline" size="sm" onClick={() => void refetchMessages()}>
                Retry
              </Button>
            </div>
          ) : localMessages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="font-display mt-4 text-lg font-semibold">
                Ask anything about your shop
              </h3>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                I have access to your real products, stock levels, orders, and top customers. Try one
                of these questions:
              </p>
              <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="rounded-full border border-border bg-muted/60 px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-muted"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {localMessages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={cn("flex w-full", isUser ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "group relative max-w-[88%] rounded-2xl px-4 py-3 text-sm sm:max-w-[78%]",
                        isUser
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-muted/50 text-foreground"
                      )}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <div className="space-y-2 leading-relaxed [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-background/70 [&_code]:px-1 [&_h1]:mb-2 [&_h1]:font-semibold [&_h2]:mb-2 [&_h2]:font-semibold [&_h3]:mb-1 [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-background [&_pre]:p-3 [&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-border [&_th]:bg-muted [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_td]:border [&_td]:border-border [&_td]:px-2.5 [&_td]:py-1.5 [&_ul]:list-disc [&_ul]:pl-5">
                          {msg.content ? (
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                          ) : (
                            <span className="sr-only">BizPilot AI is typing</span>
                          )}
                          {msg.id === "temp-assistant" && sendMutation.isPending && (
                            <span
                              className="inline-flex items-center gap-1.5 pt-1 text-xs text-muted-foreground"
                              aria-label="BizPilot AI is typing"
                            >
                              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
                              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
                              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" />
                            </span>
                          )}
                          {msg.id === "temp-assistant" && streamStopped && (
                            <p className="pt-2 text-xs text-muted-foreground">Response stopped.</p>
                          )}
                        </div>
                      )}

                      {!isUser && msg.id !== "temp-assistant" && (
                        <div className="mt-2 flex justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                            onClick={() => void handleCopy(msg.id, msg.content)}
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="mr-1 h-3 w-3 text-success" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="mr-1 h-3 w-3" />
                                Copy
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {lastFailedPrompt && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  <span>{sendError || "Could not reach the AI assistant. Please try again."}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSend(lastFailedPrompt)}
                  >
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    Try again
                  </Button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Box */}
        <div className="border-t border-border bg-card p-3">
          <div className="flex items-end gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                    if (e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask about sales, low stock, top customers, or draft a WhatsApp message..."
              rows={2}
              maxLength={2000}
              className="min-h-[44px] resize-none"
            />
            <Button
              type="button"
              size="icon"
              className="h-11 w-11 shrink-0"
              disabled={!input.trim() && !sendMutation.isPending}
              onClick={() =>
                sendMutation.isPending ? activeRequestRef.current?.abort() : handleSend()
              }
              aria-label={sendMutation.isPending ? "Stop generating" : "Send message"}
            >
              {sendMutation.isPending ? (
                <Square className="h-4 w-4 fill-current" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Press Enter to send, Shift+Enter for a new line.
          </p>
        </div>
      </Card>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete conversation?</DialogTitle>
            <DialogDescription>
              This will permanently remove &ldquo;{deleteTarget?.title}&rdquo; and all its messages.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AssistantPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <AssistantWorkspace />
    </Suspense>
  );
}
