import {designTokens as d} from '@/ui/owner-theme';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import {OwnerBrand} from '@/ui/OwnerLayout';
import { Button, Field, Screen } from '@/ui/primitives';

import { useAuthJourney } from '@/auth/AuthJourneyProvider';

const COPY = {
  INVALID_PHONE: 'Введите номер в международном формате, например +79991234567.',
  INVALID_OTP: 'Код не подошёл. Проверьте цифры и попробуйте снова.',
  EXPIRED: 'Срок действия кода истёк. Запросите новый код.',
  RATE_LIMITED: 'Сейчас повторить нельзя. Попробуйте после указанного времени.',
  DELIVERY_UNAVAILABLE: 'Не удалось подтвердить отправку кода. Повторите попытку позже.',
  TEMPORARY_FAILURE: 'Не удалось выполнить операцию. Проверьте соединение и повторите.',
  CHALLENGE_CONFLICT: 'Этот код больше не активен. Начните вход заново.',
} as const;

export default function PublicHomeScreen() {
  const auth = useAuthJourney();
  const otpStub = __DEV__ && process.env.EXPO_PUBLIC_AUTH_OTP_STUB === 'true';
  const stubCode = process.env.EXPO_PUBLIC_AUTH_OTP_STUB_CODE;
  const stubHint = otpStub && /^\d{6}$/.test(stubCode ?? '') ? stubCode : undefined;
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (auth.phase !== 'otp') return undefined;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [auth.phase]);

  if (auth.phase === 'idle') return (
    <Screen title="Вход в Vetora" layout="auth"><View style={{alignItems:'center',gap:d.space.section,paddingTop:d.space.page,paddingBottom:d.space.section}}><OwnerBrand/><Text accessibilityRole="header" style={{fontSize:d.type.title.size,lineHeight:d.type.title.line,fontWeight:'700',letterSpacing:-.6,textAlign:'center',color:'#17233a'}}>Забота о питомце{`\n`}в одном месте</Text><Text style={{fontSize:d.type.body.size,lineHeight:d.type.body.line,textAlign:'center',color:'#596980'}}>Питомцы, запись в клинику и история здоровья.</Text></View><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:'#596980'}}>Вы можете начать запись до входа.</Text>
      <Button label="Начать запись" onPress={() => auth.start({ kind: 'START_BOOKING' })}/>
      <Button label="Войти" variant="secondary" onPress={() => auth.start()}/>
    </Screen>
  );

  const otpPhase = auth.phase === 'otp' || auth.phase === 'verifying' || auth.phase === 'resending' || auth.phase === 'conflict';
  const loading = auth.phase === 'requesting' || auth.phase === 'verifying' || auth.phase === 'resending';
  const resendAt = auth.challenge ? Date.parse(auth.challenge.resendAvailableAt) : Number.POSITIVE_INFINITY;
  const resendSeconds = now === 0 ? 1 : Math.max(0, Math.ceil((resendAt - now) / 1_000));
  const expired = auth.challenge ? now > 0 && now >= Date.parse(auth.challenge.expiresAt) : false;

  return (
    <Screen layout="auth" title={otpPhase ? 'Введите код' : 'Вход в Vetora'} onBack={auth.phase==='conflict'?()=>auth.start():auth.cancel} backLabel={auth.phase==='conflict'?'Начать вход заново':'Назад'} backDisabled={loading} footer={!otpPhase?<Button label={loading?'Запрашиваем код…':'Получить код'} disabled={loading} onPress={()=>{void auth.requestOtp();}}/>:undefined}>
      {otpStub?<Text accessibilityRole="alert">Тестовый OTP: сообщения не отправляются.{stubHint?` Код для входа: ${stubHint}.`:''}</Text>:null}
      {otpPhase?<Text>Введите код подтверждения, чтобы открыть своих питомцев и записи.</Text>:<View style={{alignItems:'center',gap:d.space.component,paddingTop:d.space.page,paddingBottom:d.space.component}}><OwnerBrand/><Text accessibilityRole="header" style={{fontSize:d.type.section.size,lineHeight:d.type.section.line,fontWeight:'700',textAlign:'center',color:'#19263d'}}>Забота о питомце{`\n`}в одном месте</Text><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,textAlign:'center',color:'#52657d'}}>Введите номер телефона для доступа к личному кабинету.</Text></View>}
      {!otpPhase ? <>
        <Field label="Номер телефона" autoComplete="tel" keyboardType="phone-pad" editable={!loading} value={auth.phone} onChangeText={auth.setPhone} placeholder="+79991234567"/>
        <View style={{backgroundColor:d.color.infoSurface,borderRadius:12,padding:d.space.control}}><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:d.color.info}}>Подтверждение номера откроет личный кабинет. Если вы здесь впервые, сервер создаст аккаунт.</Text></View>
      </> : <>
        <Field label="Код из сообщения" autoComplete="one-time-code" keyboardType="number-pad" editable={!loading&&auth.phase!=='conflict'} value={auth.code} onChangeText={auth.setCode} maxLength={6}/>
        <Button label={auth.phase==='verifying'?'Проверяем…':'Подтвердить'} disabled={loading||expired||auth.phase==='conflict'} onPress={()=>{void auth.verifyOtp();}}/>
        <Button label={resendSeconds>0?`Отправить снова через ${resendSeconds} с`:'Отправить снова'} variant="secondary" disabled={loading||resendSeconds>0||auth.phase==='conflict'} onPress={()=>{void auth.resendOtp();}}/>
        {auth.phase!=='conflict'?<Button label="Отменить вход" variant="ghost" disabled={loading} onPress={auth.cancel}/>:null}
      </>}
      {loading?<View accessibilityLabel="Выполняем вход" accessibilityRole="progressbar"><ActivityIndicator/></View>:null}
      {auth.message?<Text accessibilityRole="alert">{COPY[auth.message]}{auth.attemptsRemaining!==undefined?` Осталось попыток: ${auth.attemptsRemaining}.`:''}</Text>:null}
      {auth.retryAt?<Text>{`Повторить после ${new Date(auth.retryAt).toLocaleTimeString()}`}</Text>:null}
    </Screen>
  );
}
