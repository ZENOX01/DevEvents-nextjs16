/**
 * Central export point for all Mongoose models.
 * Import from here instead of individual model files to keep imports tidy:
 *
 *   import { Event, Booking } from "@/database";
 */

export { default as Event } from "./event.model";
export { default as Booking } from "./booking.model";
