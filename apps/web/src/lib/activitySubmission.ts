import { createHash, randomUUID } from "node:crypto";

export function activityRecordId(
  activity: string,
  userId: string,
  childId: string,
  requestId: string | null,
): string | null {
  if (
    requestId !== null &&
    !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(requestId)
  ) {
    return null;
  }

  const digest = createHash("sha256")
    .update(
      JSON.stringify([
        userId,
        childId,
        requestId?.toLowerCase() ?? randomUUID(),
      ]),
    )
    .digest("hex");

  return `${activity}-${digest}`;
}
