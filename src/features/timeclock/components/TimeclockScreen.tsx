// Pantalla Reloj de horas: Mi reloj (con barra de marcado fija), Aprobar y Costos según permisos.
import React, { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { useTimeclockScreen } from '../hooks/use-timeclock-screen';
import { ClockBar } from './ClockBar';
import { ClockStatus } from './ClockStatus';
import { ConfirmOutSheet } from './ConfirmOutSheet';
import { CostSection } from './CostSection';
import { MyHours } from './MyHours';
import { RatesSection } from './RatesSection';
import { ReviewSection } from './ReviewSection';
import { TabBar, type TabOption } from './TabBar';

type Tab = 'clock' | 'review' | 'costs';

export function TimeclockScreen() {
  const t = useTimeclockScreen();
  const [requestedTab, setTab] = useState<Tab>('clock');
  const [confirmOut, setConfirmOut] = useState(false);
  const projectName = t.projects.find((p) => p.id === t.activeProjectId)?.name ?? '';

  const tabs: TabOption<Tab>[] = [
    ...(t.canClock ? [{ value: 'clock' as const, label: 'Mi reloj' }] : []),
    ...(t.canApprove ? [{ value: 'review' as const, label: 'Aprobar', badge: t.pending.length }] : []),
    ...(t.canViewCosts ? [{ value: 'costs' as const, label: 'Costos' }] : []),
  ];
  const tab = tabs.some((x) => x.value === requestedTab) ? requestedTab : (tabs[0]?.value ?? 'clock');
  const isOpen = Boolean(t.open || t.localOpen);

  if (t.loading) return <ActivityIndicator style={styles.loader} color={Colors.primary} testID="timeclock-loading" />;

  return (
    <View style={styles.container} testID="timeclock-screen">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={false} onRefresh={t.reload} />}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Reloj de horas</Text>

        <SearchableSelect
          testID="timeclock-project-select"
          label="Obra"
          options={t.projects.map((p) => ({ value: p.id, label: p.name }))}
          value={t.activeProjectId}
          placeholder="Busca y selecciona una obra"
          onChange={t.setActiveProjectId}
          disabled={tab === 'clock' && isOpen}
        />

        {tabs.length > 1 && <TabBar tabs={tabs} value={tab} onChange={setTab} />}

        {tab === 'clock' && (
          <>
            <ClockStatus
              open={t.open}
              localOpenSince={t.localOpen?.deviceAt ?? null}
              queuedCount={t.queuedCount}
              syncing={t.syncing}
              photoUri={t.photo?.uri ?? null}
              onSync={t.reload}
              onClearPhoto={t.clearPhoto}
            />
            <MyHours entries={t.mine} />
          </>
        )}

        {tab === 'review' && (
          <ReviewSection
            projectName={projectName}
            entries={t.reviewEntries}
            pending={t.pending}
            dates={t.dates}
            onDatesChange={t.setDates}
            onApproveMany={t.approveMany}
            onAdjust={t.adjustEntry}
            onExportCsv={t.exportCsv}
          />
        )}

        {tab === 'costs' && (
          <>
            <CostSection projectName={projectName} cost={t.cost} />
            <RatesSection rates={t.rates} onSave={t.saveRates} />
          </>
        )}
      </ScrollView>

      {tab === 'clock' && t.canClock && (
        <ClockBar
          isOpen={isOpen}
          canStart={Boolean(t.activeProjectId)}
          phase={t.phase}
          hasPhoto={Boolean(t.photo)}
          onTakePhoto={t.takePhoto}
          onClockIn={t.clockIn}
          onRequestClockOut={() => setConfirmOut(true)}
        />
      )}

      <ConfirmOutSheet
        visible={confirmOut}
        projectName={t.open?.projectName ?? ''}
        since={t.open?.clockInAt ?? t.localOpen?.deviceAt ?? null}
        onCancel={() => setConfirmOut(false)}
        onConfirm={() => {
          setConfirmOut(false);
          void t.clockOut();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: Spacing.xxl, width: '100%' },
  loader: { flex: 1, marginTop: Spacing.xxl },
  title: { ...Typography.headline, color: Colors.text },
});
