import { noStoreJson } from "@/lib/admin-serializers";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/authorization";
import { connectToDatabase } from "@/lib/db";
import {
  isValidObjectId,
  updateReportSchema,
} from "@/lib/validations/permissions";
import Report from "@/models/Report";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** PATCH /api/reports/[id] — Edits an existing report (requires `reports:edit`). */
export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiPermission("reports", "edit");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return jsonError(400, "Invalid report ID.");
  }

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = updateReportSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid report update."
    );
  }

  try {
    await connectToDatabase();

    const updated = await Report.findByIdAndUpdate(
      id,
      { $set: parsed.data },
      { new: true }
    ).lean();

    if (!updated) {
      return jsonError(404, "Report not found.");
    }

    return noStoreJson({
      message: "Report updated.",
      report: {
        id: updated._id.toString(),
        title: updated.title,
        summary: updated.summary,
        status: updated.status,
        createdByName: updated.createdByName,
        createdAt: new Date(updated.createdAt).toISOString(),
        updatedAt: new Date(updated.updatedAt).toISOString(),
      },
    });
  } catch (error) {
    return handleApiError(
      "reports:patch",
      error,
      "Unable to update report right now."
    );
  }
}

/** DELETE /api/reports/[id] — Deletes a report (requires `reports:delete`). */
export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiPermission("reports", "delete");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return jsonError(400, "Invalid report ID.");
  }

  try {
    await connectToDatabase();

    const deleted = await Report.findByIdAndDelete(id).lean();
    if (!deleted) {
      return jsonError(404, "Report not found.");
    }

    return noStoreJson({ message: "Report deleted." });
  } catch (error) {
    return handleApiError(
      "reports:delete",
      error,
      "Unable to delete report right now."
    );
  }
}
