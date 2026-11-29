import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../database/prisma.service';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  tv?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        (req) => req?.cookies?.access_token || null,
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_ACCESS_SECRET', 'fallback-secret'),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar_url: true,
        preferred_city: true,
        budget_tier: true,
        is_verified: true,
        bio: true,
        interests: true,
        default_budget: true,
        currency: true,
        unit_system: true,
        notify_prefs: true,
        created_at: true,
        token_version: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('User session is no longer valid');
    }
    if ((payload.tv ?? 0) !== user.token_version) {
      throw new UnauthorizedException('This session was signed out. Please log in again.');
    }
    const { token_version: _tokenVersion, ...safeUser } = user;
    return safeUser;
  }
}
