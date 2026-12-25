-- Local demo only. Apply once to an offline schema and directory copy of the December preview.
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL search_path=clinic_schema,booking_schema,clinical_schema,pet_schema,catalog_schema,identity_schema,public;
SET LOCAL timezone='Europe/Moscow';
DO $$ BEGIN
 IF current_database()<>'vetora_winter_stage' OR current_user<>'vethelp'
    OR (SELECT count(*) FROM clinics)<>9 OR (SELECT count(*) FROM clinic_locations)<>10
    OR EXISTS(SELECT FROM appointments) OR EXISTS(SELECT FROM booking_holds)
    OR EXISTS(SELECT FROM clinic_staff) OR EXISTS(SELECT FROM pets)
 THEN RAISE EXCEPTION 'Expected fresh winter staging database'; END IF;
END $$;

CREATE TEMP TABLE branches ON COMMIT DROP AS
 SELECT l.id loc,l.clinic_id clinic,row_number() OVER(ORDER BY l.id)::int branch,
   count(*) OVER(PARTITION BY l.clinic_id)::int branches
 FROM clinic_locations l;
CREATE TEMP TABLE roles ON COMMIT DROP AS
 SELECT b.*,r.role,coalesce((SELECT employee_id FROM employee_location_memberships m
   WHERE m.clinic_location_id=b.loc AND m.role=r.role AND m.active AND m.revoked_at IS NULL
   ORDER BY employee_id LIMIT 1),gen_random_uuid()) employee
 FROM branches b CROSS JOIN (VALUES ('CLINIC_ADMIN'),('CLINIC_RECEPTIONIST')) r(role);
INSERT INTO users(id) SELECT employee FROM roles ON CONFLICT DO NOTHING;
INSERT INTO employee_location_memberships(employee_id,clinic_location_id,role,active)
 SELECT employee,loc,role,true FROM roles ON CONFLICT DO NOTHING;

CREATE TEMP TABLE team ON COMMIT DROP AS
 SELECT b.*,i,gen_random_uuid() doctor,gen_random_uuid() staff,gen_random_uuid() link,
   CASE WHEN b.branch=2 AND i=1 THEN '93000000-0000-4000-8000-000000000005'::uuid ELSE gen_random_uuid() END employee,
   (ARRAY['Анна','Мария','Софья','Елена','Дарья','Алиса','Полина','Вера','Кира','Ирина','Артём','Павел','Илья','Олег','Максим','Лев','Роман','Алексей','Егор','Михаил'])[1+n%20]
   ||' '||(ARRAY['Соколов','Лебедев','Крылов','Лавров','Зайцев','Громов','Быков','Жуков','Белов','Осипов','Тихонов','Морозов','Зорин','Панов','Дроздов','Рябов','Костин','Новиков','Котов','Макаров','Лукин','Серов','Зимин','Миронов','Петров','Логинов','Киселёв','Калинин','Кузнецов','Ильин','Волков','Власов','Титов','Шестаков','Климов','Орлов','Сафонов','Богданов','Ершов','Виноградов','Захаров','Иванов','Лыткин','Чернов','Романов','Рыбаков','Борисов','Фомин','Гусев','Мартынов'])[n+1]
   ||CASE WHEN n%20<10 THEN 'а' ELSE '' END fullname,
   sp.id specialty, service_code, label, minutes, price
 FROM branches b CROSS JOIN (VALUES
   (1,'THERAPIST','GENERAL_VISIT','Первичный приём терапевта',30,1500),
   (2,'SURGEON','SURGERY','Консультация хирурга',45,3000),
   (3,'DERMATOLOGIST','DERMATOLOGY','Приём дерматолога',40,2600),
   (4,'CARDIOLOGIST','CARDIOLOGY','Приём кардиолога',45,3200),
   (5,'IMAGING','ULTRASOUND','УЗИ брюшной полости',40,2500)
 ) spec(i,specialty_code,service_code,label,minutes,price)
 JOIN specialties sp ON sp.code=spec.specialty_code
 CROSS JOIN LATERAL (SELECT (b.branch-1)*5+i-1 AS n) seq;
INSERT INTO users(id) SELECT employee FROM team ON CONFLICT DO NOTHING;
INSERT INTO employee_location_memberships(employee_id,clinic_location_id,role,active)
 SELECT employee,loc,'CLINIC_VETERINARIAN',true FROM team ON CONFLICT DO NOTHING;
