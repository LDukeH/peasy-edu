import { Module } from '@nestjs/common';
import { ClassSchedulesController } from './class-schedules.controller.js';
import { ClassesController } from './classes.controller.js';

@Module({
  controllers: [ClassesController, ClassSchedulesController],
})
export class ClassesModule {}
