export type AuthMode = 'signin' | 'signup';

export interface ValidatedAuthCredentials {
  email: string;
  password: string;
  displayName: string | null;
}

export type AuthValidationResult =
  | { ok: true; value: ValidatedAuthCredentials }
  | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 6;
export const MAX_DISPLAY_NAME_LENGTH = 60;

export function validateAuthCredentials(input: {
  email: string;
  password: string;
  displayName?: string;
  mode: AuthMode;
}): AuthValidationResult {
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  const rawName = (input.displayName ?? '').trim();

  if (!email) {
    return { ok: false, error: 'Ingresa tu correo electrónico.' };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, error: 'Ingresa un correo electrónico válido.' };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }
  if (input.mode === 'signup' && rawName.length > MAX_DISPLAY_NAME_LENGTH) {
    return {
      ok: false,
      error: `El nombre no puede superar ${MAX_DISPLAY_NAME_LENGTH} caracteres.`,
    };
  }

  return {
    ok: true,
    value: {
      email,
      password,
      displayName: input.mode === 'signup' && rawName.length > 0 ? rawName : null,
    },
  };
}

export function mapSupabaseAuthError(message: string | null | undefined): string {
  const normalized = (message ?? '').toLowerCase();
  if (normalized.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (normalized.includes('user already registered')) {
    return 'Ya existe una cuenta con ese correo. Prueba iniciar sesión.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Debes confirmar tu correo antes de iniciar sesión.';
  }
  if (normalized.includes('password should be at least')) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  if (normalized.includes('rate limit') || normalized.includes('too many requests')) {
    return 'Demasiados intentos. Espera un momento antes de volver a intentar.';
  }
  if (
    normalized.includes('network') ||
    normalized.includes('failed to fetch') ||
    normalized.includes('fetch failed')
  ) {
    return 'No pudimos conectar con el servidor. Revisa tu conexión a internet.';
  }
  return message?.trim() || 'Ocurrió un error al autenticar tu cuenta.';
}
