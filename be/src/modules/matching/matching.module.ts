import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module.js';
import { MatchingController } from './matching.controller.js';
import { MatchingService } from './matching.service.js';
import { ProposalsController } from './proposals.controller.js';
import { ProposalsService } from './proposals.service.js';

@Module({
  imports: [StorageModule],
  controllers: [MatchingController, ProposalsController],
  providers: [MatchingService, ProposalsService],
})
export class MatchingModule {}
