import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { getRepositoryToken } from '@nestjs/typeorm';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../src/users/users.module';
import { User, SortPreference } from '../src/users/user.entity';
import { JwtAuthGuard } from '../src/common/jwt-auth.guard';
import { JwtStrategy } from '../src/common/jwt.strategy';

const mockUser: User = {
  id: 'user-1',
  email: 'test@example.com',
  passwordHash: 'hash',
  sortPreference: SortPreference.CREATION_ORDER,
  createdAt: new Date(),
  updatedAt: new Date(),
  chores: [],
  completions: [],
};

describe('Users (e2e)', () => {
  let app: INestApplication;
  let token: string;

  const usersRepo = { findOne: jest.fn(), save: jest.fn() };

  beforeAll(async () => {
    process.env['JWT_SECRET'] = 'test-secret';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        UsersModule,
        PassportModule,
        JwtModule.register({
          secret: 'test-secret',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      providers: [JwtStrategy, { provide: APP_GUARD, useClass: JwtAuthGuard }],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue(usersRepo)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    const reflector = app.get(Reflector);
    app.useGlobalGuards(new JwtAuthGuard(reflector));
    await app.init();

    const jwtService = moduleFixture.get<JwtService>(JwtService);
    token = jwtService.sign({ sub: 'user-1', email: 'test@example.com' });
  });

  afterAll(() => app.close());
  beforeEach(() => {
    jest.clearAllMocks();
    usersRepo.findOne.mockResolvedValue(mockUser);
  });

  it('GET /users/me 200 returns profile', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('test@example.com');
  });

  it('PATCH /users/me 200 updates sortPreference', async () => {
    usersRepo.save.mockResolvedValue({
      ...mockUser,
      sortPreference: SortPreference.ALPHABETICAL,
    });
    const res = await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ sortPreference: 'ALPHABETICAL' });
    expect(res.status).toBe(200);
    expect(res.body.sortPreference).toBe('ALPHABETICAL');
  });

  it('GET /users/me 401 without JWT', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/users/me');
    expect(res.status).toBe(401);
  });

  it('PATCH /users/me 401 without JWT', async () => {
    const res = await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .send({ sortPreference: 'ALPHABETICAL' });
    expect(res.status).toBe(401);
  });
});
