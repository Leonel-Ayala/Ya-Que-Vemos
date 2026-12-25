import { mapSupabaseAuthError, validateAuthCredentials } from '../authRules';

describe('authRules', () => {
  it('validates sign-in and sign-up credentials', () => {
    expect(
      validateAuthCredentials({
        email: '  Leonel@Example.CL ',
        password: 'password123',
        mode: 'signin',
      })
    ).toEqual({
      ok: true,
      value: {
        email: 'leonel@example.cl',
        password: 'password123',
        displayName: null,
      },
    });

    expect(
      validateAuthCredentials({
        email: 'user@example.com',
        password: 'secret',
        displayName: '  Fran  ',
        mode: 'signup',
      })
    ).toEqual({
      ok: true,
      value: {
        email: 'user@example.com',
        password: 'secret',
        displayName: 'Fran',
      },
    });
  });

  it('rejects empty/invalid email, short password, and overly long display name', () => {
    expect(
      validateAuthCredentials({ email: '', password: 'password123', mode: 'signin' }).ok
    ).toBe(false);
    expect(
      validateAuthCredentials({
        email: 'correo-invalido',
        password: 'password123',
        mode: 'signin',
      }).ok
    ).toBe(false);
    expect(
      validateAuthCredentials({
        email: 'ok@example.com',
        password: '123',
        mode: 'signup',
      }).ok
    ).toBe(false);
    expect(
      validateAuthCredentials({
        email: 'ok@example.com',
        password: 'password123',
        displayName: 'a'.repeat(61),
        mode: 'signup',
      }).ok
    ).toBe(false);
  });

  it('maps common Supabase auth error messages to Spanish', () => {
    expect(mapSupabaseAuthError('Invalid login credentials')).toBe(
      'Correo o contraseña incorrectos.'
    );
    expect(mapSupabaseAuthError('User already registered')).toBe(
      'Ya existe una cuenta con ese correo. Prueba iniciar sesión.'
    );
    expect(mapSupabaseAuthError('Email not confirmed')).toBe(
      'Debes confirmar tu correo antes de iniciar sesión.'
    );
    expect(mapSupabaseAuthError('Failed to fetch')).toContain('conectar con el servidor');
    expect(mapSupabaseAuthError(null)).toBe('Ocurrió un error al autenticar tu cuenta.');
  });
});
