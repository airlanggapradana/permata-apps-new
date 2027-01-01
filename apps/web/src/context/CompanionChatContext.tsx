"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useCulture } from "@/context/CultureContext";
import {
  type AiPersona,
  type AiPersonaId,
  DEFAULT_PERSONA_ID,
  buildPersonaGreeting,
  getPersona,
} from "@/lib/aiPersonas";

const crisisKeywords = [
  "bunuh diri",
  "ingin mati",
  "tidak ingin hidup",
  "hopeless",
  "self harm",
  "menyakiti diri",
  "putus asa",
];

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "crisis" | "rejected";
  personaId?: AiPersonaId;
  content: string;
  timeStr: string;
  culturalWisdom?: {
    title: string;
    quote: string;
    meaning: string;
  };
  hasActionButtons?: boolean;
}

function formatCurrentTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes(),
  ).padStart(2, "0")} WIB`;
}

function buildGreetingMessage(
  p: AiPersona,
  culture: string,
  id: string,
  timeStr: string,
): ChatMessage {
  return {
    id,
    role: "assistant",
    personaId: p.id,
    content: buildPersonaGreeting(p),
    timeStr,
    culturalWisdom: {
      title:
        culture === "kalimantan"
          ? "Falsafah Handep & Rumah Betang"
          : "Kearifan Meuseuraya Aceh",
      quote:
        culture === "kalimantan"
          ? "“Bapakat kita bagawi, bapasang kita basanding; teguh laksana ulin di rimba.”"
          : "“Bungoeng jeumpa meugisa meutaloe, saboh hatee peugot gampong.”",
      meaning:
        culture === "kalimantan"
          ? "Rasa cemas ini adalah fase pemulihan. Sebagaimana warga di Rumah Betang yang saling menopang, kamu punya ketangguhan laksana kayu ulin untuk bangkit."
          : "Duka dan lelah ini kita pikul bersama di posko. Bunga yang saling bertaut akan menguatkan kembali asa masa depan.",
    },
    hasActionButtons: true,
  };
}

function useConversation() {
  const { culture } = useCulture();
  const msgCountRef = useRef(1);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const [personaId, setPersonaId] = useState<AiPersonaId>(DEFAULT_PERSONA_ID);
  const persona = getPersona(personaId);

  // Initial greeting
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    buildGreetingMessage(
      getPersona(DEFAULT_PERSONA_ID),
      culture,
      "msg-welcome-1",
      "10:12 WIB",
    ),
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  // Real-time emotion radar state
  const [detectedEmotion, setDetectedEmotion] = useState<{
    label: string;
    stablePercent: number;
    alertPercent: number;
    resiliencePoints: number;
  }>({
    label: "Cemas Situasional",
    stablePercent: 40,
    alertPercent: 60,
    resiliencePoints: 45,
  });

  const detectCrisis = (text: string) => {
    return crisisKeywords.some((keyword) =>
      text.toLowerCase().includes(keyword),
    );
  };

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText ?? input;
    if (!textToSend.trim() || loading) return;

    const time = formatCurrentTime();
    const userMsg: ChatMessage = {
      id: `usr-${msgCountRef.current++}`,
      role: "user",
      content: textToSend.trim(),
      timeStr: time,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput("");

    // Crisis check
    if (detectCrisis(textToSend)) {
      setMessages((prev) => [
        ...prev,
        {
          id: `crisis-${msgCountRef.current++}`,
          role: "crisis",
          content:
            "Saya sangat prihatin dan peduli dengan apa yang kamu alami. Kamu sangat berharga dan tidak sendirian menghadapi ini. Dukungan profesional dan pertolongan darurat siaga menemanimu sekarang.",
          timeStr: time,
        },
      ]);
      setDetectedEmotion({
        label: "Krisis Butuh Rujukan",
        stablePercent: 15,
        alertPercent: 85,
        resiliencePoints: detectedEmotion.resiliencePoints + 10,
      });
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    request.current = controller;

    try {
      const historyPayload = messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          culture,
          persona: personaId,
          history: historyPayload,
        }),
      });

      const data = await res.json();

      if (data.status === "crisis") {
        setMessages((prev) => [
          ...prev,
          {
            id: `crisis-${msgCountRef.current++}`,
            role: "crisis",
            content:
              data.crisis?.immediateResponse ||
              data.reply ||
              "Perasaanmu sangat berharga dan didengar. Segera ceritakan hal ini kepada orang dewasa tepercaya atau hubungi layanan darurat SafeConnect 119.",
            timeStr: formatCurrentTime(),
          },
        ]);
        setDetectedEmotion({
          label: "Krisis Butuh Rujukan",
          stablePercent: 15,
          alertPercent: 85,
          resiliencePoints: detectedEmotion.resiliencePoints + 10,
        });
        return;
      }

      if (data.status === "rejected" || data.rejected) {
        setMessages((prev) => [
          ...prev,
          {
            id: `rej-${msgCountRef.current++}`,
            role: "rejected",
            content:
              data.message ||
              data.reply ||
              "Maaf, ruang ini khusus untuk mendengarkan cerita dan pendampingan pemulihan pascabencana.",
            timeStr: formatCurrentTime(),
          },
        ]);
        return;
      }

      if (!res.ok || typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("Chat reply unavailable");
      }

      // Dynamic emotion estimation only for accepted on-topic messages
      const lower = textToSend.toLowerCase();
      if (
        lower.includes("takut") ||
        lower.includes("gempa") ||
        lower.includes("panik") ||
        lower.includes("angin")
      ) {
        setDetectedEmotion({
          label: "Waspada Pascabencana",
          stablePercent: 30,
          alertPercent: 70,
          resiliencePoints: detectedEmotion.resiliencePoints + 15,
        });
      } else if (
        lower.includes("tenang") ||
        lower.includes("lega") ||
        lower.includes("terima kasih") ||
        lower.includes("bisa")
      ) {
        setDetectedEmotion({
          label: "Tenang & Berdaya",
          stablePercent: 75,
          alertPercent: 25,
          resiliencePoints: detectedEmotion.resiliencePoints + 20,
        });
      } else {
        setDetectedEmotion({
          label: "Reflektif & Curhat",
          stablePercent: 55,
          alertPercent: 45,
          resiliencePoints: detectedEmotion.resiliencePoints + 10,
        });
      }

      // Attach cultural wisdom snippet
      const aiMsg: ChatMessage = {
        id: `ai-${msgCountRef.current++}`,
        role: "assistant",
        personaId,
        content: data.reply,
        timeStr: formatCurrentTime(),
        culturalWisdom: {
          title:
            culture === "kalimantan"
              ? "Kearifan Handep Kalimantan"
              : "Semangat Meuseuraya Aceh",
          quote:
            culture === "kalimantan"
              ? "“Bapakat kita bagawi, bapasang kita basanding; saperti ulin teguh di tanah rimba.”"
              : "“Udep sare mate syahid, beusajan lam geunaseh. Badai brat ka lheueh ta lewati, singoh langet teuh glah.”",
          meaning:
            culture === "kalimantan"
              ? "Dari kebersamaan di bawah atap Rumah Betang, daya lentur jiwamu akan tumbuh kokoh merawat masa depan."
              : "Kebersamaan dan gotong-royong adalah obat penawar duka bencana yang paling mujarab.",
        },
        hasActionButtons: true,
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      if (controller.signal.aborted) return;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${msgCountRef.current++}`,
          role: "assistant",
          personaId,
          content:
            "Pesan belum dapat diproses. Periksa koneksimu dan coba kirim lagi.",
          timeStr: formatCurrentTime(),
        },
      ]);
    } finally {
      request.current = null;
      setLoading(false);
    }
  };

  const selectPersona = (id: AiPersonaId) => {
    if (id === personaId || loading) return;
    const next = getPersona(id);
    const hasConversation = messages.some((m) => m.role === "user");
    const greeting = buildGreetingMessage(
      next,
      culture,
      `msg-persona-${msgCountRef.current++}`,
      formatCurrentTime(),
    );
    setPersonaId(id);
    setMessages((prev) => (hasConversation ? [...prev, greeting] : [greeting]));
  };

  function resetMessages() {
    request.current?.abort();
    setInput("");
    setMessages([
      {
        id: `msg-reset-${msgCountRef.current++}`,
        role: "assistant",
        personaId,
        content: `Sesi baru telah dimulai.

${buildPersonaGreeting(persona)}`,
        timeStr: formatCurrentTime(),
        hasActionButtons: true,
      },
    ]);
  }

  return {
    personaId,
    persona,
    messages,
    input,
    setInput,
    loading,
    detectedEmotion,
    handleSendMessage,
    selectPersona,
    resetMessages,
  };
}

// Keep the conversation in memory only while moving between the map and full chat.
const ChatContext = createContext<ReturnType<typeof useConversation> | null>(
  null,
);

export function CompanionChatProvider({ children }: { children: ReactNode }) {
  const chat = useConversation();
  return <ChatContext.Provider value={chat}>{children}</ChatContext.Provider>;
}

export function useCompanionChat() {
  const value = useContext(ChatContext);
  if (!value) throw new Error("CompanionChatProvider is missing");
  return value;
}