INSERT INTO doctors(id,clinic_location_id,full_name,specialty_id,public_booking_enabled)
 SELECT doctor,loc,fullname,specialty,false FROM team;
INSERT INTO clinic_staff(id,clinic_location_id,code,display_name,role,source,employee_id)
 SELECT staff,loc,'WINTER-'||i,fullname,'VETERINARIAN','VETORA_WINTER_26',employee FROM team;
INSERT INTO doctor_identity_links(id,user_id,doctor_id,staff_id,location_id,verified_by,verification_source)
 SELECT t.link,t.employee,t.doctor,t.staff,t.loc,r.employee,'SYNTHETIC_FIXTURE' FROM team t JOIN roles r USING(loc) WHERE r.role='CLINIC_ADMIN';
INSERT INTO clinic_services(clinic_location_id,code,display_name,duration_minutes,price_amount)
 SELECT loc,service_code,label,minutes,price FROM team
 ON CONFLICT (clinic_location_id,code) DO UPDATE SET display_name=excluded.display_name,duration_minutes=excluded.duration_minutes,active=true;
INSERT INTO location_working_hours(clinic_location_id,weekday,opens_at,closes_at)
 SELECT loc,w,'08:00','23:00' FROM branches CROSS JOIN generate_series(0,6) w;
INSERT INTO staff_working_hours(staff_id,weekday,active,opens_at,closes_at)
 SELECT staff,w,true,'09:00','22:00' FROM team CROSS JOIN generate_series(0,6) w;
INSERT INTO doctor_shifts(clinic_location_id,staff_id,doctor_id,starts_at,ends_at,source,external_shift_id)
 SELECT loc,staff,doctor,d+time '09:00',d+time '22:00','VETORA_WINTER_26',doctor::text||'/'||d::text
 FROM team CROSS JOIN generate_series(0,54) n CROSS JOIN LATERAL (SELECT date '2026-12-08'+n AS d) days;

-- 14 days of finished visits plus 41 days of new bookings. Two branches share one clinic quota.
CREATE TEMP TABLE plan ON COMMIT DROP AS
 SELECT t.*,dt,seq,sv.id service,sv.display_name,sv.price_amount,sv.currency,
   gen_random_uuid() slot,gen_random_uuid() hold,gen_random_uuid() appointment,
   gen_random_uuid() visit,gen_random_uuid() result,gen_random_uuid() consent,gen_random_uuid() association,
   gen_random_uuid() owner_id,gen_random_uuid() pet_id,
   row_number() OVER(ORDER BY dt,branch,seq)::int AS serial_no,
   (dt+time '09:00'+ CASE WHEN offset_day=0 THEN interval '8 hours'+interval '50 minutes'*(seq/5)
    ELSE interval '90 minutes'*(seq/5)+interval '10 minutes'*(i-1) END)::timestamptz starts,
   CASE WHEN offset_day<0 THEN 'COMPLETED'
    WHEN seq >= 30/branches - CASE WHEN offset_day=0 THEN 4 ELSE 1 END THEN 'MANUAL_CONFIRM_PENDING'
    ELSE 'CONFIRMED' END AS phase
 FROM team t CROSS JOIN generate_series(-14,40) offset_day
 CROSS JOIN LATERAL (SELECT date '2026-12-22'+offset_day AS dt) days
 CROSS JOIN LATERAL generate_series(0,(CASE WHEN offset_day<0 THEN 10 ELSE 30 END)/branches-1) seq
 JOIN clinic_services sv ON sv.clinic_location_id=t.loc AND sv.code=t.service_code
 WHERE t.i=1+(seq+offset_day+15)%5;
ALTER TABLE plan ADD COLUMN ends timestamptz, ADD COLUMN submitted timestamptz;
UPDATE plan SET ends=starts+minutes*interval '1 minute',
 submitted=CASE WHEN phase='MANUAL_CONFIRM_PENDING' THEN transaction_timestamp()-interval '5 minutes'+(dt-date '2026-12-22')*interval '5 seconds'+seq*interval '0.1 seconds'
 WHEN phase='COMPLETED' THEN starts-interval '2 days'
 ELSE date '2026-12-22'+time '08:00'+interval '1 second'*(serial_no%20000) END;
INSERT INTO users(id,created_at) SELECT owner_id,submitted-interval '30 minutes' FROM plan;
INSERT INTO owner_identities(user_id,phone_e164,created_at,updated_at)
 SELECT owner_id,'+7000'||lpad(serial_no::text,7,'0'),submitted-interval '30 minutes',submitted-interval '30 minutes' FROM plan;
