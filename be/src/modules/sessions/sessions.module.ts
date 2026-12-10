import { Module } from '@nestjs/common';
import { ClassesModule } from '../classes/classes.module.js';
import { SessionsController } from './sessions.controller.js';
import { SessionsService } from './sessions.service.js';

@Module({
  imports: [ClassesModule],
  controllers: [SessionsController],
  providers: [SessionsService],
})
export class SessionsModule {}
