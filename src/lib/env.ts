export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}

export function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new ConfigurationError(
      "MONGODB_URI is not configured. Add it to .env.local to connect to MongoDB Atlas."
    );
  }

  if (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://")) {
    throw new ConfigurationError(
      "MONGODB_URI must start with mongodb:// or mongodb+srv://."
    );
  }

  return uri;
}

export function getSessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET?.trim();

  if (!secret || secret.length < 32) {
    throw new ConfigurationError(
      "SESSION_SECRET must be set and at least 32 characters long."
    );
  }

  return new TextEncoder().encode(secret);
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}
