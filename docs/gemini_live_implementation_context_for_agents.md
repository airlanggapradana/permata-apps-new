# Gemini Live Implementation Reference (Agent Context)

This document provides technical specifications, architectural patterns, and implementation details for integrating **Gemini Live** (bidirectional, low-latency audio/video/text streaming over WebSockets) using both the **Vercel AI SDK (`@ai-sdk/google` + `@ai-sdk/react`)** and Google's underlying **Multimodal Live API (`@google/genai` / Raw WebSockets)**.

---

## 1. Architecture Overview

Gemini Live operates over a **stateful, bidirectional WebSocket connection** (`BidiGenerateContent`). There are two primary deployment architectures:

1. **Client-to-Provider (Browser-Direct with Ephemeral Tokens) — *Recommended for Web Apps*:**
   - **Step 1:** Client authenticates with your application server (`POST /api/realtime/setup`).
   - **Step 2:** Server calls `google.experimental_realtime.getToken()` (or `gateway.experimental_realtime.getToken()`) using your server-side API key to mint a short-lived ephemeral token (`vcst_...` or Google ephemeral auth token).
   - **Step 3:** Client connects directly to Gemini's WebSocket endpoint using that short-lived token, avoiding backend media proxying and minimizing audio round-trip latency.
2. **Server-Owned WebSocket Relay — *Recommended for Telephony, Backend Agents, or Strict Auditing*:**
   - Server opens and owns the WebSocket connection using `model.getServerWebSocketConfig({ intent: 'conversation' })` (AI SDK) or `ai.live.connect()` (`@google/genai`) with long-lived credentials.
   - Server handles buffering, reconnection policies, audio transcoding, and client relay.

---

## 2. Models & Capabilities Matrix

| Model ID | Generation / Role | Context Window | Tool Calling Behavior | Key Features |
| :--- | :--- | :--- | :--- | :--- |
| `gemini-4-live` | Current flagship Live model | 128k (native audio) | Sync & Async (`NON_BLOCKING` default in `MINIMAL` thinking; Async-only in `LOW`/`MEDIUM`/`HIGH`) | Configurable `thinkingLevel`, mid-session `contextUpdate` (instructions/tools), `interactionStatus` lifecycle |
| `gemini-3.8-live` | Previous-gen standard Live | 128k (native audio) | Sync & Async (`NON_BLOCKING` default) | Affective dialog, proactive audio, session resumption |
| `gemini-3.8-live-extended-thinking` | Reasoning-focused Live | 128k (native audio) | Async-only (`NON_BLOCKING`) | Deep reasoning during live audio sessions |
| `gemini-3.1-flash-live-preview` | Low-latency Flash Live | 128k (native audio) | Synchronous only (`BLOCKING`) | Fast default dialogue, native audio output |

*Note: Non-native audio Live models have a **32k token** context window; native audio models support **128k tokens**.*

---

## 3. Vercel AI SDK Implementation (`@ai-sdk/google` & `@ai-sdk/react`)

### 3.1 Packages & Environment
```bash
npm install ai @ai-sdk/google @ai-sdk/react zod
```
Required environment variable on the server:
```env
GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here
# Or if routing through Vercel AI Gateway:
AI_GATEWAY_API_KEY=your_gateway_key_here
```

### 3.2 Server Setup Endpoint (`app/api/realtime/setup/route.ts`)
Mint a short-lived token on the server. Never expose `GOOGLE_GENERATIVE_AI_API_KEY` to the browser.

```typescript
import { google } from '@ai-sdk/google';
import { experimental_getRealtimeToolDefinitions, tool } from 'ai';
import { z } from 'zod';

const tools = {
  getWeather: tool({
    description: 'Get the current weather for a city',
    inputSchema: z.object({
      city: z.string().describe('Target city name'),
    }),
  }),
};

export async function POST(request: Request) {
  // IMPORTANT: Authenticate and rate-limit this route in production.
  const body = await request.json().catch(() => ({}));

  const toolDefinitions = await experimental_getRealtimeToolDefinitions({
    tools,
  });

  const token = await google.experimental_realtime.getToken({
    model: 'gemini-4-live', // or 'gemini-3.1-flash-live-preview'
    sessionConfig: {
      ...body.sessionConfig,
      tools: toolDefinitions,
    },
  });

  return Response.json({
    ...token,
    tools: toolDefinitions,
  });
}
```

### 3.3 Client Hook (`experimental_useRealtime`)
`experimental_useRealtime` manages microphone capture (AudioWorklet/PCM encoding), speaker playback queue, interruption handling, message transcript state (`realtime.messages`), and tool call dispatching.

