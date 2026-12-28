import { Module } from '@nestjs/common';
import { TutorReviewsController } from './tutor-reviews.controller.js';
import { TutorReviewsService } from './tutor-reviews.service.js';

@Module({
  controllers: [TutorReviewsController],
  providers: [TutorReviewsService],
})
export class TutorReviewsModule {}
