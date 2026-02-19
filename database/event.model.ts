import mongoose, { Schema, Document, Model } from "mongoose";

/** Shape of a single Event document in MongoDB. */
export interface IEvent extends Document {
  title: string;
  slug: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string;
  time: string;
  mode: string;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const EventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: [true, "Title is required"], trim: true },

    // Slug is auto-generated from title in the pre-save hook; unique index enforced below.
    slug: { type: String, unique: true, trim: true },

    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    overview: {
      type: String,
      required: [true, "Overview is required"],
      trim: true,
    },
    image: { type: String, required: [true, "Image URL is required"], trim: true },
    venue: { type: String, required: [true, "Venue is required"], trim: true },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },
    date: { type: String, required: [true, "Date is required"] },
    time: { type: String, required: [true, "Time is required"] },
    mode: {
      type: String,
      required: [true, "Mode is required"],
      enum: {
        values: ["online", "offline", "hybrid"],
        message: "Mode must be one of: online, offline, hybrid",
      },
    },
    audience: {
      type: String,
      required: [true, "Audience is required"],
      trim: true,
    },
    agenda: {
      type: [String],
      required: [true, "Agenda is required"],
      validate: {
        validator: (v: string[]) => v.length > 0,
        message: "Agenda must contain at least one item",
      },
    },
    organizer: {
      type: String,
      required: [true, "Organizer is required"],
      trim: true,
    },
    tags: {
      type: [String],
      required: [true, "Tags are required"],
      validate: {
        validator: (v: string[]) => v.length > 0,
        message: "Tags must contain at least one item",
      },
    },
  },
  {
    // Automatically manages `createdAt` and `updatedAt` fields.
    timestamps: true,
  }
);

/**
 * Pre-save hook: handles slug generation, date normalisation, and time formatting.
 * In Mongoose 9, pre("save") uses PreSaveMiddlewareFunction — errors are signalled
 * by throwing rather than calling next(err).
 *
 * - Slug: only regenerated when `title` is new or has changed, keeping existing
 *   URLs stable. Converts the title to lowercase, strips non-alphanumeric chars,
 *   and replaces spaces with hyphens.
 *
 * - Date: parsed and stored as an ISO 8601 date string (YYYY-MM-DD) so the
 *   format is consistent regardless of what the caller provides.
 *
 * - Time: trimmed and normalised to uppercase (e.g. "10:00 am PDT" → "10:00 AM PDT").
 */
EventSchema.pre<IEvent>("save", function () {
  // --- Slug generation ---
  if (this.isNew || this.isModified("title")) {
    this.slug = this.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "") // remove special characters
      .replace(/\s+/g, "-")          // collapse whitespace into hyphens
      .replace(/-+/g, "-");          // collapse consecutive hyphens
  }

  // --- Date normalisation ---
  if (this.isNew || this.isModified("date")) {
    const parsed = new Date(this.date);
    if (isNaN(parsed.getTime())) {
      // Throw to abort the save; Mongoose catches this and rejects the save promise.
      throw new Error(`Invalid date value: "${this.date}"`);
    }
    // Store as YYYY-MM-DD for a locale-independent, sortable format.
    this.date = parsed.toISOString().split("T")[0];
  }

  // --- Time normalisation ---
  if (this.isNew || this.isModified("time")) {
    this.time = this.time.trim().toUpperCase();
  }
});

// Explicit unique index on slug (complements the schema-level `unique: true`).
EventSchema.index({ slug: 1 }, { unique: true });

/**
 * Guard against model re-registration during Next.js hot reloads:
 * reuse the existing compiled model if it already exists in the registry.
 */
const Event: Model<IEvent> =
  mongoose.models.Event ?? mongoose.model<IEvent>("Event", EventSchema);

export default Event;
