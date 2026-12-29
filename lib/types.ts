export const STATUSES = ["pending", "accepted", "completed", "cancelled"] as const;
export type Status = (typeof STATUSES)[number];
export type Role = "admin" | "viewer";
export interface User { name: string; role: Role }
export interface Point { lat: number; lng: number }
export interface ServiceRequest {
  id: string; customer: string; providerId: string | null; status: Status;
  pickup: Point; destination: Point; createdAt: string; updatedAt: string; seq: number;
}
export interface Provider extends Point { id: string; name: string; status: "available" | "busy" | "offline"; updatedAt: string; seq: number }
export type LiveEvent = { eventId: string; seq: number; at: string } & (
  | { type: "request"; entityId: string; changes: Pick<ServiceRequest, "status"> }
  | { type: "provider"; entityId: string; changes: Point }
);
export interface RequestPage { items: ServiceRequest[]; total: number; page: number; pageSize: number; counts: Record<Status, number> }
