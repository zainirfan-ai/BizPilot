"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, MessageCircle, Send, ShoppingBag, Square, X } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { PublicShop } from "@/types/public-shop";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

interface PublicChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const SUGGESTED_QUESTIONS = [
  "What products do you have?",
  "Tell me about your products",
  "What currency are prices in?",
];

export function PublicShopChat({ shop }: { shop: PublicShop }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<PublicChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Hi! I'm the ${shop.businessName} assistant. Ask me about our listed products and prices.`,
    },
  ]);
  const [isPending, setIsPending] = useState(false);
  const [streamStopped, setStreamStopped] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const messageCountRef = useRef(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendMessage = async (value = input) => {
    const message = value.trim();
    if (!message || requestRef.current) return;

    const controller = new AbortController();
    messageCountRef.current += 1;
    const messageId = messageCountRef.current;
    const assistantId = `assistant-${messageId}`;
    requestRef.current = controller;
    setInput("");
    setError(null);
    setStreamStopped(false);
    setIsPending(true);
    setMessages((current) => [
      ...current.filter((item) => item.content),
      { id: `user-${messageId}`, role: "user", content: message },
      { id: assistantId, role: "assistant", content: "" },
    ]);

    try {
      const response = await fetch("/api/public-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopId: shop.id, message }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const result = (await response.json()) as {
          error?: { message?: string };
        };
        throw new Error(result.error?.message || "Could not send your message.");
      }
      if (!response.body) throw new Error("The shop assistant returned no response.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let completed = false;
      const processFrame = (frame: string) => {
        const lines = frame.split(/\r?\n/);
        const event = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
        const data = lines
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .join("\n");
        if (!event || !data) return;

        let payload: { content?: unknown; message?: unknown };
        try {
          payload = JSON.parse(data) as typeof payload;
        } catch {
          throw new Error("The shop assistant returned an invalid response.");
        }

        if (event === "delta" && typeof payload.content === "string") {
          setMessages((current) =>
            current.map((item) =>
              item.id === assistantId
                ? { ...item, content: item.content + payload.content }
                : item
            )
          );
        } else if (event === "done") {
          completed = true;
        } else if (event === "error") {
          throw new Error(
            typeof payload.message === "string"
              ? payload.message
              : "The shop assistant could not answer."
          );
        }
      };

      try {
        while (true) {
          const { value: chunk, done } = await reader.read();
          buffer += decoder.decode(chunk, { stream: !done });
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

      if (!completed) throw new Error("The response ended unexpectedly. Please try again.");
    } catch (err) {
      if (controller.signal.aborted) {
        setStreamStopped(true);
      } else {
        setError(err instanceof Error ? err.message : "Could not send your message.");
      }
    } finally {
      if (requestRef.current === controller) requestRef.current = null;
      setIsPending(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? "Close customer chat" : `Chat with ${shop.businessName}`}
        aria-expanded={open}
        className="fixed right-5 bottom-5 z-50 h-14 rounded-full px-5 shadow-xl"
      >
        {open ? <X className="mr-2 h-5 w-5" /> : <MessageCircle className="mr-2 h-5 w-5" />}
        <span>{open ? "Close chat" : "Chat with us"}</span>
      </Button>

      {open && (
        <Card
          role="dialog"
          aria-label={`Chat with ${shop.businessName}`}
          className="fixed right-4 bottom-24 z-50 flex h-[min(70dvh,38rem)] w-[calc(100vw-2rem)] flex-col overflow-hidden shadow-2xl sm:right-5 sm:w-[25rem]"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{shop.businessName}</p>
                <p className="text-xs text-muted-foreground">Product questions, answered</p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close customer chat"
              onClick={() => setOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {message.content ? (
                    message.role === "assistant" ? (
                      <div className="space-y-2 [&_a]:text-primary [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-background [&_pre]:p-2 [&_ul]:list-disc [&_ul]:pl-5">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    )
                  ) : (
                    <span className="sr-only">Shop assistant is typing</span>
                  )}
                  {message.role === "assistant" &&
                    ((!message.content && isPending) ||
                      (message.id === messages[messages.length - 1]?.id && isPending)) && (
                      <span
                        className="inline-flex items-center gap-1.5 pt-1 text-xs text-muted-foreground"
                        aria-label="Shop assistant is typing"
                      >
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" />
                      </span>
                    )}
                  {message.role === "assistant" &&
                    streamStopped &&
                    message.id === messages[messages.length - 1]?.id && (
                      <p className="pt-2 text-xs text-muted-foreground">Response stopped.</p>
                    )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => void sendMessage(question)}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-foreground hover:border-primary"
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-border p-3">
            <div className="flex items-end gap-2">
              <Textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    void sendMessage();
                  }
                }}
                placeholder="Ask about products or prices..."
                rows={1}
                maxLength={2000}
                className="min-h-10 resize-none"
              />
              <Button
                type="button"
                size="icon"
                aria-label={isPending ? "Stop generating" : "Send message"}
                disabled={!input.trim() && !isPending}
                onClick={() =>
                  isPending ? requestRef.current?.abort() : void sendMessage()
                }
              >
                {isPending ? (
                  <Square className="h-4 w-4 fill-current" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
              Answers use this shop&apos;s public catalog only.
            </p>
          </div>
        </Card>
      )}
    </>
  );
}

export function PublicShopCatalog({ shop }: { shop: PublicShop }) {
  return (
    <main className="min-h-screen bg-background px-4 py-10 pb-28 text-foreground sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Shop
            </p>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">{shop.businessName}</h1>
          </div>
        </header>

        <section aria-labelledby="catalog-title">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 id="catalog-title" className="font-display text-xl font-semibold">
                Our products
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Browse the catalog or ask us a question.
              </p>
            </div>
            <span className="text-xs text-muted-foreground">{shop.currency}</span>
          </div>

          {shop.products.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shop.products.map((product, index) => (
                <Card
                  key={`${product.name}-${product.category ?? ""}-${index}`}
                  className="p-5"
                >
                  <div className="flex h-full flex-col">
                    {product.category && (
                      <span className="mb-2 text-xs font-medium text-primary">
                        {product.category}
                      </span>
                    )}
                    <h3 className="font-semibold">{product.name}</h3>
                    {product.description && (
                      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                        {product.description}
                      </p>
                    )}
                    <p className="mt-auto pt-5 text-lg font-semibold">
                      {formatCurrency(product.price, shop.currency)}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="flex flex-col items-center p-10 text-center">
              <ShoppingBag className="h-8 w-8 text-muted-foreground" />
              <p className="mt-3 font-medium">No products are listed yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Please check back later or contact the shop.
              </p>
            </Card>
          )}
        </section>
      </div>
      <PublicShopChat shop={shop} />
    </main>
  );
}