```tsx
'use client';

import { useMemo } from 'react';
import { google } from '@ai-sdk/google';
import { experimental_useRealtime } from '@ai-sdk/react';

export function GeminiLiveAgent() {
  // CRITICAL: Keep model and sessionConfig referentially stable across renders
  // (module scope or useMemo). Replacing them tears down and recreates the session.
  const model = useMemo(
    () => google.experimental_realtime('gemini-4-live'),
    []
  );

  const sessionConfig = useMemo(
    () => ({
      instructions: 'You are a concise, helpful real-time voice assistant.',
      voice: 'Kore', // Prebuilt voices: Puck, Charon, Kore, Fenrir, Aoede, etc.
      inputAudioTranscription: {},
      outputAudioTranscription: {},
    }),
    []
  );

  const realtime = experimental_useRealtime({
    model,
    api: {
      token: '/api/realtime/setup',
    },
    sessionConfig,
    onToolCall: async ({ toolCall }) => {
      if (toolCall.toolName === 'getWeather') {
        // Delegate server-side logic to dedicated, authenticated API routes
        const res = await fetch('/api/tools/weather', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(toolCall.args),
        });
        if (!res.ok) throw new Error('Weather tool execution failed');
        return res.json();
      }
    },
  });

  const isConnected = realtime.status === 'connected';

  return (
    <div>
      <div>Status: {realtime.status}</div>
      <button onClick={() => (isConnected ? realtime.disconnect() : realtime.connect())}>
        {isConnected ? 'Disconnect' : 'Connect'}
      </button>

      {/* Live Transcripts */}
      <div>
        {realtime.messages.map((msg) => (
          <div key={msg.id}>
            <strong>{msg.role}: </strong>
            {msg.parts.map((part, i) =>
              part.type === 'text' ? <span key={i}>{part.text}</span> : null
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

### 3.4 Asynchronous / Manual Tool Output Submission
If a tool requires human approval or external async completion outside `onToolCall`'s synchronous return flow, resolve it manually via `addToolOutput`:
```typescript
realtime.addToolOutput(toolCallId, { approved: true });
```

### 3.5 Server-Owned WebSocket Connections (Node.js)
When your backend owns the WebSocket directly instead of the browser:
```typescript
import { google } from '@ai-sdk/google';
import { WebSocket } from 'ws';

const model = google.experimental_realtime('gemini-4-live');
const options = { intent: 'conversation' } as const; // Google only supports 'conversation'

const { url, headers, protocols } = await model.getServerWebSocketConfig(options);
const socket = new WebSocket(url, protocols, { headers });

const parser = model.createServerEventParser(); // Stateful per-connection parser; discard on close

socket.on('message', (raw) => {
  const events = parser.parse(raw.toString());
  // Handle normalized realtime events
});

