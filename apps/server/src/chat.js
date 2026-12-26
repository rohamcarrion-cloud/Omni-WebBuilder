import { listFiles, readProjectFile, writeProjectFile } from "./files.js";
import { snapshot } from "./git.js";
import { openProjectDb } from "./db/index.js";
import { config } from "./config.js";

const TOOLS = [
  {
    type: "function",
    function: {
      name: "list_files",
      description: "List project files",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "read_file",
      description: "Read a project file",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "write_file",
      description: "Write a project file",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string" },
          contents: { type: "string" },
        },
        required: ["path", "contents"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_records",
      description: "List records in a data collection",
      parameters: {
        type: "object",
        properties: { collection: { type: "string" } },
        required: ["collection"],
      },
    },
  },
];

function flatten(nodes, acc = []) {
  for (const node of nodes) {
    if (node.type === "file") acc.push(node.path);
    if (node.children) flatten(node.children, acc);
  }
  return acc;
}

async function runTool(project, name, args) {
  if (name === "list_files") {
    return flatten(listFiles(project.dir)).join("\n");
  }
  if (name === "read_file") {
    return readProjectFile(project.dir, args.path);
  }
  if (name === "write_file") {
    writeProjectFile(project.dir, args.path, args.contents);
    return `Wrote ${args.path}`;
  }
  if (name === "list_records") {
    const db = await openProjectDb(project);
    if (!db) return "This project has no database";
    return JSON.stringify(await db.listRecords(args.collection), null, 2);
  }
  throw new Error(`Unknown tool ${name}`);
}

export async function runChat(project, messages) {
  if (!config.openaiKey) {
    const error = new Error(
      "Built-in chat needs OPENAI_API_KEY in .env. Codex can still edit this project's files.",
    );
    error.status = 400;
    throw error;
  }

  snapshot(project.dir, "Before chat edit");

  const system = {
    role: "system",
    content: [
      "You are Omni WebBuilder, a local website and web-app studio.",
      "Edit the current project by reading and writing files.",
      "Keep the design original and polished.",
      "Do not invent vendor URLs or PocketBase paths.",
      "If the project has a database, keep using its existing API.",
      `Project: ${project.name}`,
      `Template: ${project.template}`,
      `Database: ${project.database}`,
    ].join("\n"),
  };

  const history = [system, ...messages];
  for (let step = 0; step < 8; step += 1) {
    const response = await fetch(`${config.openaiBaseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.openaiModel,
        messages: history,
        tools: TOOLS,
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error?.message || "Chat request failed");
    }
    const choice = payload.choices?.[0]?.message;
    if (!choice) throw new Error("Empty chat response");
    history.push(choice);
    if (!choice.tool_calls?.length) {
      snapshot(project.dir, "Chat edit");
      return { reply: choice.content || "Updated the project.", messages: history.slice(1) };
    }
    for (const call of choice.tool_calls) {
      const args = JSON.parse(call.function.arguments || "{}");
      let result;
      try {
        result = await runTool(project, call.function.name, args);
      } catch (error) {
        result = `Error: ${error.message}`;
      }
      history.push({
        role: "tool",
        tool_call_id: call.id,
        content: String(result).slice(0, 20000),
      });
    }
  }
  snapshot(project.dir, "Chat edit");
  return { reply: "Stopped after several edit steps. Review the preview.", messages: history.slice(1) };
}
