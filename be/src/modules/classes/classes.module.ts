import { Module } from '@nestjs/common';
import { ClassLifecycleController } from './class-lifecycle.controller.js';
import { ClassLifecycleService } from './class-lifecycle.service.js';
import { ClassSchedulesController } from './class-schedules.controller.js';
import { ClassSchedulesService } from './class-schedules.service.js';
import { ClassesController } from './classes.controller.js';
import { ClassesService } from './classes.service.js';

@Module({
  controllers: [
    ClassesController,
    ClassSchedulesController,
    ClassLifecycleController,
  ],
  providers: [ClassesService, ClassSchedulesService, ClassLifecycleService],
  exports: [ClassSchedulesService],
})
export class ClassesModule {}
