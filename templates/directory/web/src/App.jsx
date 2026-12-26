import { useEffect, useState } from "react";
import content from "./content.json";

const api = import.meta.env.VITE_OMNI_API;

export default function App() {
  const [listings, setListings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!api) {
      setError("Project API is not running.");
      return;
    }
    fetch(`${api}/api/collections/listings`)
      .then((response) => response.json())
      .then((payload) => setListings(payload.records || []))
      .catch(() => setError("Could not load listings."));
  }, []);

  return (
    <div className="page">
      <p data-omni="brand">{content.brand}</p>
      <h1 data-omni="headline">{content.headline}</h1>
      <p data-omni="lede">{content.lede}</p>
      {error ? <p>{error}</p> : null}
      <section>
        {listings.map((listing) => (
          <article key={listing.id}>
            <h2>{listing.title}</h2>
            <p>{listing.category} · {listing.city}</p>
            <p>{listing.blurb}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
