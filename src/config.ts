/**
 * Configurazione letta dalle variabili d'ambiente Vite (vedi .env.example).
 * L'oggetto e' mutabile per poterlo modificare nei test.
 */
export const config: {
  cognitoDomain: string
  cognitoClientId: string
  redirectUri: string
  sandboxUser: string | undefined
} = {
  cognitoDomain: import.meta.env.VITE_COGNITO_DOMAIN ?? '',
  cognitoClientId: import.meta.env.VITE_COGNITO_CLIENT_ID ?? '',
  redirectUri: import.meta.env.VITE_REDIRECT_URI ?? `${window.location.origin}/callback`,
  // Login simulato: SOLO per la sandbox di Claude, insieme al backend avviato col profilo "sandbox"
  sandboxUser: import.meta.env.VITE_SANDBOX_USER || undefined,
}
