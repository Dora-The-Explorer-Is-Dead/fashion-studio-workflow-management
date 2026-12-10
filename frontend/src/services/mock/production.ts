/**
 * NO ENDPOINT YET. Production has tables (production_stage,
 * dress_production_stage, production_assignment, employee_work_session),
 * view v_production_progress and procedures sp_start_production /
 * sp_complete_production_stage in the database, but no Express routes.
 * These samples use the shapes in services/types.ts, which follow the same
 * camelCase convention as the existing endpoints.
 *
 * TWO DIFFERENT "STAGE" IDS — easy to mix up:
 *   stageId       production_stage, the catalogue ("Cutting", "Stitching"...)
 *   dressStageId  dress_production_stage, ONE stage of ONE dress
 * The /production/stages/:dressStageId routes mean the second.
 */
import type { DressProgress, DressStage, ProductionAssignment, WorkSession } from "@/services/types"

/** Rows of view v_production_progress. */
export const dressProgress: DressProgress[] = [
  {
    dressId: 1,
    orderId: 1,
    dressName: "Formal dress",
    dressStatus: "in_production",
    customerId: 1,
    customerName: "Ayesha Ahmed",
    wearerName: "Ayesha Ahmed",
    requiredDate: "2026-12-25",
    totalStages: 4,
    completedStages: 2,
    pendingStages: 1,
    activeStages: 0,
    failedStages: 1,
    overdueStages: 0,
    progressPercentage: 67,
    productionHealth: "rework_required",
  },
  {
    dressId: 2,
    orderId: 1,
    dressName: "Evening dress",
    dressStatus: "pending",
    customerId: 1,
    customerName: "Ayesha Ahmed",
    wearerName: "Sara Ahmed",
    requiredDate: "2026-12-25",
    totalStages: 0,
    completedStages: 0,
    pendingStages: 0,
    activeStages: 0,
    failedStages: 0,
    overdueStages: 0,
    progressPercentage: 0,
    productionHealth: "not_scheduled",
  },
]

/**
 * EXTRA FIELD: assigneeName. Not a column of dress_production_stage; it comes
 * from joining production_assignment -> employee, which the endpoint should do.
 */
export type DressStageRow = DressStage & { assigneeName: string | null }

/**
 * Stages of dress 1. Quality Control failed (dressStageId 3), so a retry row
 * was added (4) and the failed row points to it via resolvedByStageId.
 * dueAt is a TIMESTAMPTZ (18:00 Karachi = 13:00Z).
 */
export const stages: DressStageRow[] = [
  {
    dressStageId: 1,
    dressId: 1,
    stageId: 4,
    stageName: "Cutting",
    stageStatus: "completed",
    scheduledStart: "2026-12-06T05:00:00.000Z",
    dueAt: "2026-12-07T13:00:00.000Z",
    startedAt: "2026-12-06T05:10:00.000Z",
    completedAt: "2026-12-07T11:00:00.000Z",
    resolvedByStageId: null,
    notes: null,
    assigneeName: "Ahmed Khan",
  },
  {
    dressStageId: 2,
    dressId: 1,
    stageId: 9,
    stageName: "Stitching",
    stageStatus: "completed",
    scheduledStart: "2026-12-07T05:00:00.000Z",
    dueAt: "2026-12-09T13:00:00.000Z",
    startedAt: "2026-12-07T05:00:00.000Z",
    completedAt: "2026-12-09T10:00:00.000Z",
    resolvedByStageId: null,
    notes: "Finish neckline",
    assigneeName: "Bilal Ali",
  },
  {
    dressStageId: 3,
    dressId: 1,
    stageId: 11,
    stageName: "Quality Control",
    stageStatus: "failed",
    scheduledStart: "2026-12-10T05:00:00.000Z",
    dueAt: "2026-12-10T13:00:00.000Z",
    startedAt: "2026-12-10T05:00:00.000Z",
    completedAt: null,
    resolvedByStageId: 4,
    notes: "Finishing defects",
    assigneeName: null,
  },
  {
    dressStageId: 4,
    dressId: 1,
    stageId: 11,
    stageName: "Quality Control",
    stageStatus: "pending",
    scheduledStart: "2026-12-11T05:00:00.000Z",
    dueAt: "2026-12-11T13:00:00.000Z",
    startedAt: null,
    completedAt: null,
    resolvedByStageId: null,
    notes: null,
    assigneeName: null,
  },
]

/** agreedPiecePayment is required (> 0) for piece_rate and must be null for wage. */
export const assignments: ProductionAssignment[] = [
  {
    assignmentId: 1,
    dressStageId: 2,
    employeeId: 2,
    employeeName: "Bilal Ali",
    compensationType: "piece_rate",
    agreedPiecePayment: 2500,
    assignmentStatus: "in_progress",
    assignedAt: "2026-12-07T05:00:00.000Z",
    completedAt: null,
  },
]

/** An open session has endedAt null; only one may be open per assignment. */
export const sessions: WorkSession[] = [
  { sessionId: 1, assignmentId: 1, startedAt: "2026-12-05T12:20:00.000Z", endedAt: null },
]
