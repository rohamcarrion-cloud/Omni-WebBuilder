import { useEffect, useState } from "react";
import content from "./content.json";

const api = import.meta.env.VITE_OMNI_API;

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("omni-token") || "");
  const [notes, setNotes] = useState([]);
  const [error, setError] = useState("");

  async function loadNotes(nextToken = token) {
    const response = await fetch(`${api}/api/collections/notes`, {
      headers: nextToken ? { Authorization: `Bearer ${nextToken}` } : {},
    });
    const payload = await response.json();
    setNotes(payload.records || []);
  }

  useEffect(() => {
    if (token && api) loadNotes();
  }, [token]);

  async function submit(path) {
    setError("");
    const response = await fetch(`${api}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name: email }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.error || "Could not continue");
      return;
    }
    localStorage.setItem("omni-token", payload.token);
    setToken(payload.token);
  }

  if (!token) {
    return (
      <div className="page narrow">
        <p data-omni="brand">{content.brand}</p>
        <h1 data-omni="headline">{content.headline}</h1>
        <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" />
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" />
        <div className="row">
          <button onClick={() => submit("/api/auth/register")}>Create account</button>
          <button onClick={() => submit("/api/auth/login")}>Sign in</button>
        </div>
        {error ? <p>{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="page">
      <p data-omni="brand">{content.brand}</p>
      <h1 data-omni="headline">{content.headline}</h1>
      {notes.map((note) => (
        <article key={note.id}>
          <h2>{note.title}</h2>
          <p>{note.body}</p>
        </article>
      ))}
    </div>
  );
}
