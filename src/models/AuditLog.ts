import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IAuditLog extends Document {
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityLabel: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    actorName: { type: String, required: true },
    actorEmail: { type: String, default: "" },
    actorRole: { type: String, default: "admin" },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityLabel: { type: String, default: "" },
  },
  { timestamps: true }
);

export const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog || mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
