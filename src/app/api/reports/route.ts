import { noStoreJson } from "@/lib/admin-serializers";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/authorization";
import { connectToDatabase } from "@/lib/db";
import { reportSchema } from "@/lib/validations/permissions";
import Report from "@/models/Report";

/** GET /api/reports — Lists reports (requires `reports:view`). */
export async function GET() {
  const auth = await requireApiPermission("reports", "view");
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();
    const reports = await Report.find().sort({ createdAt: -1 }).lean();

    return noStoreJson({
      reports: reports.map((report) => ({
        id: report._id.toString(),
        title: report.title,
        summary: report.summary,
        status: report.status,
        createdByName: report.createdByName,
        createdAt: new Date(report.createdAt).toISOString(),
        updatedAt: new Date(report.updatedAt).toISOString(),
      })),
    });
  } catch (error) {
    return handleApiError(
      "reports:get",
      error,
      "Unable to load reports right now."
    );
  }
}

/** POST /api/reports — Creates a report (requires `reports:create`). */
export async function POST(request: Request) {
  const auth = await requireApiPermission("reports", "create");
  if (!auth.ok) return auth.response;

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = reportSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid report details."
    );
  }

  try {
    await connectToDatabase();

    const created = await Report.create({
      title: parsed.data.title,
      summary: parsed.data.summary,
      status: parsed.data.status,
      createdBy: auth.session.user.id,
      createdByName: auth.session.user.fullName,
    });

    return noStoreJson(
      {
        message: "Report created.",
        report: {
          id: created._id.toString(),
          title: created.title,
          summary: created.summary,
          status: created.status,
          createdByName: created.createdByName,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(
      "reports:post",
      error,
      "Unable to create report right now."
    );
  }
}
