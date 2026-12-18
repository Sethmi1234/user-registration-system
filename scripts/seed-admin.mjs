import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;

    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const mongoUri = process.env.MONGODB_URI?.trim();
if (!mongoUri) {
  console.error("Error: MONGODB_URI is not set in .env.local or environment.");
  process.exit(1);
}

const userSchema = new mongoose.Schema(
  {
    fullName: String,
    email: { type: String, unique: true, lowercase: true, trim: true },
    passwordHash: String,
    role: { type: String, default: "staff" },
    permissionGroupIds: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    permissionOverrides: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, unique: true, trim: true },
    description: String,
    permissions: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

const User = mongoose.models.User ?? mongoose.model("User", userSchema);
const PermissionGroup =
  mongoose.models.PermissionGroup ??
  mongoose.model("PermissionGroup", groupSchema);

const DEFAULT_GROUPS = [
  {
    name: "Report Contributors",
    description: "Can view, create, and edit operational reports.",
    permissions: {
      dashboard: { view: true, create: false, edit: false, delete: false },
      users: { view: false, create: false, edit: false, delete: false },
      reports: { view: true, create: true, edit: true, delete: false },
      settings: { view: false, create: false, edit: false, delete: false },
      permissions: { view: false, create: false, edit: false, delete: false },
    },
  },
  {
    name: "User Managers",
    description: "Can view, create, and edit staff accounts on the Users page.",
    permissions: {
      dashboard: { view: true, create: false, edit: false, delete: false },
      users: { view: true, create: true, edit: true, delete: false },
      reports: { view: false, create: false, edit: false, delete: false },
      settings: { view: false, create: false, edit: false, delete: false },
      permissions: { view: false, create: false, edit: false, delete: false },
    },
  },
];

async function main() {
  const args = process.argv.slice(2);
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });

  if (args[0] === "promote") {
    const email = args[1]?.trim().toLowerCase();
    if (!email) {
      console.error("Usage: npm run seed:admin -- promote <email>");
      process.exit(1);
    }

    const updated = await User.findOneAndUpdate(
      { email },
      { $set: { role: "admin" } },
      { new: true }
    );

    if (!updated) {
      console.error(`No user found with email: ${email}`);
      process.exit(1);
    }

    console.log(`Promoted ${updated.fullName} (${updated.email}) to Admin.`);
    return;
  }

  // Seed default Permission Groups if missing
  for (const group of DEFAULT_GROUPS) {
    const existingGroup = await PermissionGroup.findOne({ name: group.name });
    if (!existingGroup) {
      await PermissionGroup.create(group);
      console.log(`Created sample Permission Group: "${group.name}"`);
    }
  }

  // Create default Admin account if no admin exists yet
  const existingAdmin = await User.findOne({ role: "admin" });
  if (existingAdmin) {
    console.log(`Admin account already exists: ${existingAdmin.email}`);
    return;
  }

  const adminEmail = (
    process.env.ADMIN_EMAIL || "admin@authportal.local"
  ).toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@1234";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await User.findOneAndUpdate(
    { email: adminEmail },
    {
      $setOnInsert: {
        fullName: "System Administrator",
        email: adminEmail,
        passwordHash,
        permissionGroupIds: [],
        permissionOverrides: {},
      },
      $set: { role: "admin" },
    },
    { upsert: true, new: true }
  );

  console.log("Seeded Admin account:");
  console.log(`  Email:    ${adminEmail}`);
  console.log(`  Password: ${adminPassword}`);
  console.log("Tip: Change this password or promote your own account via:");
  console.log("  npm run seed:admin -- promote <your-email>");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
