import { DatabaseError } from "pg";

/** Readable text for constraints a user can realistically hit. */
const CONSTRAINT_MESSAGES: Record<string, string> = {
  article_sku_key: "Another article already uses this SKU.",
  uq_collection_article_name:
    "This collection already has an article with that name.",
  collection_collection_name_key: "A collection with this name already exists.",
  size_chart_chart_name_key: "A size chart with this name already exists.",
  uq_single_standard_chart: "Only one chart can be the studio standard.",
  uq_chart_size_label: "This chart already has that size.",
  material_material_code_key: "Another material already uses this code.",
  production_stage_stage_name_key:
    "A production stage with this name already exists.",
  uq_app_user_email: "An account with this email already exists.",
  app_user_employee_id_key: "This employee already has an account.",
  uq_employee_daily_attendance:
    "Attendance is already recorded for this employee on this date.",
  uq_employee_compensation_start: "An agreement already starts on this date.",
  uq_employee_stage_assignment:
    "This employee is already assigned to this stage.",
  uq_assignment_open_session:
    "This assignment already has an open work session.",
  dress_measurement_pkey:
    "Garment measurements are already recorded for this dress.",
  fk_dress_measurement:
    "The measurement record does not belong to this wearer.",
  chk_dress_standard_size: "Standard sizing needs a size from the chart.",
  chk_assignment_compensation:
    "Piece-rate work needs an agreed payment above zero; wage work must not have one.",
  chk_attendance_presence:
    "Present needs a check-in time; other statuses cannot have times.",
  chk_attendance_times: "Check-out must be after check-in.",
  chk_stage_schedule: "The due date cannot be before the scheduled start.",
  chk_delivery_address:
    "An address is required unless the customer is collecting.",
  chk_pickup_details: "Pickups cannot have courier or dispatch details.",
  chk_inventory_supplier:
    "A supplier is required for purchases and supplier returns, and not allowed otherwise.",
  chk_inventory_dress:
    "A dress is required for consumption and production returns, and only allowed there or for wastage.",
  chk_inventory_purchase_cost: "Purchases need a unit cost.",
};

/**
 * Translate a PostgreSQL error into an HTTP status and the database's own
 * explanation. Returns null for anything that is a real server fault.
 */
export function describeDatabaseError(
  error: unknown,
): { statusCode: number; message: string } | null {
  if (!(error instanceof DatabaseError)) return null;

  const known = CONSTRAINT_MESSAGES[error.constraint ?? ""];

  switch (error.code) {
    case "P0001": // RAISE EXCEPTION in a trigger, function or procedure
      return {
        statusCode: /does not exist$/.test(error.message) ? 404 : 409,
        message: error.message,
      };
    case "23505": // unique_violation
      return {
        statusCode: 409,
        message: known ?? "This record already exists.",
      };
    case "23503": // foreign_key_violation
      return {
        statusCode: 409,
        message: error.detail?.includes("still referenced")
          ? `This record is still used by ${(error.table ?? "other").replace(/_/g, " ")} records, so it cannot be deleted.`
          : (known ?? "A linked record does not exist."),
      };
    case "23514": // check_violation
      return {
        statusCode: 400,
        message:
          known ??
          `The database rejected this value (rule ${error.constraint}).`,
      };
    case "23502": // not_null_violation
      return { statusCode: 400, message: `${error.column} is required.` };
    case "22003": // numeric_value_out_of_range
      return { statusCode: 400, message: "A number is too large to store." };
    default:
      return null;
  }
}