INSERT INTO pets(id,owner_id,name,species,breed,sex,gender,birth_date,weight_kg,sterilized,is_sterilized,created_at,updated_at)
 SELECT pet_id,owner_id,
 (ARRAY['Боня','Лаки','Ричи','Луна','Тоша','Ника','Бруно','Марта','Скай','Филя','Соня','Мило','Яша','Лада','Тим','Грей','Мия','Джесси','Лео','Симба','Кнопа','Тиша','Оскар','Белла','Чарли','Люси','Бакс','Альма','Рокки','Зефир','Феня','Рекс','Снежок','Ася','Буся','Плюш','Мира'])[1+serial_no%37],
 CASE WHEN cat THEN 'CAT' ELSE 'DOG' END,
 CASE WHEN cat THEN (ARRAY['Сибирская','Мейн-кун','Британская короткошёрстная','Беспородная'])[1+(serial_no/2)%4]
 ELSE (ARRAY['Бигль','Корги','Лабрадор','Метис'])[1+(serial_no/2)%4] END,
 gender,gender,dt-365-(serial_no*17)%3285,
 CASE WHEN cat THEN 3+serial_no%37/10.0 ELSE 9+serial_no%20 END,
 serial_no%3<>0,serial_no%3<>0,submitted-interval '20 minutes',submitted-interval '20 minutes'
 FROM plan CROSS JOIN LATERAL (SELECT serial_no%2=0 cat,CASE WHEN serial_no%7<3 THEN 'FEMALE' ELSE 'MALE' END gender) traits;
INSERT INTO appointment_slots(id,clinic_location_id,service_id,staff_id,doctor_id,specialty_id,starts_at,ends_at,booked_count,held_count,source,created_at)
 SELECT slot,loc,service,staff,doctor,specialty,starts,ends,(phase<>'MANUAL_CONFIRM_PENDING')::int,(phase='MANUAL_CONFIRM_PENDING')::int,'VETORA_WINTER_26',submitted-interval '1 day' FROM plan;
-- Keep free inventory distinct from existing bookings.
INSERT INTO appointment_slots(clinic_location_id,service_id,staff_id,doctor_id,specialty_id,starts_at,ends_at,source)
 SELECT loc,sv.id,staff,doctor,specialty,d+time '20:00',d+time '20:00'+minutes*interval '1 minute','VETORA_WINTER_26'
 FROM team JOIN clinic_services sv ON sv.clinic_location_id=loc AND sv.code=service_code
 CROSS JOIN generate_series(1,40) n CROSS JOIN LATERAL (SELECT date '2026-12-22'+n d) days;

INSERT INTO booking_holds(id,slot_id,owner_id,pet_id,state,expires_at,state_changed_at,created_at,updated_at,confirmation_sla_expires_at)
 SELECT hold,slot,owner_id,pet_id,phase,CASE WHEN phase='MANUAL_CONFIRM_PENDING' THEN starts-interval '5 minutes' ELSE submitted+interval '15 minutes' END,
 submitted,submitted,submitted,CASE WHEN phase='MANUAL_CONFIRM_PENDING' THEN starts-interval '5 minutes' END FROM plan;
\ir winter-contacts.sql
INSERT INTO appointments(id,hold_id,owner_id,pet_id,clinic_location_id,slot_id,status,created_at,updated_at,lifecycle_state)
 SELECT appointment,hold,owner_id,pet_id,loc,slot,phase,submitted+interval '3 minutes',
 CASE WHEN phase='COMPLETED' THEN ends ELSE submitted+interval '3 minutes' END,CASE WHEN phase='CONFIRMED' THEN 'CONFIRMED' END
 FROM plan WHERE phase<>'MANUAL_CONFIRM_PENDING';
INSERT INTO appointment_events(appointment_id,hold_id,event_type,actor_type,actor_id,correlation_id,payload_json,occurred_at)
 SELECT NULL,hold,'DEMO_MANUAL_CONFIRM_PENDING','OWNER',owner_id::text,hold,'{}'::jsonb,submitted FROM plan
 UNION ALL SELECT appointment,hold,'DEMO_CONFIRMED','SYSTEM',NULL,hold,'{}'::jsonb,submitted+interval '3 minutes' FROM plan WHERE phase<>'MANUAL_CONFIRM_PENDING'
 UNION ALL SELECT appointment,hold,'DEMO_COMPLETED','SYSTEM',NULL,hold,'{}'::jsonb,ends FROM plan WHERE phase='COMPLETED';
