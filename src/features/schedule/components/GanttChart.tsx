import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { ProjectTask } from '@/stores/task-schedule-store';
import { ganttCss, ganttScript } from './gantt-bundle';

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function orderForGantt(items: ProjectTask[]) {
  const visibleIds = new Set(items.map((item) => item.id));
  const roots = items.filter((item) => !item.parentId || !visibleIds.has(item.parentId));
  return roots.flatMap((root) => [root, ...items.filter((item) => item.parentId === root.id)]);
}

export function GanttChart({ tasks, projectId }: { tasks: ProjectTask[]; projectId: string }) {
  const validTasks = useMemo(
    () =>
      orderForGantt(
        tasks.filter((task) => task.projectId === projectId && validDate(task.startDate) && validDate(task.endDate) && task.endDate >= task.startDate)
      ),
    [projectId, tasks]
  );
  const html = useMemo(() => {
    const serialized = JSON.stringify(validTasks.map(({ id, projectId: itemProjectId, parentId, title, startDate, endDate, progressPct }) => ({
      id, projectId: itemProjectId, parentId, title, startDate, endDate, progressPct,
    }))).replace(/</g, '\\u003c');
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'"><style>${ganttCss} html,body,#root{height:100%;width:100%;margin:0;font-family:system-ui,sans-serif} .wx-gantt{--wx-font-family:system-ui,sans-serif} .wx-scale .wx-cell.gantt-today-cell{background:rgba(249,115,22,.16)!important;color:#C2410C!important;font-weight:700!important;box-shadow:inset 2px 0 0 #F97316;position:relative} .wx-scale .wx-cell.gantt-today-cell::after{content:"Hoy";position:absolute;top:2px;right:4px;font-size:9px;line-height:1;padding:2px 4px;border-radius:4px;background:#F97316;color:#fff;font-weight:700} .wx-area .gantt-today-cell,.wx-chart .gantt-today-cell{background:rgba(249,115,22,.07)!important;box-shadow:inset 2px 0 0 #F97316}</style></head><body><div id="root"></div><script>window.initialGanttTasks=${serialized};</script><script>${ganttScript.replaceAll('</script', '<\\/script')}</script></body></html>`;
  }, [validTasks]);

  if (!validTasks.length) {
    return <View style={styles.empty}><Text style={styles.emptyText}>No hay tareas con fechas válidas para mostrar en el Gantt.</Text></View>;
  }

  return (
    <View style={styles.container} testID="schedule-gantt">
      <WebView
        key={JSON.stringify(validTasks.map(({ id, parentId, title, startDate, endDate, progressPct }) => [id, parentId, title, startDate, endDate, progressPct]))}
        source={{ html }}
        originWhitelist={['*']}
        javaScriptEnabled
        scrollEnabled
        onShouldStartLoadWithRequest={(request) => request.url === 'about:blank' || request.url.startsWith('data:')}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: 420, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.lg, overflow: 'hidden', backgroundColor: Colors.surface, marginBottom: Spacing.lg },
  webview: { flex: 1, backgroundColor: Colors.surface },
  empty: { padding: Spacing.lg, marginBottom: Spacing.lg, backgroundColor: Colors.surface, borderRadius: Radii.lg },
  emptyText: { ...Typography.body, color: Colors.textSecondary },
});
