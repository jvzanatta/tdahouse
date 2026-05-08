import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { getRepositoryToken } from '@nestjs/typeorm';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { CompletionsModule } from '../src/completions/completions.module';
import { ChoreCompletion } from '../src/completions/chore-completion.entity';
import { Chore, Weekday } from '../src/chores/chore.entity';
import { User } from '../src/users/user.entity';
import { JwtAuthGuard } from '../src/common/jwt-auth.guard';
import { JwtStrategy } from '../src/common/jwt.strategy';

const userId = 'user-1';
const choreId = 'chore-1';
const date = '2026-05-04';

const mockChore: Chore = {
  id: choreId,
  userId,
  name: 'Laundry',
  recurringDays: [Weekday.MONDAY],
  createdAt: new Date(),
  updatedAt: new Date(),
  user: {} as User,
  completions: [],
};

describe('Completions (e2e)', () => {
  let app: INestApplication;
  let token: string;

  const completionsRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };
  const choresRepo = { findOne: jest.fn() };

  beforeAll(async () => {
    process.env['JWT_SECRET'] = 'test-secret';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        CompletionsModule,
        PassportModule,
        JwtModule.register({
          secret: 'test-secret',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      providers: [JwtStrategy, { provide: APP_GUARD, useClass: JwtAuthGuard }],
    })
      .overrideProvider(getRepositoryToken(ChoreCompletion))
      .useValue(completionsRepo)
      .overrideProvider(getRepositoryToken(Chore))
      .useValue(choresRepo)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    const reflector = app.get(Reflector);
    app.useGlobalGuards(new JwtAuthGuard(reflector));
    await app.init();

    const jwtService = moduleFixture.get<JwtService>(JwtService);
    token = jwtService.sign({ sub: userId, email: 'test@example.com' });
  });

  afterAll(() => app.close());
  beforeEach(() => jest.clearAllMocks());

  it('PUT 200 upserts done=true (new record)', async () => {
    choresRepo.findOne.mockResolvedValue(mockChore);
    completionsRepo.findOne.mockResolvedValue(null);
    const newRecord = {
      id: 'cc-1',
      choreId,
      userId,
      date,
      completed: true,
    } as ChoreCompletion;
    completionsRepo.create.mockReturnValue(newRecord);
    completionsRepo.save.mockResolvedValue(newRecord);

    const res = await request(app.getHttpServer())
      .put(`/api/v1/chores/${choreId}/completions/${date}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
  });

  it('PUT 200 second call with done=false toggles off', async () => {
    choresRepo.findOne.mockResolvedValue(mockChore);
    const existing = {
      id: 'cc-1',
      choreId,
      userId,
      date,
      completed: true,
    } as ChoreCompletion;
    completionsRepo.findOne.mockResolvedValue(existing);
    completionsRepo.save.mockImplementation((r: ChoreCompletion) =>
      Promise.resolve(r),
    );

    const res = await request(app.getHttpServer())
      .put(`/api/v1/chores/${choreId}/completions/${date}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ completed: false });
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(false);
  });

  it('PUT 403 for other user chore', async () => {
    choresRepo.findOne.mockResolvedValue({ ...mockChore, userId: 'other' });
    const res = await request(app.getHttpServer())
      .put(`/api/v1/chores/${choreId}/completions/${date}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ completed: true });
    expect(res.status).toBe(403);
  });

  it('PUT 404 for unknown chore', async () => {
    choresRepo.findOne.mockResolvedValue(null);
    const res = await request(app.getHttpServer())
      .put(`/api/v1/chores/${choreId}/completions/${date}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ completed: true });
    expect(res.status).toBe(404);
  });

  it('PUT 401 without JWT', async () => {
    const res = await request(app.getHttpServer())
      .put(`/api/v1/chores/${choreId}/completions/${date}`)
      .send({ completed: true });
    expect(res.status).toBe(401);
  });
});
