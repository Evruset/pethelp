import type { PropsWithChildren } from 'react';
import { ScrollViewStyleReset } from 'expo-router/html';

// Expo SDK 57 static root document; web only. Native journeys keep their existing layout.
export default function RootDocument({ children }: PropsWithChildren) {
  return <html lang="ru">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
      <title>VetHelp — питомцы и записи в клинику</title>
      <ScrollViewStyleReset />
    </head>
    <body>{children}</body>
  </html>;
}
