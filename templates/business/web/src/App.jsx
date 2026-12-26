import content from "./content.json";

export default function App() {
  return (
    <div className="page">
      <nav data-omni="brand">{content.brand}</nav>
      <section className="hero">
        <h1 data-omni="headline">{content.headline}</h1>
        <p data-omni="lede">{content.lede}</p>
        <button data-omni="cta">{content.cta}</button>
      </section>
      <section className="grid">
        <article data-omni="service1">{content.service1}</article>
        <article data-omni="service2">{content.service2}</article>
        <article data-omni="service3">{content.service3}</article>
      </section>
    </div>
  );
}
