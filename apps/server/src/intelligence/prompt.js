export function lastUserPrompt(messages) {
  return [...messages].reverse().find((message) => message.role === "user")?.content || "";
}

export function buildProjectPrompt(project, messages) {
  return [
    "You are editing an Omni WebBuilder project.",
    "Change the project files directly.",
    "Do not invent Hostinger, PocketBase, or /hcgi/platform URLs.",
    "Keep omni.json accurate.",
    "Visual-edit copy lives in web/src/content.json.",
    `Project: ${project.name}`,
    `Template: ${project.template}`,
    `Database: ${project.database}`,
    "",
    "Conversation:",
    ...messages.map((message) => `${message.role}: ${message.content}`),
    "",
    `Latest request: ${lastUserPrompt(messages)}`,
  ].join("\n");
}

export function buildPlanPrompt(project, messages) {
  return [
    "You are planning work for an Omni WebBuilder project.",
    "Propose a short plan. Do not change files unless the user asked you to build.",
    "Do not invent Hostinger, PocketBase, or /hcgi/platform URLs.",
    `Project: ${project.name}`,
    `Template: ${project.template}`,
    `Database: ${project.database}`,
    "",
    "Conversation:",
    ...messages.map((message) => `${message.role}: ${message.content}`),
    "",
    `Latest request: ${lastUserPrompt(messages)}`,
  ].join("\n");
}
