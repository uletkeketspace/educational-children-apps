import { useEffect, useState, type FormEvent } from "react";
import { api, messageOf, PIN_NEEDED } from "./api";
import { Home } from "./Home";
import { Workspace } from "./Workspace";

const projectFromUrl = () => /^#\/project\/(\w+)$/.exec(location.hash)?.[1] ?? null;

export function App() {
  const [projectId, setProjectId] = useState(projectFromUrl);
  const [pinNeeded, setPinNeeded] = useState(false);

  useEffect(() => {
    const onHash = () => setProjectId(projectFromUrl());
    const onPin = () => setPinNeeded(true);
    window.addEventListener("hashchange", onHash);
    window.addEventListener(PIN_NEEDED, onPin);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener(PIN_NEEDED, onPin);
    };
  }, []);

  if (pinNeeded) return <PinScreen onDone={() => setPinNeeded(false)} />;
  return projectId ? <Workspace key={projectId} projectId={projectId} /> : <Home />;
}

function PinScreen({ onDone }: { onDone: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await api.pair(pin);
      onDone();
    } catch (e) {
      setError(messageOf(e));
    }
  }

  return (
    <main className="pin">
      <h1>Connect this device</h1>
      <form onSubmit={submit}>
        <label htmlFor="pin">Enter the PIN shown on your computer.</label>
        <input
          id="pin"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
        />
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary" disabled={pin.length !== 6}>Connect</button>
      </form>
    </main>
  );
}
