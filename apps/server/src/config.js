export const config = {
  port: Number(process.env.OMNI_PORT || 8787),
  studioOrigin: process.env.OMNI_STUDIO_ORIGIN || "http://127.0.0.1:5174",
  openaiKey: process.env.OPENAI_API_KEY || "",
  openaiBaseUrl: (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, ""),
  openaiModel: process.env.OPENAI_MODEL || "gpt-4.1",
  mysql: {
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3307),
    user: process.env.MYSQL_USER || "omni",
    password: process.env.MYSQL_PASSWORD || "omni",
  },
};
