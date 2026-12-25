-- Only synthetic winter fixtures with the reserved demo phone prefix.
UPDATE identity_schema.owner_identities AS owner
SET display_name = (ARRAY['Анна Соколова','Иван Смирнов','Дарья Петрова','Олег Котов','Мария Орлова','Алексей Волков'])[1 + right(owner.phone_e164, 7)::int % 6],
    email = 'owner' || right(owner.phone_e164, 7) || '@example.test'
WHERE owner.phone_e164 ~ '^\+7000[0-9]{7}$'
  AND owner.display_name IS NULL AND owner.email IS NULL
  AND EXISTS (
    SELECT FROM booking_schema.booking_holds h
    JOIN clinic_schema.appointment_slots s ON s.id = h.slot_id
    WHERE h.owner_id = owner.user_id AND s.source = 'VETORA_WINTER_26'
  );
