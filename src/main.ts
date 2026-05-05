import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({ origin: '*' });

  const port = process.env.PORT || 3002;
  await app.listen(port);
  console.log(`🚀 TicoAutos GraphQL running at: http://localhost:${port}/graphql`);
}

bootstrap();
