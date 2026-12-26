import content from "./content.json";

export default function App() {
  return (
    <div className="page">
      <header data-omni="brand">{content.brand}</header>
      <main>
        <h1 data-omni="headline">{content.headline}</h1>
        <p data-omni="lede">{content.lede}</p>
        <form>
          <input placeholder="Email" />
          <button type="button" data-omni="cta">{content.cta}</button>
        </form>
        <p className="proof" data-omni="proof">{content.proof}</p>
      </main>
    </div>
  );
}
