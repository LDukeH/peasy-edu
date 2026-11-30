import { Module } from '@nestjs/common';
import { MatchingController } from './matching.controller.js';
import { ProposalsController } from './proposals.controller.js';

@Module({
  controllers: [MatchingController, ProposalsController],
})
export class MatchingModule {}
