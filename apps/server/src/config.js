export const config = {
  port: Number(process.env.OMNI_PORT || 8787),
  studioOrigin: process.env.OMNI_STUDIO_ORIGIN || "http://127.0.0.1:5174",
  intelligence: process.env.OMNI_INTELLIGENCE || "codex",
  mysql: {
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3307),
    user: process.env.MYSQL_USER || "omni",
    password: process.env.MYSQL_PASSWORD || "omni",
  },
};
