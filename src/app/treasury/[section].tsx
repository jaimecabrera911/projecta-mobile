import { useLocalSearchParams } from 'expo-router';
import { TreasuryScreen } from '@/features/treasury/components/TreasuryScreen';

export default function TreasuryRoute() {
  const { section } = useLocalSearchParams<{ section: string }>();
  return <TreasuryScreen section={section} />;
}
