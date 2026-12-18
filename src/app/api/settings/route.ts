import { isDuplicateKeyError, noStoreJson } from "@/lib/admin-serializers";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/authorization";
import { connectToDatabase } from "@/lib/db";
import { settingSchema } from "@/lib/validations/permissions";
import SystemSetting from "@/models/SystemSetting";

/** GET /api/settings — Lists system settings (requires `settings:view`). */
export async function GET() {
  const auth = await requireApiPermission("settings", "view");
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();
    const settings = await SystemSetting.find().sort({ key: 1 }).lean();

    return noStoreJson({
      settings: settings.map((setting) => ({
        id: setting._id.toString(),
        key: setting.key,
        value: setting.value,
        description: setting.description,
        updatedByName: setting.updatedByName,
        updatedAt: new Date(setting.updatedAt).toISOString(),
      })),
    });
  } catch (error) {
    return handleApiError(
      "settings:get",
      error,
      "Unable to load settings right now."
    );
  }
}

/** POST /api/settings — Creates a system setting (requires `settings:create`). */
export async function POST(request: Request) {
  const auth = await requireApiPermission("settings", "create");
  if (!auth.ok) return auth.response;

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = settingSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid setting details."
    );
  }

  const { key, value, description } = parsed.data;

  try {
    await connectToDatabase();

    if (await SystemSetting.exists({ key })) {
      return jsonError(409, "A setting with this key already exists.");
    }

    const created = await SystemSetting.create({
      key,
      value,
      description,
      updatedByName: auth.session.user.fullName,
    });

    return noStoreJson(
      {
        message: "Setting created.",
        setting: {
          id: created._id.toString(),
          key: created.key,
          value: created.value,
          description: created.description,
          updatedByName: created.updatedByName,
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      201
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return jsonError(409, "A setting with this key already exists.");
    }

    return handleApiError(
      "settings:post",
      error,
      "Unable to create setting right now."
    );
  }
}
