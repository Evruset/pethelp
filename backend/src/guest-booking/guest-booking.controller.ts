import {Body,Controller,Get,Headers,Header,HttpCode,Post,Req} from '@nestjs/common';
import type {Request} from 'express';
import {randomUUID} from 'node:crypto';
import {ApiTags} from '@nestjs/swagger';
import {DomainException} from '../common/domain-error';
import {GuestContextDto,GuestCreateDto} from './guest-booking.dto';
import {GuestBookingService} from './guest-booking.service';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
@ApiTags('Guest booking')
@Controller('v1/guest')
export class GuestBookingController {
 constructor(private readonly guests:GuestBookingService){}
 @Post('booking-contexts') @Header('Cache-Control','no-store') bootstrap(@Body() body:GuestContextDto,@Req() req:Request){return this.guests.bootstrap(body,req.socket.remoteAddress??'unknown');}
 @Post('booking-holds') @Header('Cache-Control','no-store') create(@Body() body:GuestCreateDto,@Headers('x-guest-receipt') token:string,@Headers('idempotency-key') key:string,@Headers('x-correlation-id') correlation:string,@Req() req:Request){
  if(!uuid.test(key??'')||(correlation!==undefined&&!uuid.test(correlation)))throw new DomainException(400,'INVALID_REQUEST','Valid request identifiers required');
  return this.guests.sourceLimit(req.socket.remoteAddress??'unknown').then(()=>this.guests.create(token??'',body,key,correlation??randomUUID(),req.socket.remoteAddress??'unknown'));
 }
 @Get('booking-status') @Header('Cache-Control','no-store') async read(@Headers('x-guest-receipt') token:string,@Req() req:Request){await this.guests.sourceLimit(req.socket.remoteAddress??'unknown');return this.guests.read(token??'');}
 @Post('receipt/revoke') @HttpCode(204) @Header('Cache-Control','no-store') async revoke(@Headers('x-guest-receipt') token:string,@Req() req:Request){await this.guests.sourceLimit(req.socket.remoteAddress??'unknown');return this.guests.revoke(token??'');}
}
