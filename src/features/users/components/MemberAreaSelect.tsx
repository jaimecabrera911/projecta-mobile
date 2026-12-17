// src/features/users/components/MemberAreaSelect.tsx
// Selector de área (Administrativa / Ventas / Mano de obra) para formularios de miembros.
import React from 'react';
import { View } from 'react-native';
import { SelectChip } from '@/components/ui/SelectChip';
import { MEMBER_AREA_LABELS, type MemberArea } from '../member-areas';

export interface MemberAreaSelectProps {
  value: MemberArea | '';
  onChange: (value: MemberArea | '') => void;
  disabled?: boolean;
  testID?: string;
}

const OPTIONS: { value: MemberArea | ''; label: string }[] = [
  { value: '', label: 'Sin área' },
  ...(Object.keys(MEMBER_AREA_LABELS) as MemberArea[]).map((value) => ({
    value,
    label: MEMBER_AREA_LABELS[value],
  })),
];

export function MemberAreaSelect({
  value,
  onChange,
  disabled = false,
  testID = 'member-area-select',
}: MemberAreaSelectProps) {
  return (
    <View
      pointerEvents={disabled ? 'none' : 'auto'}
      style={disabled ? { opacity: 0.6 } : undefined}
      testID={testID}
    >
      <SelectChip<MemberArea | ''>
        label="Área"
        options={OPTIONS}
        selectedValue={value}
        onSelect={onChange}
        testID={`${testID}-chips`}
      />
    </View>
  );
}
