import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { JsonOnlyMiddleware } from './common/middleware/json-only.middleware.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { SubjectsModule } from './modules/subjects/subjects.module.js';
import { TutorsModule } from './modules/tutors/tutors.module.js';
import { ParentsModule } from './modules/parents/parents.module.js';
import { StudentsModule } from './modules/students/students.module.js';
import { RequestsModule } from './modules/requests/requests.module.js';
import { StorageModule } from './modules/storage/storage.module.js';
import { MatchingModule } from './modules/matching/matching.module.js';
import { ClassesModule } from './modules/classes/classes.module.js';
import { SessionsModule } from './modules/sessions/sessions.module.js';
import { BillingModule } from './modules/billing/billing.module.js';
import { DirectConnectionsModule } from './modules/direct-connections/direct-connections.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { TutorReviewsModule } from './modules/tutor-reviews/tutor-reviews.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    SubjectsModule,
    TutorsModule,
    ParentsModule,
    StudentsModule,
    RequestsModule,
    StorageModule,
    MatchingModule,
    ClassesModule,
    SessionsModule,
    BillingModule,
    DirectConnectionsModule,
    ReportsModule,
    TutorReviewsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(JsonOnlyMiddleware).forRoutes('{*duongDan}');
  }
}
