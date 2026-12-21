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
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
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

function AssistantWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const urlConvId = searchParams.get("c");
  const urlPrefill = searchParams.get("q");

  const [activeConvId, setActiveConvId] = useState<string | null>(urlConvId);
  const [input, setInput] = useState(urlPrefill ?? "");
  const [localMessages, setLocalMessages] = useState<
    Pick<ChatMessage, "id" | "role" | "content" | "created_at">[]
  >([]);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChatConversation | null>(null);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (urlPrefill) {
      setInput(urlPrefill);
    }
  }, [urlPrefill]);

  useEffect(() => {
    setActiveConvId(urlConvId);
  }, [urlConvId]);

  const { data: conversations = [], isLoading: loadingConvs } = useQuery<ChatConversation[]>({
    queryKey: ["chat-conversations"],
    queryFn: async () => {
      const res = await fetch("/api/chat/conversations");
      const json = (await res.json()) as ApiResponse<ChatConversation[]>;
      if (!res.ok || !json.data) throw new Error(json.error?.message || "Failed to load chats");
      return json.data;
    },
  });

  const { data: activeDetail, isLoading: loadingMessages } = useQuery<ConversationDetailResponse>({
    queryKey: ["chat-conversation", activeConvId],
    enabled: Boolean(activeConvId),
    queryFn: async () => {
      const res = await fetch(`/api/chat/conversations/${activeConvId}`);
      const json = (await res.json()) as ApiResponse<ConversationDetailResponse>;
      if (!res.ok || !json.data) throw new Error(json.error?.message || "Failed to load messages");
      return json.data;
    },
  });

  useEffect(() => {
    if (!activeConvId) {
      setLocalMessages([]);
      return;
    }
    if (activeDetail?.messages) {
      setLocalMessages(activeDetail.messages);
    }
  }, [activeConvId, activeDetail]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages.length]);

  const sendMutation = useMutation({
    mutationFn: async (messageText: string) => {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConvId ?? undefined,
          message: messageText,
        }),
      });
      const json = (await res.json()) as ApiResponse<{
        conversationId: string;
        message: Pick<ChatMessage, "id" | "role" | "content" | "created_at">;
      }>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to get AI response");
      }
      return json.data;
    },
    onMutate: (messageText) => {
      setLastFailedPrompt(null);
      const optimisticUser = {
        id: `temp-${Date.now()}`,
        role: "user" as const,
        content: messageText,
        created_at: new Date().toISOString(),
      };
      setLocalMessages((prev) => [...prev, optimisticUser]);
    },
    onSuccess: (result) => {
      setLocalMessages((prev) => [...prev, result.message]);
      if (!activeConvId) {
        setActiveConvId(result.conversationId);
        router.replace(`/assistant?c=${result.conversationId}`);
      }
      void queryClient.invalidateQueries({ queryKey: ["chat-conversations"] });
      void queryClient.invalidateQueries({ queryKey: ["chat-conversation", result.conversationId] });
    },
    onError: (err: Error, messageText) => {
      setLastFailedPrompt(messageText);
      toast.error(err.message);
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
        setActiveConvId(null);
        setLocalMessages([]);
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
    if (!text) setInput("");
    sendMutation.mutate(messageText);
  };

  const handleNewChat = () => {
    setActiveConvId(null);
    setLocalMessages([]);
    setLastFailedPrompt(null);
    setMobileHistoryOpen(false);
    router.replace("/assistant");
  };

  const handleSelectConv = (id: string) => {
    setActiveConvId(id);
    setLastFailedPrompt(null);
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
          <p className="px-2 py-6 text-center text-xs text-muted-foreground">
            No previous conversations yet.
          </p>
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
    <div className="flex h-[calc(100vh-8rem)] min-h-[480px] gap-4">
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
                        <div className="space-y-2 leading-relaxed [&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-border [&_th]:bg-muted [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_td]:border [&_td]:border-border [&_td]:px-2.5 [&_td]:py-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                        </div>
                      )}

                      {!isUser && (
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

              {sendMutation.isPending && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 rounded-2xl border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span>Analyzing your shop data...</span>
                  </div>
                </div>
              )}

              {lastFailedPrompt && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  <span>Could not reach the AI assistant. Please try again.</span>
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
              disabled={!input.trim() || sendMutation.isPending}
              onClick={() => handleSend()}
              aria-label="Send message"
            >
              {sendMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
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
