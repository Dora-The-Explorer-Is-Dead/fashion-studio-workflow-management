/**
 * Sample data shaped EXACTLY like the API response.
 *
 * Live replacement:
 *   wearersApi.list()                    GET /api/wearers               -> data.wearers (WRAPPED)
 *   wearersApi.get(wearerId)             GET /api/wearers/:id           -> data.wearer
 *   wearersApi.measurements(wearerId)    GET /api/wearers/:id/measurements -> data.measurements
 *
 * A wearer is a person garments are made for. In the schema a wearer has NO
 * link to a customer: one customer can order for several wearers.
 */
import type { Measurement, Wearer } from "@/services/types"

/**
 * EXTRA FIELDS, NOT RETURNED BY THE API: measurementCount, latestMeasurementDate.
 * GET /wearers returns only wearerId, fullName and notes. To keep these columns
 * the backend needs a COUNT / MAX(measurement_date) join on the list query;
 * otherwise drop them (one measurements request per row does not scale).
 */
export type WearerRow = Wearer & { measurementCount: number; latestMeasurementDate: string | null }

export const wearers: WearerRow[] = [
  {
    wearerId: 1,
    fullName: "Ayesha Ahmed",
    notes: "Preferred loose fit",
    measurementCount: 2,
    latestMeasurementDate: "2026-12-05",
  },
  {
    wearerId: 2,
    fullName: "Sara Ahmed",
    notes: null,
    measurementCount: 1,
    latestMeasurementDate: "2026-12-04",
  },
]

/**
 * Body measurements for wearer 1, newest first (the API's order).
 * The schema does not define a unit; these sample values imply inches.
 */
export const measurements: Measurement[] = [
  {
    measurementId: 2,
    wearerId: 1,
    measurementDate: "2026-12-05",
    chest: 36,
    waist: 30,
    hip: 38,
    shoulder: 14,
    sleeveLength: 22,
    shirtLength: 48,
    notes: null,
  },
  {
    measurementId: 1,
    wearerId: 1,
    measurementDate: "2026-11-01",
    chest: 35,
    waist: 29,
    hip: 37,
    shoulder: 14,
    sleeveLength: 22,
    shirtLength: 47,
    notes: null,
  },
]
