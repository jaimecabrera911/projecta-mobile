import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { PublicQuoteForm } from '@/features/public-quote/PublicQuoteForm';

export default function PublicQuoteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <PublicQuoteForm code={code} />;
}
