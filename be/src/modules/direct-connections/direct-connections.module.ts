import { Module } from '@nestjs/common';
import { DirectConnectionsController } from './direct-connections.controller.js';
import { DirectConnectionsService } from './direct-connections.service.js';

@Module({
  controllers: [DirectConnectionsController],
  providers: [DirectConnectionsService],
})
export class DirectConnectionsModule {}
