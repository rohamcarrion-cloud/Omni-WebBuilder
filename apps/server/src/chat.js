import { snapshot } from "./git.js";
import { runIntelligenceChat } from "./intelligence/index.js";

export async function runChat(project, messages) {
  snapshot(project.dir, "Before chat edit");
  const result = await runIntelligenceChat(project, messages);
  snapshot(project.dir, "Chat edit");
  return result;
}
