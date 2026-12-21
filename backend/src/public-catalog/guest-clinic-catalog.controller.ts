import { BadRequestException, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublicCatalogService } from './public-catalog.service';

// Public projection only: no patient, staff, Owner, integration or medical fields.
@ApiTags('Public booking discovery')
@Controller('v1/public/clinic-catalog')
export class GuestClinicCatalogController {
  constructor(private readonly catalog: PublicCatalogService) {}

  @Get()
  async list() {
    const result = await this.catalog.listClinicLocations({ limit: 50 });
    return { observedAt: result.observedAt, clinics: result.locations.map(({clinic, location}) => ({
      clinicId: clinic.id, locationId: location.id, name: clinic.name,
      address: location.address, phone: location.phone,
    })) };
  }

  @Get('services')
  async searchServices(@Query('q') query: unknown) {
    if (typeof query !== 'string' || !query.trim() || query.length > 100) {
      throw new BadRequestException({ code: 'INVALID_CATALOG_QUERY', message: 'q must contain 1 to 100 characters.' });
    }
    return this.catalog.searchPublishedServices(query);
  }

  @Get(':clinicId/locations/:locationId')
  async detail(@Param('clinicId', new ParseUUIDPipe()) clinicId: string, @Param('locationId', new ParseUUIDPipe()) locationId: string) {
    const result = await this.catalog.readOwnerClinicServices(clinicId, locationId);
    if (!result) throw new NotFoundException({code:'PUBLIC_CLINIC_LOCATION_NOT_FOUND', message:'Clinic location not found'});
    return result;
  }

  @Get(':clinicId/locations/:locationId/services/:serviceId/availability')
  async availability(@Param('clinicId', new ParseUUIDPipe()) clinicId: string, @Param('locationId', new ParseUUIDPipe()) locationId: string, @Param('serviceId', new ParseUUIDPipe()) serviceId: string) {
    const result = await this.catalog.readOwnerAvailability(clinicId, locationId, serviceId);
    if (!result) throw new NotFoundException({code:'PUBLIC_AVAILABILITY_CONTEXT_NOT_FOUND', message:'Availability context not found'});
    return result;
  }
}
