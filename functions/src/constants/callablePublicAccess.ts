/**
 * Callables usadas pelo app web (incl. anônimos na agenda pública).
 *
 * Gen2: sem `invoker: "public"`, o Cloud Run bloqueia a preflight OPTIONS e o
 * navegador acusa CORS (falta Access-Control-Allow-Origin).
 *
 * `cors` explícito cobre localhost (Vite) e hosting Firebase do projeto.
 */
export const WEB_APP_CALLABLE_CORS: string[] = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'https://etna-agendamento-medico.web.app',
  'https://etna-agendamento-medico.firebaseapp.com',
];

export const publicWebCallableOptions = {
  cors: WEB_APP_CALLABLE_CORS,
  invoker: 'public' as const,
  maxInstances: 10,
};
