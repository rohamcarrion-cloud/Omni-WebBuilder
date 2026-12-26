function reservedError(name) {
  const error = new Error(
    `${name} is reserved as a later Omni planner and builder. Chat currently uses Codex signed in with ChatGPT.`,
  );
  error.status = 501;
  return error;
}

export function createReservedProvider({ id, name, summary, auth }) {
  return {
    id,
    name,
    summary,
    implemented: false,
    roles: ["planner", "builder"],
    auth,
    getStatus() {
      return {
        id,
        name,
        summary,
        implemented: false,
        ready: false,
        loggedIn: false,
        method: "reserved",
        detail: `${name} is reserved for a later planner and builder. Omni chat currently uses Codex with your ChatGPT plan.`,
        auth,
      };
    },
    async startLogin() {
      throw reservedError(name);
    },
    async runChat() {
      throw reservedError(name);
    },
    async plan() {
      throw reservedError(name);
    },
  };
}
