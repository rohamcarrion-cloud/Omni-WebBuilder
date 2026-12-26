import content from "./content.json";

export default function App() {
  return (
    <div className="page">
      <header>
        <p data-omni="kicker">{content.kicker}</p>
        <h1 data-omni="name">{content.name}</h1>
        <p className="role" data-omni="role">{content.role}</p>
      </header>
      <p className="lede" data-omni="lede">{content.lede}</p>
      <section className="works">
        <article data-omni="work1">{content.work1}</article>
        <article data-omni="work2">{content.work2}</article>
        <article data-omni="work3">{content.work3}</article>
      </section>
      <footer data-omni="contact">{content.contact}</footer>
    </div>
  );
}