INSERT INTO clinic_patient_consents(id,clinic_id,clinic_location_id,pet_id,subject_owner_id,purpose,consent_version,source,actor_type,granted_at,created_at,updated_at)
 SELECT consent,clinic,loc,pet_id,owner_id,'PATIENT_ADMIN_REGISTRY','v1','OWNER','OWNER',submitted,submitted,submitted FROM plan;
INSERT INTO clinic_patient_associations(id,clinic_id,clinic_location_id,pet_id,status,source_type,source_appointment_id,current_consent_id,visibility_policy_version,visibility_expires_at,first_qualified_at,last_qualified_at,created_at,updated_at)
 SELECT association,clinic,loc,pet_id,'ACTIVE','APPOINTMENT',appointment,consent,'registry-test-v1',submitted+interval '365 days 3 minutes',
 submitted+interval '3 minutes',submitted+interval '3 minutes',submitted+interval '3 minutes',submitted+interval '3 minutes'
 FROM plan WHERE phase<>'MANUAL_CONFIRM_PENDING';
INSERT INTO clinic_patient_association_revisions(association_id,association_version,clinic_id,clinic_location_id,pet_id,status,source_type,source_appointment_id,current_consent_id,visibility_expires_at,last_qualified_at,recorded_at)
 SELECT id,version,clinic_id,clinic_location_id,pet_id,status,source_type,source_appointment_id,current_consent_id,visibility_expires_at,last_qualified_at,created_at
 FROM clinic_patient_associations;
INSERT INTO appointment_assignments(appointment_id,location_id,user_id,link_id,generation,planned_start,planned_end,active)
 SELECT appointment,loc,employee,link,1,starts,ends,phase='CONFIRMED' FROM plan WHERE phase<>'MANUAL_CONFIRM_PENDING';
INSERT INTO visits(id,appointment_id,booking_hold_id,owner_id,pet_id,clinic_id,location_id,slot_id,completed_by,created_at,completed_at)
 SELECT visit,appointment,hold,owner_id,pet_id,clinic,loc,slot,employee,starts,ends FROM plan WHERE phase='COMPLETED';
INSERT INTO visit_results(id,visit_id,owner_id,pet_id,clinic_id,location_id,author_id,status,clinical_summary,idempotency_key,created_at,published_at,updated_at)
 SELECT result,visit,owner_id,pet_id,clinic,loc,employee,'PUBLISHED',
 'Учебный приём. '||display_name||'. '||(ARRAY['Осмотр завершён, результаты переданы владельцу.','Проведена консультация по плану наблюдения.','Обсудили динамику состояния питомца.','Заключение по итогам визита выдано владельцу.'])[1+serial_no%4],
 gen_random_uuid(),ends,ends+interval '2 minutes',ends+interval '2 minutes' FROM plan WHERE phase='COMPLETED';
INSERT INTO diary_entries(owner_id,pet_id,visit_id,source_result_id,occurred_at,created_at)
 SELECT owner_id,pet_id,visit,result,ends,ends+interval '2 minutes' FROM plan WHERE phase='COMPLETED';
SET CONSTRAINTS ALL IMMEDIATE;
DO $$ BEGIN
 IF (SELECT count(*) FROM plan WHERE dt>=date '2026-12-22')<>11070
    OR (SELECT count(DISTINCT owner_id) FROM plan WHERE dt>=date '2026-12-22')<>11070
    OR (SELECT count(*) FROM (SELECT clinic,dt FROM plan WHERE dt>=date '2026-12-22'
        GROUP BY clinic,dt HAVING count(*)=30 AND count(DISTINCT phase)=2) d)<>369
    OR (SELECT count(*) FROM hold_price_snapshots)<>12330
    OR (SELECT count(*) FROM diary_entries)<>1260
    OR (SELECT count(*) FROM clinic_patient_associations)<>11890
    OR (SELECT count(DISTINCT fullname) FROM team)<>50
    OR EXISTS(SELECT FROM (SELECT starts_at,lag(ends_at) OVER (PARTITION BY doctor_id ORDER BY starts_at) AS previous_end
       FROM appointment_slots) ordered WHERE starts_at<previous_end)
    OR EXISTS(SELECT FROM plan WHERE submitted>=starts)
 THEN RAISE EXCEPTION 'Winter demo invariant failed'; END IF;
END $$;
COMMIT;
