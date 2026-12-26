import { useEffect, useState } from "react";
import content from "./content.json";

const api = import.meta.env.VITE_OMNI_API;

export default function App() {
  const [metrics, setMetrics] = useState([]);

  useEffect(() => {
    if (!api) return;
    fetch(`${api}/api/collections/metrics`)
      .then((response) => response.json())
      .then((payload) => setMetrics(payload.records || []));
  }, []);

  return (
    <div className="page">
      <p data-omni="brand">{content.brand}</p>
      <h1 data-omni="headline">{content.headline}</h1>
      <section>
        {metrics.map((metric) => (
          <article key={metric.id}>
            <p>{metric.label}</p>
            <strong>{metric.value}</strong>
            <span>{metric.note}</span>
          </article>
        ))}
      </section>
    </div>
  );
}
