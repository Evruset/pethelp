import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AppState, Text, View } from 'react-native';
import { ApiError } from '@/api/errors';
import type { AvailabilityHandoff, AvailabilitySnapshot } from '@/clinics/availability-api';
import {
  ClinicDecisionLayout,
  DecisionHeading,
  DecisionPanel,
  Fact,
  FactRow,
  ResponsiveColumns,
  decisionColors,
} from '@/clinics/ClinicDecisionLayout';
import type { ClinicServiceSnapshot } from '@/clinics/clinic-service-api';
import type { Pet } from '@/pets/pet-api';
import { useSession } from '@/session/SessionProvider';
import { Button, StateMessage } from '@/ui/primitives';
import { uiTokens as t } from '@/ui/tokens';
import { bookingApi, type BookingHoldSnapshot, type BookingResult } from './booking-api';
import { BookingProgress } from './BookingProgress';
import { formatMoney } from '@/ui/formatters';

const randomKey = () => {
  const value = globalThis.crypto?.randomUUID?.();
  if (!value) throw new Error('SECURE_RANDOM_UNAVAILABLE');
  return value;
};

export function BookingReviewScreen({ petId, context, authorityGeneration, onBack, onConflict, onHome }: {
  petId: string; context: AvailabilityHandoff; authorityGeneration: string; onBack(): void; onConflict(): void; onHome(): void;
}) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const [result, setResult] = useState<BookingResult | null>(null);
  const [snapshot, setSnapshot] = useState<BookingHoldSnapshot | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<'conflict'|'identity'|'technical'|'uncertain'|null>(null);
  const idempotencyKey = useRef(randomKey());
  const generation = useRef(0);
  const inFlight = useRef(false);
  useEffect(() => () => { generation.current += 1; inFlight.current = false; }, [authorityGeneration]);

  const [bookingContext] = useState(() => {
    const pets = queryClient.getQueryData<Pet[]>(['owner', session?.cacheScope, 'pets']) ?? [];
    const clinic = queryClient.getQueryData<ClinicServiceSnapshot>(['owner', session?.cacheScope, 'clinic-services', context.clinicId, context.locationId]);
    const availability = queryClient.getQueryData<AvailabilitySnapshot>(['owner', session?.cacheScope, 'session', authorityGeneration, 'availability', context.clinicId, context.locationId, context.serviceId]);
    return { pet: pets.find((item) => item.petId === petId), clinic, service: clinic?.services.find((item) => item.serviceId === context.serviceId), slot: availability?.slots.find((item) => item.slotId === context.slotId && item.expectedVersion === context.expectedSlotVersion), availability };
  });
  const { pet, clinic, service, slot, availability } = bookingContext;
  const complete = Boolean(session && pet && clinic && service && availability && slot);
  const command = useMemo(() => ({ petId, ...context }), [context, petId]);

  const submit = async () => {
    if (!session || !complete || inFlight.current || result) return;
    inFlight.current = true; setSending(true); setFailure(null);
    const request = ++generation.current;
    try {
      const created = await bookingApi.create(session.opaqueCredential, command, idempotencyKey.current);
      if (generation.current === request) {
        setResult(created);
        setRefreshing(true);
        try {
          const current = await bookingApi.read(session.opaqueCredential, created.holdId);
          if (generation.current === request) setSnapshot(current);
        } catch {
          if (generation.current === request) setRefreshFailed(true);
        } finally {
          if (generation.current === request) setRefreshing(false);
        }
      }
    } catch (error) {
      if (generation.current !== request) return;
      if (error instanceof ApiError && error.safeCode === 'BOOKING_STATE_CONFLICT') setFailure('conflict');
      else if (error instanceof ApiError && error.safeCode === 'IDEMPOTENCY_CONFLICT') setFailure('identity');
      else if ((error instanceof ApiError && error.status === 409) || (typeof error === 'object' && error !== null && (error as { status?: unknown }).status === 409)) setFailure('conflict');
      else if (error instanceof ApiError && (error.kind === 'TIMEOUT' || error.kind === 'NETWORK')) setFailure('uncertain');
      else setFailure('technical');
    } finally {
      if (generation.current === request) setSending(false);
      inFlight.current = false;
    }
  };

  const refreshStatus = async () => {
    if (!session || !result || refreshing) return;
    const request = ++generation.current;
    setRefreshing(true); setRefreshFailed(false);
    try {
      const current = await bookingApi.read(session.opaqueCredential, result.holdId);
      if (generation.current === request) setSnapshot(current);
    } catch {
      if (generation.current === request) setRefreshFailed(true);
    } finally {
      if (generation.current === request) setRefreshing(false);
    }
  };

  const currentStatus = snapshot?.status ?? result?.status;
  useEffect(() => {
    if (!session || !result || refreshing || !['PENDING_CONFIRMATION','CONFIRMED'].includes(currentStatus ?? '')) return;
    const timer = setTimeout(() => {
      if (AppState.currentState === 'active') void refreshStatus();
    }, 15000);
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') void refreshStatus();
    });
    return () => { clearTimeout(timer); listener.remove(); };
  }, [session?.opaqueCredential, result, currentStatus, refreshing, authorityGeneration]);

  if (result) {
    const pendingConfirmation = (snapshot?.status ?? result.status) === 'PENDING_CONFIRMATION';
    return (
      <ClinicDecisionLayout
        eyebrow="Заявка отправлена"
        title="Заявка передана в клинику"
        subtitle={pendingConfirmation ? 'Заявка сохранена. Статус обновляется автоматически, пока экран открыт.' : 'Проверьте решение клиники и доступные действия.'}
        onBack={() => {
          generation.current += 1;
          onBack();
        }}
      >
        <BookingProgress current={4} facts={[snapshot?.statusTitle ?? 'Заявка отправлена']} />
        <View
          style={{
            padding: 16,
            gap: 8,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: 'rgba(20,154,87,.22)',
            backgroundColor: decisionColors.greenSoft,
          }}
        >
          <Text style={{ ...t.typography.caption, color: decisionColors.green, fontWeight: '800', textTransform: 'uppercase' }}>
            Что дальше
          </Text>
          <Text style={{ ...t.typography.sectionTitle, color: decisionColors.ink }}>{snapshot?.statusTitle ?? 'Ожидает подтверждения клиникой'}</Text>
          <Text style={{ ...t.typography.secondaryBody, color: decisionColors.muted }}>
            {snapshot?.safeDescription ?? 'Клиника ещё не подтвердила выбранное время.'}
          </Text>
          {pendingConfirmation ? <Text style={{ ...t.typography.body, color: decisionColors.ink, fontWeight: '800' }}>Ехать пока не нужно.</Text> : null}
        </View>
        <DecisionPanel>
          <DecisionHeading
            kicker="Текущий статус"
            title={snapshot?.statusTitle ?? 'Заявка отправлена'}
            detail={snapshot?.safeDescription ?? 'Это ещё не подтверждённая запись. Финальный статус приходит от клиники.'}
          />
          <FactRow>
            <Fact tone="positive">Заявка сохранена</Fact>
            <Fact>{pendingConfirmation ? 'Ожидает ответа клиники' : snapshot?.statusTitle ?? 'Статус обновлён'}</Fact>
          </FactRow>
          <Text style={{ ...t.typography.secondaryBody, color: decisionColors.muted }}>
            {snapshot?.status === 'PENDING_CONFIRMATION' || (!snapshot && result.status === 'PENDING_CONFIRMATION') ? 'Это ещё не подтверждённая запись.' : snapshot?.safeDescription}
          </Text>
          {pet && clinic && service && slot ? <View style={{ gap: 7 }}>
            <ReviewRow label="Питомец" text={`Питомец: ${pet.name}`} />
            <ReviewRow label="Клиника" text={`Клиника: ${clinic.name} · ${clinic.address}`} />
            <ReviewRow label="Услуга" text={`Услуга: ${service.name}`} />
            <ReviewRow label="Дата и время" text={`Дата и время: ${slot.localDate} · ${slot.localTime}`} />
            <ReviewRow label="Ориентировочная стоимость" text={`Ориентировочная стоимость: ${formatMoney(service.price.amount, service.price.currency)}`} />
          </View> : null}
          {refreshFailed ? <StateMessage kind="error" title="Не удалось обновить статус. Последний полученный статус сохранён." /> : null}
          <Button label={refreshing ? 'Обновляем…' : 'Обновить статус'} variant="secondary" disabled={refreshing} onPress={() => { void refreshStatus(); }} />
          {['REJECTED','EXPIRED','CANCELLED'].includes(currentStatus ?? '') ?
            <Button label="Выбрать другое время" onPress={onConflict}/> : null}
          <Button label="На главную" onPress={onHome} />
        </DecisionPanel>
      </ClinicDecisionLayout>
    );
  }

  return (
    <ClinicDecisionLayout
      eyebrow="Проверка записи"
      title="Проверьте заявку"
      subtitle="Питомец, клиника, услуга и время — в одном месте перед отправкой."
      onBack={() => {
        generation.current += 1;
        onBack();
      }}
    >
      <BookingProgress current={4} facts={pet && clinic && service ? [`Питомец: ${pet.name}`, `Клиника: ${clinic.name}`, `Услуга: ${service.name}`] : []} />
      {!complete ? (
        <StateMessage
          kind="error"
          title="Данные записи устарели. Вернитесь и выберите время заново."
          action={<Button label="Выбрать другое время" onPress={onConflict} />}
        />
      ) : (
        <ResponsiveColumns
          primary={
            <DecisionPanel>
              <DecisionHeading
                kicker="Что отправим в клинику"
                title={`${pet!.name} · ${service!.name}`}
                detail={`${clinic!.name} · ${slot!.localDate} · ${slot!.localTime}`}
              />
              <View style={{ gap: 8 }}>
                <ReviewRow label="Питомец" text={`Питомец: ${pet!.name}`} />
                <ReviewRow label="Клиника" text={`Клиника: ${clinic!.name}`} />
                <ReviewRow label="Услуга" text={`Услуга: ${service!.name}`} />
                <ReviewRow label="Ориентировочная стоимость" text={`Ориентировочная стоимость: ${formatMoney(service!.price.amount, service!.price.currency)}`} />
                <ReviewRow label="Дата и время" text={`Дата и время: ${slot!.localDate} · ${slot!.localTime}`} />
              </View>
              <View
                style={{
                  padding: 12,
                  gap: 4,
                  borderRadius: 14,
                  backgroundColor: decisionColors.greenSoft,
                }}
              >
                <Text style={{ ...t.typography.caption, color: decisionColors.green, fontWeight: '800' }}>
                  После отправки
                </Text>
                <Text style={{ ...t.typography.secondaryBody, color: decisionColors.ink }}>
                  Статус заявки останется в VetHelp — не придётся звонить и узнавать, приняла ли её клиника.
                </Text>
              </View>
            </DecisionPanel>
          }
          secondary={
            <DecisionPanel>
              <DecisionHeading
                kicker="Следующий шаг"
                title="Всё готово к отправке"
                detail="Отправьте один раз. Если связь прервётся, VetHelp безопасно проверит эту же заявку, а не создаст новую."
              />
              {failure === 'conflict' ? (
                <StateMessage kind="error" title="Это время уже недоступно. Выберите другое." action={<Button label="Выбрать другое время" onPress={onConflict} />} />
              ) : null}
              {failure === 'identity' ? (
                <StateMessage kind="error" title="Данные заявки изменились. Вернитесь к выбору и начните отправку заново." action={<Button label="Вернуться к выбору" onPress={onBack} />} />
              ) : null}
              {failure === 'uncertain' ? <StateMessage kind="error" title="Не удалось получить ответ. Безопасно проверьте заявку повторно." /> : null}
              {failure === 'technical' ? <StateMessage kind="error" title="Не удалось отправить заявку. Повторите попытку." /> : null}
              <Button
                label={sending ? 'Отправляем…' : failure === 'uncertain' ? 'Проверить заявку' : 'Отправить заявку'}
                disabled={sending || failure === 'conflict' || failure === 'identity'}
                onPress={() => { void submit(); }}
              />
              <Button
                label="Назад к времени"
                variant="ghost"
                disabled={sending}
                onPress={() => { generation.current += 1; onBack(); }}
              />
            </DecisionPanel>
          }
        />
      )}
    </ClinicDecisionLayout>
  );
}

function ReviewRow({ label, text }: { label: string; text: string }) {
  return (
    <View style={{ paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: decisionColors.border, gap: 2 }}>
      <Text style={{ ...t.typography.caption, color: decisionColors.muted }}>{label}</Text>
      <Text accessibilityLabel={text} style={{ ...t.typography.body, fontWeight: '700', color: decisionColors.ink }}>
        {text}
      </Text>
    </View>
  );
}
