import { Module } from '@nestjs/common';
import { ClassTutorChangeController } from './class-tutor-change.controller.js';
import { ClassTutorChangeService } from './class-tutor-change.service.js';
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
    ClassTutorChangeController,
  ],
  providers: [
    ClassesService,
    ClassSchedulesService,
    ClassLifecycleService,
    ClassTutorChangeService,
  ],
  exports: [ClassSchedulesService],
})
export class ClassesModule {}