// Serialize client events
const outgoing = await model.serializeClientEvent(
  { type: 'text', text: 'Hello from server' },
  options
);
socket.send(outgoing);
```

### 3.6 AI SDK Usage Accounting Nuances for Google
- Google attaches normalized usage (`inputTokens`, `outputTokens`) to `response-done` **only** when the wire frame simultaneously contains `turnComplete` and `usageMetadata`.
- Otherwise, Google emits a custom event with `rawType: 'usageMetadata'` and typed `usage`.
- **Snapshot semantics:** Google usage reports are cumulative/point-in-time snapshots (a later snapshot may revise an earlier one), not deltas to be summed. Gross input totals include tool-use prompt tokens; gross output totals include thinking tokens.

---

## 4. Media & Audio Wire Specifications

When implementing custom audio pipelines, WebSockets, or `@google/genai` integrations, adhere strictly to these media constraints:

| Stream Type | Format / Encoding | Sample Rate / FPS | Endianness / Channels | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Input Audio** | Raw PCM (`audio/pcm;rate=16000`) | **16 kHz** native (API resamples other rates if declared in MIME) | 16-bit, Little-Endian, Mono | Send in **20ms–100ms** chunks base64-encoded inside `realtimeInput.audio`. |
| **Output Audio** | Raw PCM (`audio/pcm;rate=24000`) | **24 kHz** fixed | 16-bit, Little-Endian, Mono | Streamed in `serverContent.modelTurn.parts[].inlineData`. |
| **Input Video / Images** | JPEG or PNG (`image/jpeg`) | **1 FPS** recommended | Optimal resolution: `768x768` | Sent as individual base64 frames via `realtimeInput.video`. |

---

## 5. Session Lifecycle, Limits, & Resilience

Live API connections have strict infrastructure limits that **must** be handled in production agents:

### 5.1 Hard Session & Connection Limits
- **Uncompressed Session Duration:** Max **15 minutes** (audio-only) or **2 minutes** (audio + video) before forced termination.
- **Single WebSocket Lifetime:** ~**10 minutes** per underlying connection before server reset.

### 5.2 Context Window Compression (Unlimited Session Duration)
Enable `contextWindowCompression` with a `slidingWindow` in the session setup config so older turns are compressed automatically without hitting token or time caps:
```typescript
config: {
  responseModalities: ['AUDIO'],
  contextWindowCompression: {
    slidingWindow: {}, // Optional: triggerTokens, targetTokens
  },
}
```

### 5.3 Session Resumption & `GoAway` Handling
To survive the ~10-minute WebSocket reset seamlessly:
1. Enable `sessionResumption: { handle: previousHandle ?? null }` in setup.
2. Listen for `sessionResumptionUpdate` server messages; persist `newHandle` whenever `resumable === true`. Handles remain valid for **2 hours** after session termination.
3. Listen for `goAway` server messages (`goAway.timeLeft`), which warn before the server terminates the connection as `ABORTED`. Proactively reconnect using the saved `newHandle`.

### 5.4 Mid-Session Context Updates (`gemini-4-live`)
On `gemini-4-live`, system instructions and active tools can be updated mid-session without disconnecting:
```json
{
  "contextUpdate": {
    "systemInstruction": {
      "parts": [{ "text": "Updated persona or task instructions." }]
    },
    "tools": {
      "tools": []
    }
  }
}
```
*To inject background facts without altering the system preamble or triggering an immediate model turn, send `clientContent` with `turnComplete: false`.*

---

## 6. Voice Activity Detection (VAD) & Interruptions

- **Barge-In / Interruption:** When the user speaks while the model is outputting audio, the server emits `serverContent.interrupted: true`. The client **must immediately flush/stop its local audio playback buffer** upon receiving this flag.
- **Automatic VAD Tuning:**
  - `prefixPaddingMs`: Look-back buffer before speech onset (avoid `0`, which clips initial syllables).
  - `silenceDurationMs`: Trailing silence wait time before closing the user turn.
- **Hybrid / Client-Side VAD Optimization:** Keep server automatic VAD enabled as a fallback, run fast client-side VAD locally, and send `realtimeInput: { audioStreamEnd: true }` as soon as local speech ends to bypass server silence wait latency. If using manual VAD, maintain at least a **500ms** end-of-speech silence threshold to prevent fragmented transcription.

---

## 7. Function Calling & Tool Execution Details

- **No Automatic Server Execution:** Unlike standard `generateContent`, the Live API **never** executes function declarations automatically. Every `toolCall` message must be handled by the application and answered via `toolResponse` (`functionResponses` matched by `fc.id` and `fc.name`).
- **Non-Blocking (Async) Tool Execution (`gemini-4-live` / `gemini-3.8-live`):**
  - Functions default to `behavior: "NON_BLOCKING"`, allowing conversation to continue while the tool runs.
  - When returning the `FunctionResponse`, include `scheduling` to control how the model surfaces the result:
    - `"INTERRUPT"`: Stop current speech and announce the result immediately.
    - `"WHEN_IDLE"`: Wait until the current utterance finishes before incorporating the result.
    - `"SILENT"`: Absorb the result into context silently without speaking immediately.
  - *Constraint:* When `thinkingLevel` on `gemini-4-live` is set to `LOW`, `MEDIUM`, or `HIGH`, only `NON_BLOCKING` tools are permitted and `scheduling` flags are unsupported.
- **Supported Built-in Tools:** Google Search grounding (`{ googleSearch: {} }`) is supported across all Live models. Google Maps, Code Execution, and URL Context are **not** supported in the Live API.

---

## 8. Ephemeral Token Security Constraints

- Ephemeral tokens are restricted to **Live API (`v1beta`)** WebSocket endpoints.
- Configure `uses: 1` (single session per token), short `newSessionExpireTime` (default 1 minute to initiate handshake), and bounded `expireTime` (default 30 minutes).
- **Config Locking:** When provisioning ephemeral tokens via Google's `authTokens.create`, lock sensitive `systemInstruction`, `tools`, and model parameters into the token constraints server-side so a malicious client cannot override system prompts over the WebSocket.
- When connecting via raw WebSocket without an SDK, pass the ephemeral token via the `access_token` query parameter or `Authorization: Token <ephemeral_token>` header.