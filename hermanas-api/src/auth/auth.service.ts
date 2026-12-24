import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare } from 'bcryptjs';
import { createHash } from 'crypto';
import { Limitador } from '../common/limitador';

// Huella corta del hash de la contraseña actual. Viaja en el token y el guard la compara:
// al cambiar ADMIN_PASSWORD_HASH cambia la huella y se cierran todas las sesiones abiertas.
export function huellaClave(hash: string | undefined) {
  return createHash('sha256').update(hash ?? '').digest('hex').slice(0, 16);
}

// Un solo usuario (la vendedora). Sus datos viven en variables de entorno:
//   ADMIN_USUARIO        nombre de usuario
//   ADMIN_PASSWORD_HASH  la contraseña hasheada con bcrypt (npm run hash -- "clave")
// Nunca se guarda la contraseña en texto plano: solo el hash, que no se puede revertir.
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  // Contra robots que prueban claves: 10 intentos fallidos cada 15 minutos por IP.
  private readonly limite = new Limitador(
    10,
    15 * 60 * 1000,
    'Demasiados intentos. Esperá 15 minutos y probá de nuevo.',
  );

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(usuario: string, password: string, ip: string) {
    const usuarioOk = this.config.get<string>('ADMIN_USUARIO');
    const hash = this.config.get<string>('ADMIN_PASSWORD_HASH');
    if (!usuarioOk || !hash) {
      this.logger.error('Faltan ADMIN_USUARIO o ADMIN_PASSWORD_HASH en el entorno.');
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }

    // Se anota ANTES de comparar: si llegan muchos intentos juntos, no se cuela ninguno.
    this.limite.intentar(ip);

    // Comparo la contraseña SIEMPRE, aunque el usuario esté mal, para que la respuesta
    // tarde lo mismo y no se pueda adivinar si el usuario existe midiendo el tiempo.
    const passwordOk = await compare(password, hash);
    if (usuario.trim().toLowerCase() !== usuarioOk.toLowerCase() || !passwordOk) {
      // Mismo mensaje para los dos casos, por la misma razón.
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }

    this.limite.olvidar(ip); // entró bien: los fallidos anteriores no cuentan más

    // El token lleva adentro el usuario ("sub"), la huella de la contraseña ("clave")
    // y vence según JWT_EXPIRA (7d).
    const token = await this.jwtService.signAsync({ sub: usuarioOk, clave: huellaClave(hash) });
    const { exp } = this.jwtService.decode<{ exp: number }>(token);
    return { token, usuario: usuarioOk, expira: new Date(exp * 1000) };
  }
}
