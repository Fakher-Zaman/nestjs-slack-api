import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { json } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  // Enable CORS for frontend requests
  app.enableCors({
    origin: ['http://localhost:8080', 'https://0944f0aa9ba9.ngrok-free.app'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-slack-signature', 'x-slack-request-timestamp'],
    credentials: true,
  });

  // Middleware to capture raw body for Slack signature verification
  app.use(json({ 
    verify: (req: any, res, buf) => {
      req.rawBody = buf.toString('utf8');
    }
  }));

  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  console.log(`Slack Bot Application running on port ${port}`);
  console.log(`Event endpoint: http://localhost:${port}/slack/events`);
  console.log(`Install URL: http://localhost:${port}/slack/install`);
  console.log(`Callback URL: http://localhost:${port}/slack/oauth/callback`);
}
bootstrap();
