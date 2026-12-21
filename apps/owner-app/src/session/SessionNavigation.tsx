import {Button,Screen,StateMessage} from '@/ui/primitives';
import {useState} from 'react';
import {PublicAggregator} from '@/guest/PublicAggregator';
import { Stack } from 'expo-router';
import { View } from 'react-native';

import { useSession } from './SessionProvider';

export function SessionNavigation() {
  const [browsePublic,setBrowsePublic]=useState(false);
  const { status, retryValidation } = useSession();
  if (status === 'bootstrapping' || status === 'transitioning') {
    return (
      <Screen title="VetHelp" navigation={false}><View accessibilityLabel="Проверяем сессию" accessibilityRole="progressbar"><StateMessage kind="loading" title="Проверяем сессию"/></View></Screen>
    );
  }
  if(status==='recovering'&&browsePublic)return <PublicAggregator onOwnerHome={()=>setBrowsePublic(false)}/>;
  if(status==='recovering') return <Screen title="Вход в Vetora" layout="auth" navigation={false}><StateMessage kind="error" title="Не удалось проверить вход"/><Button label="Повторить" onPress={()=>void retryValidation()}/><Button label="Продолжить без входа" variant="secondary" onPress={()=>setBrowsePublic(true)}/></Screen>;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={status === 'public'}>
        <Stack.Screen name="(public)" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'authenticated'}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}
