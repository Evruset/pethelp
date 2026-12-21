import { DatabaseService } from '../database/database.service';
import { PublicCatalogService } from './public-catalog.service';

describe('PublicCatalogService', () => {
  beforeEach(() => {
    jest.replaceProperty(process, 'env', { ...process.env, PUBLIC_DOCTOR_CONSENT_POLICY_VERSION: 'test-policy-v1' });
  });
  afterEach(() => jest.restoreAllMocks());

  it('keeps public doctor identities hidden without a configured policy', async () => {
    delete process.env.PUBLIC_DOCTOR_CONSENT_POLICY_VERSION;
    const query = jest.fn();
    const catalog = new PublicCatalogService({ query } as unknown as DatabaseService);
    const id = '11111111-1111-4111-8111-111111111111';
    expect((await catalog.listDoctors({ clinicId: id, limit: 20 })).doctors).toEqual([]);
    expect(await catalog.readDoctor(id)).toBeUndefined();
    expect(await catalog.readBookingSelection({
      locationId: id, doctorId: id, limit: 20, petContextApplied: false,
      from: new Date(), to: new Date(),
    })).toBeUndefined();
    expect(query).not.toHaveBeenCalled();
  });

  it('returns public locations with availability marked as a read-only snapshot', async () => {
    const observedAt = new Date('2026-06-25T12:00:00.000Z');
    const query = jest.fn().mockResolvedValue({
      rows: [{
        clinic_id: '11111111-1111-4111-8111-111111111111',
        clinic_name: 'VetHelp Pilot',
        location_id: '22222222-2222-4222-8222-222222222222',
        address: 'Moscow, Pilotnaya 1',
        latitude: '55.7558',
        longitude: '37.6173',
        phone: '+7 495 000-00-00',
        has_open_slots: true,
        server_now: observedAt,
      }],
    });

    const service = new PublicCatalogService({ query } as unknown as DatabaseService);

    const response = await service.listClinicLocations({
      query: ' Pilot ',
      limit: 7,
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("location.status = 'ACTIVE'"),
      ['Pilot', 7, null, null, false],
    );

    expect(response).toEqual({
      observedAt: '2026-06-25T12:00:00.000Z',
      locations: [{
        clinic: { id: '11111111-1111-4111-8111-111111111111', name: 'VetHelp Pilot' },
        location: {
          id: '22222222-2222-4222-8222-222222222222',
          address: 'Moscow, Pilotnaya 1',
          latitude: 55.7558,
          longitude: 37.6173,
          phone: '+7 495 000-00-00',
        },
        availability: {
          mode: 'READ_ONLY_SNAPSHOT',
          hasOpenSlots: true,
          observedAt: '2026-06-25T12:00:00.000Z',
        },
      }],
    });
  });

  it('searches published service names literally and caps offers after stable ordering', async () => {
    const row = {
      clinic_id: 'clinic', clinic_name: 'Клиника', location_id: 'branch', address: 'Адрес',
      service_id: 'service', service_name: 'Первичный приём', price_amount: '800.50',
      currency: 'RUB ', private_note: 'not public',
    };
    const query = jest.fn().mockResolvedValue({ rows: Array.from({ length: 51 }, () => row) });
    const catalog = new PublicCatalogService({ query } as unknown as DatabaseService);

    const result = await catalog.searchPublishedServices('  ПРИЁМ   % ');

    expect(query).toHaveBeenCalledWith(expect.stringContaining('WHERE service.active = true'),
      [['прием', '%'], 51, '93fd4a80-2160-4c9d-b858-9cb2ba33ea3f']);
    const [sql] = query.mock.calls[0];
    expect(sql).toContain("location.status = 'ACTIVE'");
    expect(sql).toContain("clinic.status = 'ACTIVE'");
    expect(sql).toContain('strpos(');
    expect(sql).toContain('ORDER BY service.display_name, clinic.public_name, location.id, service.id');
    expect(result.hasMore).toBe(true);
    expect(result.offers).toHaveLength(50);
    expect(result.offers[0]).toEqual({
      clinicId: 'clinic', clinicName: 'Клиника', locationId: 'branch', address: 'Адрес',
      serviceId: 'service', name: 'Первичный приём',
      price: { kind: 'INFORMATIONAL', amount: '800.50', currency: 'RUB' },
    });
  });

  it('builds filtered public clinic discovery SQL without nonexistent slot status fields', async () => {
    const observedAt = new Date('2026-06-26T12:33:19.112Z');
    const nextAvailableAt = new Date('2026-06-26T13:00:00.000Z');

    const query = jest.fn().mockResolvedValue({
      rows: [{
        clinic_id: '02a158c0-b7c4-46e0-8baa-43bd59a74419',
        clinic_name: 'VetHelp Pilot',
        location_count: '1',
        service_count: '1',
        next_available_at: nextAvailableAt,
        distance_km: null,
        telemed_available: true,
        emergency_available: true,
        doctor_count: '2',
        price_from: '1500.00',
        availability_source_updated_at: new Date('2026-06-26T12:25:00.000Z'),
        server_now: observedAt,
      }],
    });

    const service = new PublicCatalogService({ query } as unknown as DatabaseService);

    const response = await service.listClinics({
      query: ' Pilot ',
      serviceCode: 'GENERAL_VISIT',
      availableFrom: new Date('2026-06-26T12:00:00.000Z'),
      availableTo: new Date('2026-06-27T12:00:00.000Z'),
      openNow: true,
      sort: 'soonest',
      limit: 7,
    });

    const [sql, params] = query.mock.calls[0] as [string, unknown[]];

    expect(sql).toContain('MIN(slot.starts_at) FILTER');
    expect(sql).not.toContain('slot.status');
    expect(sql).not.toContain('available_slot.status');
    expect(sql).not.toContain('THEN next_available_at');
    expect(params).toEqual([
      'Pilot',
      7,
      'GENERAL_VISIT',
      new Date('2026-06-26T12:00:00.000Z'),
      new Date('2026-06-27T12:00:00.000Z'),
      true,
      false,
      false,
      null,
      null,
      null,
      null,
      false,
    ]);

    expect(response).toEqual({
      observedAt: '2026-06-26T12:33:19.112Z',
      clinics: [{
        id: '02a158c0-b7c4-46e0-8baa-43bd59a74419',
        name: 'VetHelp Pilot',
        locationCount: 1,
        serviceCount: 1,
        nextAvailableAt: '2026-06-26T13:00:00.000Z',
        distanceKm: null,
        telemedAvailable: true,
        emergencyAvailable: true,
        doctorCount: 2,
        priceFrom: '1500.00',
        availability: {
          sourceUpdatedAt: '2026-06-26T12:25:00.000Z',
          serverNow: '2026-06-26T12:33:19.112Z',
          freshness: 'CURRENT',
          confirmationMode: 'CLINIC_CONFIRMATION',
        },
        fitReasons: [
          'Есть ближайшее подтверждаемое окно',
          'Доступны подтверждённые услуги',
          'Есть ветеринарные специалисты',
          'Экстренная возможность проверена',
        ],
      }],
      personalization: { applied: false },
    });
  });

  it('returns only allowlisted active veterinarian discovery fields with freshness', async () => {
    const query = jest.fn().mockResolvedValue({ rows: [{
      doctor_id: '33333333-3333-4333-8333-333333333333',
      display_name: 'Анна Петрова',
      clinic_id: '11111111-1111-4111-8111-111111111111',
      clinic_name: 'VetHelp Pilot',
      location_id: '22222222-2222-4222-8222-222222222222',
      address: 'Moscow, Pilotnaya 1',
      next_available_at: new Date('2026-06-26T13:00:00.000Z'),
      source_updated_at: new Date('2026-06-26T12:20:00.000Z'),
      server_now: new Date('2026-06-26T12:33:19.112Z'),
    }] });
    const service = new PublicCatalogService({ query } as unknown as DatabaseService);

    const response = await service.listDoctors({
      clinicId: '11111111-1111-4111-8111-111111111111',
      serviceCode: 'general_visit',
      limit: 20,
      petContextApplied: true,
    });

    const [sql, params] = query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain("staff.active = true");
    expect(sql).toContain("staff.role = 'VETERINARIAN'");
    expect(sql).toContain('consent.policy_version = $6');
    expect(params).toEqual([
      '11111111-1111-4111-8111-111111111111', null, 'GENERAL_VISIT', null, 20, 'test-policy-v1',
    ]);
    expect(response.personalization).toEqual({ applied: true });
    expect(response.doctors[0]).toEqual({
      id: '33333333-3333-4333-8333-333333333333',
      displayName: 'Анна Петрова',
      title: 'Ветеринарный врач',
      clinic: { id: '11111111-1111-4111-8111-111111111111', name: 'VetHelp Pilot' },
      location: { id: '22222222-2222-4222-8222-222222222222', address: 'Moscow, Pilotnaya 1' },
      nextAvailableAt: '2026-06-26T13:00:00.000Z',
      availability: {
        sourceUpdatedAt: '2026-06-26T12:20:00.000Z',
        serverNow: '2026-06-26T12:33:19.112Z',
        freshness: 'CURRENT',
        confirmationMode: 'CLINIC_CONFIRMATION',
      },
    });
    expect(response.doctors[0]).not.toHaveProperty('bio');
    expect(response.doctors[0]).not.toHaveProperty('rating');
  });

  it('returns owner-safe booking options with server-local dates and no capacity fields', async () => {
    const serverNow = new Date('2026-07-16T08:00:00.000Z');
    const sourceUpdatedAt = new Date('2026-07-16T07:55:00.000Z');
    const query = jest.fn()
      .mockResolvedValueOnce({ rows: [{
        clinic_id: '11111111-1111-4111-8111-111111111111',
        clinic_name: 'VetHelp Pilot',
        location_id: '22222222-2222-4222-8222-222222222222',
        address: 'Москва, Пилотная 1',
        timezone: 'Europe/Moscow',
        server_now: serverNow,
      }] })
      .mockResolvedValueOnce({ rows: [{
        id: '33333333-3333-4333-8333-333333333333',
        code: 'GENERAL_VISIT',
        display_name: 'Первичный приём',
        duration_minutes: 30,
        price_amount: '2500.00',
        currency: 'RUB',
      }] })
      .mockResolvedValueOnce({ rows: [{
        id: '44444444-4444-4444-8444-444444444444',
        service_id: '33333333-3333-4333-8333-333333333333',
        starts_at: new Date('2026-07-17T06:30:00.000Z'),
        ends_at: new Date('2026-07-17T07:00:00.000Z'),
        version: 7,
        source_updated_at: sourceUpdatedAt,
        confirmation_mode: 'CLINIC_CONFIRMATION',
        available_date: '2026-07-17',
        local_time: '09:30',
      }] });
    const service = new PublicCatalogService({ query } as unknown as DatabaseService);

    const response = await service.readBookingSelection({
      locationId: '22222222-2222-4222-8222-222222222222',
      from: new Date('2026-07-16T08:00:00.000Z'),
      to: new Date('2026-07-30T08:00:00.000Z'),
      limit: 100,
      doctorId: '55555555-5555-4555-8555-555555555555',
      petContextApplied: true,
    });

    const [slotSql, slotParams] = query.mock.calls[2] as [string, unknown[]];
    expect(slotSql).toContain("staff.role = 'VETERINARIAN'");
    expect(slotSql).toContain('consent.policy_version = $9');
    expect(slotSql).toContain('slot.capacity - slot.booked_count - slot.held_count > 0');
    expect(slotParams).toEqual([
      '22222222-2222-4222-8222-222222222222',
      new Date('2026-07-16T08:00:00.000Z'),
      new Date('2026-07-30T08:00:00.000Z'),
      null,
      '55555555-5555-4555-8555-555555555555',
      'Europe/Moscow',
      serverNow,
      100,
      'test-policy-v1',
    ]);
    expect(response?.window.availableDates).toEqual(['2026-07-17']);
    expect(response?.slots[0]).toMatchObject({
      localDate: '2026-07-17',
      localTime: '09:30',
      timezone: 'Europe/Moscow',
      expectedVersion: 7,
      freshness: 'CURRENT',
      confirmationMode: 'CLINIC_CONFIRMATION',
      priceReference: 'service:33333333-3333-4333-8333-333333333333',
    });
    expect(response?.personalization).toEqual({
      applied: true,
      compatibility: 'NOT_EVALUATED',
    });
    expect(JSON.stringify(response)).not.toMatch(
      /remainingCapacity|booked_count|held_count|capacity/,
    );
  });
});
