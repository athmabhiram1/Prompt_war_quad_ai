import { useCallback, useEffect, type ReactNode, useState } from "react";
import { CallScreen } from "./components/CallScreen";
import { ComplaintView } from "./components/ComplaintView";
import { Landing } from "./components/Landing";
import { Receipt } from "./components/Receipt";
import { useCall } from "./hooks/useCall";
import { filePacket, type FileAck } from "./lib/api";
import { buildComplaintPacket } from "./lib/complaint";
import type { Complaint } from "./lib/types";

type View = "landing" | "call" | "complaint" | "receipt";

export default function App() {
  const [view, setView] = useState<View>("landing");
  const [shieldOn, setShieldOn] = useState(true);
  const [pendingScript, setPendingScript] = useState<string | null>(null);
  const [packet, setPacket] = useState<Complaint | null>(null);
  const [ack, setAck] = useState<FileAck | null>(null);
  const [filing, setFiling] = useState(false);

  const call = useCall();

  const startCall = useCallback(
    (scriptId?: string) => {
      call.reset();
      setPacket(null);
      setAck(null);
      setPendingScript(scriptId ?? null);
      setView("call");
    },
    [call],
  );

  // Auto-answer once the call screen mounts with a chosen script.
  const handleCallReady = useCallback(() => {
    if (pendingScript) {
      call.answer(pendingScript);
      setPendingScript(null);
    } else if (call.phase === "ringing" && call.transcript.length === 0) {
      call.answer();
    }
  }, [call, pendingScript]);

  const handleEndCall = useCallback(async () => {
    call.endCall();
    const built = await buildComplaintPacket(call.transcript, {
      startedAt: call.startedAt ?? undefined,
      endedAt: Date.now(),
    });
    setPacket(built);
    setView("complaint");
  }, [call]);

  const handleFile = useCallback(async () => {
    if (!packet || filing) return;
    setFiling(true);
    try {
      // 1.5 s beat: encrypting → generating → submitting.
      await new Promise((r) => window.setTimeout(r, 1500));
      const filed = { ...packet, status: "filed_demo" as const, ack: packet.id };
      const result = await filePacket(filed);
      setPacket({ ...filed, status: "filed_demo" });
      setAck(result);
      setView("receipt");
    } finally {
      setFiling(false);
    }
  }, [packet, filing]);

  const restart = useCallback(() => {
    call.reset();
    setPacket(null);
    setAck(null);
    setView("landing");
  }, [call]);

  if (view === "call") {
    return (
      <CallReady onReady={handleCallReady}>
        <CallScreen
          call={call}
          onEndCall={() => void handleEndCall()}
          onHangUp={restart}
        />
      </CallReady>
    );
  }

  if (view === "complaint" && packet) {
    return (
      <ComplaintView
        packet={packet}
        filing={filing}
        onFile={() => void handleFile()}
        onBack={() => setView("call")}
      />
    );
  }

  if (view === "receipt" && packet && ack) {
    return <Receipt packet={packet} ack={ack} onRestart={restart} />;
  }

  return (
    <Landing
      shieldOn={shieldOn}
      onToggleShield={() => setShieldOn((v) => !v)}
      onAnswer={(scriptId) => startCall(scriptId)}
    />
  );
}

/** Runs onReady once when the call screen first mounts. */
function CallReady({ children, onReady }: { children: ReactNode; onReady: () => void }) {
  useEffect(() => {
    onReady();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <>{children}</>;
}
