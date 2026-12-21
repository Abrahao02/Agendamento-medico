import { getFunctions } from "firebase/functions";
import app from "./config";

/**
 * Instância de Functions alinhada à região do deploy (padrão: us-central1 no cliente).
 * Defina `VITE_FIREBASE_FUNCTIONS_REGION` no .env.local se as functions forem deployadas em outra região.
 */
export function getFirebaseFunctions() {
  const region =
    typeof import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION === "string"
      ? import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION.trim()
      : "";
  if (region) {
    return getFunctions(app, region);
  }
  return getFunctions(app);
}
