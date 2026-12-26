import { cpSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const sharedWeb = resolve(root, "templates/_shared/web");

const templates = [
  {
    id: "portfolio",
    manifest: {
      name: "Atelier Portfolio",
      summary: "Editorial portfolio for a designer or researcher.",
      category: "Portfolio",
      database: "none",
    },
  },
  {
    id: "business",
    manifest: {
      name: "Northline Studio",
      summary: "Calm business site with services, proof, and contact.",
      category: "Business",
      database: "none",
    },
  },
  {
    id: "landing",
    manifest: {
      name: "Signal Landing",
      summary: "Product landing page with a clear offer and waitlist.",
      category: "Landing",
      database: "none",
    },
  },
  {
    id: "directory",
    manifest: {
      name: "Harbor Directory",
      summary: "Local directory backed by SQLite or MySQL.",
      category: "Directory",
      database: "sqlite",
      schema: {
        collections: [
          {
            name: "listings",
            label: "Listings",
            fields: [
              { name: "title", type: "text", required: true },
              { name: "category", type: "text" },
              { name: "city", type: "text" },
              { name: "blurb", type: "text" },
            ],
          },
        ],
      },
      seed: [
        { title: "Cedar & Rye", category: "Cafe", city: "Kingston", blurb: "Slow coffee and rye pastry." },
        { title: "North Dock Books", category: "Shop", city: "Kingston", blurb: "Used books facing the water." },
        { title: "Field Radio", category: "Studio", city: "Rhinebeck", blurb: "Community recording rooms." },
      ],
    },
  },
  {
    id: "dashboard",
    manifest: {
      name: "Pulse Dashboard",
      summary: "Operations dashboard with live collection counts.",
      category: "App",
      database: "sqlite",
      schema: {
        collections: [
          {
            name: "metrics",
            label: "Metrics",
            fields: [
              { name: "label", type: "text", required: true },
              { name: "value", type: "text", required: true },
              { name: "note", type: "text" },
            ],
          },
        ],
      },
      seed: [
        { label: "Open projects", value: "12", note: "Three waiting on review" },
        { label: "This week", value: "48h", note: "Studio time logged" },
        { label: "Inbox", value: "5", note: "Needs a reply today" },
      ],
    },
  },
  {
    id: "members",
    manifest: {
      name: "Member Desk",
      summary: "Signed-in workspace with notes stored in the project database.",
      category: "App",
      database: "sqlite",
      auth: true,
      schema: {
        collections: [
          {
            name: "notes",
            label: "Notes",
            fields: [
              { name: "title", type: "text", required: true },
              { name: "body", type: "text" },
            ],
          },
        ],
      },
      seed: [{ title: "Welcome", body: "This note lives in your project database." }],
    },
  },
];

for (const template of templates) {
  const dir = resolve(root, "templates", template.id);
  mkdirSync(resolve(dir, "web"), { recursive: true });
  cpSync(sharedWeb, resolve(dir, "web"), { recursive: true });
  writeFileSync(resolve(dir, "omni.json"), `${JSON.stringify(template.manifest, null, 2)}\n`);
  if (!existsSync(resolve(dir, "web/src/App.jsx"))) {
    writeFileSync(resolve(dir, "web/src/App.jsx"), "export default function App(){return null}\n");
  }
}

console.log(`Scaffolded ${templates.length} templates`);
