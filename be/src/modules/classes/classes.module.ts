import { Module } from '@nestjs/common';
import { ClassSchedulesController } from './class-schedules.controller.js';
import { ClassSchedulesService } from './class-schedules.service.js';
import { ClassesController } from './classes.controller.js';
import { ClassesService } from './classes.service.js';

@Module({
  controllers: [ClassesController, ClassSchedulesController],
  providers: [ClassesService, ClassSchedulesService],
  exports: [ClassSchedulesService],
})
export class ClassesModule {}
