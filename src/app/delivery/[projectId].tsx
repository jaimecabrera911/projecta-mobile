// Pantalla del acta de entrega de una obra.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { deliveryApi, type ActClient, type DeliveryAct } from '@/features/delivery/api';
import { DeliveryActForm } from '@/features/delivery/components/DeliveryActForm';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { useProjectStore } from '@/stores/project-store';
import { Colors, Spacing, Typography } from '@/theme/tokens';

export default function DeliveryActScreen() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const projects = useProjectStore((s) => s.projects);
  const project = projects.find((p) => p.id === projectId);
  const fetchProjects = useProjectStore((s) => s.fetchProjects);
  const [loaded, setLoaded] = useState<{ projectId: string; draft: DeliveryAct | null; client: ActClient }>();

  // Se vuelve a consultar al agregar un contacto.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    deliveryApi.list(projectId).then(
      (res) => res.client && setLoaded({ projectId, draft: res.draft, client: res.client }),
      (err) => notify(errorMessage(err), 'danger')
    );
  }, [projectId, version]);

  const options = projects
    .filter((p) => p.id === projectId || p.status === 'active' || p.status === 'review')
    .map((p) => ({ value: p.id, label: p.name }));

  const back = () => (router.canGoBack() ? router.back() : router.replace(`/projects/${projectId}` as never));

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={back} accessibilityLabel="Volver" testID="act-back">
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Volver a la obra</Text>
      </View>
      {project && loaded?.projectId === projectId ? (
        <DeliveryActForm
          key={project.id}
          projectId={project.id}
          status={project.status}
          projects={options}
          onProjectChange={(id) => router.replace(`/delivery/${id}` as never)}
          client={loaded.client}
          onContactsChanged={async () => setVersion((v) => v + 1)}
          finalAllowed={project.status === 'review'}
          draft={loaded.draft}
          onEmitted={() => {
            void fetchProjects();
            back();
          }}
        />
      ) : (
        <ActivityIndicator style={styles.loading} color={Colors.primary} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.sm, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { ...Typography.bodyBold, color: Colors.textSecondary, flex: 1 },
  loading: { marginTop: Spacing.xl },
});
