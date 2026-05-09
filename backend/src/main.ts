import { ValidationPipe } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import cors from 'cors';
import { AppModule } from './app.module';
import { JwtAuthGuard } from './common/jwt-auth.guard';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );

  // Allow only your frontend origin
  const corsOptions = {
    origin: 'http://localhost:8081',
    optionsSuccessStatus: 200,
  };

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  app.use(cors(corsOptions));

  const reflector = app.get(Reflector);
  app.useGlobalGuards(new JwtAuthGuard(reflector));
  await app.listen(process.env['PORT'] ?? 3000);
}
void bootstrap();
