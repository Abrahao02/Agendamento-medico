/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import {setGlobalOptions} from "firebase-functions";

setGlobalOptions({ maxInstances: 10 });

export { createCheckoutSession } from "./stripe/createCheckoutSession";
export { stripeWebhook } from "./stripe/webhook";
export { cancelSubscription } from "./stripe/cancelSubscription";
export { reactivateSubscription } from "./stripe/reactivateSubscription";
export { validateAppointmentLimit } from "./appointments/validateAppointmentLimit";
export { createPublicAppointment } from "./appointments/createPublicAppointment";
export { getPublicScheduleAppointments } from "./appointments/getPublicScheduleAppointments";