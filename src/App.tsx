import { useCallback, useEffect, useRef, useState } from "react";
import { CallScreen } from "./components/CallScreen";
import { ComplaintView } from "./components/ComplaintView";
import { IncomingCall } from "./components/IncomingCall";
import { Landing } from "./components/Landing";
import { Receipt } from "./components/Receipt";
import { useCall } from "./hooks/useCall";
import { filePacket, type FileAck } from "./lib/api";
import { buildComplaintPacket } from "./lib/complaint";
import type { Complaint } from "./lib/types";

type View = "landing" | "incoming" | "call" | "complaint" | "receipt";

/** Length of the "encrypting → generating → submitting" beat before the receipt. */
const FILING_BEAT_MS = 1500;

export default function App() {
  const [view, setView] = useState<View>("landing");
  const [shieldOn, setShieldOn] = useState(true);
  const [scriptId, setScriptId] = useState<string | null>(null);
  const [packet, setPacket] = useState<Complaint | null>(null);
  const [ack, setAck] = useState<FileAck | null>(null);
  const [filing, setFiling] = useState(false);
  const call = useCall();

  // Each screen is a fresh page for keyboard and screen-reader users.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    document.querySelector<HTMLElement>("main h1, h1")?.focus({ preventScroll: true });
  }, [view]);

  const ring = useCallback(
    (id?: string) => {
      call.reset();
      setPacket(null);
      setAck(null);
      setScriptId(id ?? null);
      setView("incoming");
    },
    [call],
  );

  const answer = useCallback(
    (typeInstead: boolean) => {
      // "Type what the scammer said" answers without auto-playing the script.
      call.answer(typeInstead ? undefined : (scriptId ?? undefined));
      setView("call");
    },
    [call, scriptId],
  );

  const endCall = useCallback(async () => {
    call.endCall();
    const built = await buildComplaintPacket(call.transcript, {
      startedAt: call.startedAt ?? undefined,
      endedAt: Date.now(),
    });
    setPacket(built);
    setView("complaint");
  }, [call]);

  const file = useCallback(
    async (reviewed: Complaint) => {
      if (filing) return;
      setFiling(true);
      try {
        await new Promise((resolve) => window.setTimeout(resolve, FILING_BEAT_MS));
        const filed: Complaint = { ...reviewed, status: "filed_demo", ack: reviewed.id };
        setAck(await filePacket(filed));
        setPacket(filed);
        setView("receipt");
      } finally {
        setFiling(false);
      }
    },
    [filing],
  );

  const restart = useCallback(() => {
    call.reset();
    setPacket(null);
    setAck(null);
    setScriptId(null);
    setView("landing");
  }, [call]);

  switch (view) {
    case "incoming":
      return (
        <IncomingCall
          onAnswer={() => answer(false)}
          onType={() => answer(true)}
          onDecline={restart}
        />
      );
    case "call":
      return <CallScreen call={call} onEndCall={() => void endCall()} onHangUp={restart} />;
    case "complaint":
      if (!packet) break;
      return (
        <ComplaintView
          packet={packet}
          filing={filing}
          onFile={(reviewed) => void file(reviewed)}
          onBack={() => setView("call")}
        />
      );
    case "receipt":
      if (!packet || !ack) break;
      return <Receipt packet={packet} ack={ack} onRestart={restart} />;
    case "landing":
      break;
  }

  return <Landing shieldOn={shieldOn} onToggleShield={setShieldOn} onAnswer={ring} />;
}
