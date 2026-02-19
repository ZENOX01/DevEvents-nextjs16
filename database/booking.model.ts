import mongoose, { Schema, Document, Model, Types } from "mongoose";

/** Shape of a single Booking document in MongoDB. */
export interface IBooking extends Document {
  eventId: Types.ObjectId;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Simple regex for RFC 5322-compliant email validation. */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BookingSchema = new Schema<IBooking>(
  {
    // Reference to the Event collection; indexed for fast lookups by event.
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: [true, "eventId is required"],
      index: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      validate: {
        validator: (v: string) => EMAIL_REGEX.test(v),
        message: "Email address is not valid",
      },
    },
  },
  {
    // Automatically manages `createdAt` and `updatedAt` fields.
    timestamps: true,
  }
);

/**
 * Pre-save hook: verifies that the referenced Event actually exists before
 * persisting the booking. In Mongoose 9, pre("save") uses PreSaveMiddlewareFunction —
 * errors are signalled by throwing rather than calling next(err).
 */
BookingSchema.pre<IBooking>("save", async function () {
  if (this.isNew || this.isModified("eventId")) {
    // Dynamic lookup avoids a circular-dependency issue between the two models.
    const Event = mongoose.model("Event");
    const eventExists = await Event.exists({ _id: this.eventId });

    if (!eventExists) {
      // Throw to abort the save; Mongoose catches this and rejects the save promise.
      throw new Error(
        `Event with id "${this.eventId.toString()}" does not exist`
      );
    }
  }
});

/**
 * Guard against model re-registration during Next.js hot reloads:
 * reuse the existing compiled model if it already exists in the registry.
 */
const Booking: Model<IBooking> =
  mongoose.models.Booking ??
  mongoose.model<IBooking>("Booking", BookingSchema);

export default Booking;
