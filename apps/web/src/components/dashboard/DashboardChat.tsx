"use client";

import { Bot, Heart, Maximize2, SendHorizontal, Wind, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import RichText from "@/components/RichText";
import { useCompanionChat } from "@/context/CompanionChatContext";
import { useAuth } from "@/context/AuthContext";

const quickPrompts = [
  ["Atur fokus belajar", "Bantu atur fokus belajarku malam ini"],
  ["Tulis Jurnal Hikmah", "Aku mau tulis Jurnal Hikmah hari ini"],
];
const chip =
  "inline-flex items-center gap-1 rounded-full border border-[#BDC9C6] bg-[#F1F4F3] px-2.5 py-1 text-xs font-semibold text-[#3E4947] hover:bg-[#C5E6E1] disabled:opacity-60";
const iconButton =
  "grid size-8 place-items-center rounded-full border border-[#BDC9C6] bg-[#F1F4F3] text-[#3E4947] hover:bg-[#C5E6E1]";
const bot =
  "grid size-9 shrink-0 place-items-center rounded-full bg-[#C5E6E1] text-[#005C55]";

export default function DashboardChat() {
  const { messages, input, setInput, loading, handleSendMessage } =
    useCompanionChat();
  const { canAccessRoute } = useAuth();
  const [open, setOpen] = useState(false);
  const stream = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open && stream.current)
      stream.current.scrollTop = stream.current.scrollHeight;
  }, [messages, loading, open]);

  function showPreview() {
    setOpen(true);
    requestAnimationFrame(() => {
      field.current?.focus({ preventScroll: true });
      field.current?.scrollIntoView({ block: "nearest" });
    });
  }

  function closePreview() {
    setOpen(false);
    requestAnimationFrame(() =>
      launcher.current?.focus({ preventScroll: true }),
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!open) showPreview();
    if (input.trim() && !loading) void handleSendMessage();
  }

  const composer = (
    <form
      onSubmit={submit}
      className={`flex items-center rounded-full border border-[#BDC9C6] pl-2 focus-within:ring-2 focus-within:ring-[#005C55] ${open ? "gap-1 bg-[#F1F4F3] p-1" : "gap-2 bg-white p-1.5 shadow-md"}`}
    >
      {!open && (
        <button
          ref={launcher}
          type="button"
          aria-label="Buka preview Sahabat AI"
          title="Buka preview Sahabat AI"
          onClick={showPreview}
          className={bot}
        >
          <Bot size={20} aria-hidden />
        </button>
      )}
      <div className="relative min-w-0 flex-1">
        <input
          ref={field}
          aria-label="Tanya atau cerita ke Sahabat AI"
          autoComplete="off"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            open
              ? "Tulis pesan ke Sahabat AI..."
              : "Tanya atau cerita apa saja ke Sahabat AI PERMATA..."
          }
          className={`w-full scroll-mb-24 bg-transparent px-1 py-1.5 text-base placeholder:text-[#6E7977] focus:outline-none md:scroll-mb-6 ${open ? "md:text-xs" : "max-md:placeholder:text-transparent md:text-sm"}`}
        />
        {!open && !input && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 flex items-center px-1 text-sm text-[#6E7977] md:hidden"
          >
            Tanya Sahabat AI…
          </span>
        )}
      </div>
      <button
        type="submit"
        aria-label="Kirim pesan"
        disabled={loading || (open && !input.trim())}
        className={`flex shrink-0 items-center justify-center gap-1 rounded-full bg-[#005C55] text-sm font-semibold text-white hover:bg-[#0F766E] disabled:cursor-default ${open ? "size-9" : "h-9 px-4 sm:px-6"}`}
      >
        {!open && <span className="hidden min-[375px]:inline">Kirim</span>}
        <SendHorizontal size={18} aria-hidden />
      </button>
    </form>
  );

  if (!open) {
    return (
      <div className="w-full p-2 md:absolute md:bottom-5 md:left-1/2 md:w-[calc(100%-3rem)] md:max-w-2xl md:-translate-x-1/2 md:p-0">
        {composer}
      </div>
    );
  }

  return (
    <aside
      aria-label="Preview Chat Sahabat AI"
      onKeyDown={(event) => {
        if (event.key === "Escape") closePreview();
      }}
      className="relative m-2 flex h-[min(60dvh,30rem)] min-h-72 flex-col overflow-hidden rounded-[24px] border border-[#BDC9C6] bg-white/95 text-xs shadow-lg backdrop-blur-md lg:absolute lg:inset-y-4 lg:right-4 lg:m-0 lg:h-auto lg:w-96"
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-[#BDC9C6] bg-white px-3 py-2 sm:px-4">
        <span className={bot}>
          <Bot size={20} aria-hidden />
        </span>
        <div className="flex-1">
          <h2 className="text-sm font-semibold leading-tight sm:text-base">
            Sahabat AI · PERMATA
          </h2>
          <span className="text-[#005C55]">Preview Chat · Aktif</span>
        </div>
        <Link
          href="/ai-companion"
          aria-label="Buka layar penuh Sahabat AI"
          title="Buka layar penuh"
          className={iconButton}
        >
          <Maximize2 size={15} aria-hidden />
        </Link>
        <button
          type="button"
          onClick={closePreview}
          aria-label="Tutup preview chat"
          className={iconButton}
        >
          <X size={17} aria-hidden />
        </button>
      </div>

      <div
        ref={stream}
        role="log"
        aria-label="Percakapan Sahabat AI"
        className="flex flex-1 flex-col gap-2 overflow-y-auto overscroll-contain bg-[#F7FAF8]/50 p-4"
      >
        {messages.map((message, index) => {
          const isUser = message.role === "user";
          const crisis = message.role === "crisis";
          const welcome = message.id === "msg-welcome-1";
          if (welcome && messages.length > 1) return null;
          return (
            <div
              key={message.id}
              className={`flex flex-col gap-1 [overflow-wrap:anywhere] ${isUser ? "max-w-[88%] items-end self-end" : "max-w-[94%] items-start self-start"}`}
            >
              <div
                className={`rounded-[24px] px-4 py-2 leading-relaxed shadow-sm ${isUser ? "rounded-br-lg bg-[#005C55] text-white" : crisis ? "rounded-bl-lg bg-[#FFDAD6] text-[#93000A]" : "rounded-bl-lg border border-[#BDC9C6] bg-white"}`}
              >
                {isUser ? (
                  message.content
                ) : (
                  <RichText text={message.content} className="gap-1!" />
                )}
                {crisis && (
                  <a
                    href="tel:119"
                    className="mt-2 inline-flex min-h-10 items-center rounded-full bg-[#BA1A1A] px-4 font-bold text-white"
                  >
                    Hubungi SafeConnect 119
                  </a>
                )}
                {message.hasActionButtons && index === messages.length - 1 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    <button
                      type="button"
                      className={`${chip} border-transparent! bg-[#C5E6E1]!`}
                      disabled={loading}
                      onClick={() =>
                        void handleSendMessage(
                          "Pandu aku latihan napas 4-4-4 sekarang",
                        )
                      }
                    >
                      <Wind size={14} aria-hidden /> Mulai Napas 4-4-4
                    </button>
                    {canAccessRoute("/tele-screening") && (
                      <Link className={chip} href="/tele-screening">
                        <Heart size={14} aria-hidden /> Cek Diri
                      </Link>
                    )}
                  </div>
                )}
              </div>
              {!welcome && (
                <span className="font-mono text-[13px] text-[#3E4947]">
                  {message.timeStr.slice(0, 5)}
                </span>
              )}
            </div>
          );
        })}
        {loading && (
          <span className="text-[#005C55]">Sahabat AI sedang mengetik…</span>
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-1 border-t border-[#BDC9C6] bg-white p-2">
        <div className="flex flex-wrap gap-1.5">
          {quickPrompts.map(([label, prompt]) => (
            <button
              key={label}
              type="button"
              className={chip}
              disabled={loading}
              onClick={() => void handleSendMessage(prompt)}
            >
              {label}
            </button>
          ))}
        </div>
        {composer}
      </div>
    </aside>
  );
}
