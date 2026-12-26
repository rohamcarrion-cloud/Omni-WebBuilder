export const FIELD_TYPES = ["text", "number", "boolean", "datetime", "file"];

export function normalizeSchema(schema) {
  const collections = Array.isArray(schema?.collections) ? schema.collections : [];
  return {
    collections: collections.map((collection) => ({
      name: String(collection.name || "").trim(),
      label: collection.label || collection.name,
      fields: (collection.fields || []).map((field) => ({
        name: String(field.name || "").trim(),
        type: FIELD_TYPES.includes(field.type) ? field.type : "text",
        required: Boolean(field.required),
      })),
    })).filter((collection) => collection.name),
  };
}

export function ident(name) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    throw new Error(`Invalid identifier: ${name}`);
  }
  return name;
}

export function systemCollections() {
  return [
    {
      name: "users",
      label: "Users",
      fields: [
        { name: "email", type: "text", required: true },
        { name: "password_hash", type: "text", required: true },
        { name: "name", type: "text", required: false },
      ],
    },
    {
      name: "sessions",
      label: "Sessions",
      fields: [
        { name: "user_id", type: "text", required: true },
        { name: "token", type: "text", required: true },
        { name: "expires_at", type: "datetime", required: true },
      ],
    },
    {
      name: "files",
      label: "Files",
      fields: [
        { name: "filename", type: "text", required: true },
        { name: "mime", type: "text", required: false },
        { name: "path", type: "text", required: true },
      ],
    },
  ];
}
