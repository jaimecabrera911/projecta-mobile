import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Gantt, Willow } from '@svar-ui/react-gantt';
import '@svar-ui/react-gantt/all.css';

const dateFromString = (value) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

function Chart() {
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    window.setGanttTasks = (items) => {
      const ids = new Set(items.map((item) => item.id));
      setTasks(items.map((item) => ({
        id: item.id,
        text: item.title,
        start: dateFromString(item.startDate),
        end: dateFromString(item.endDate),
        progress: item.progressPct,
        parent: item.parentId && ids.has(item.parentId) ? item.parentId : 0,
        open: true,
        type: items.some((child) => child.parentId === item.id) ? 'summary' : 'task',
      })));
    };
    window.setGanttTasks(window.initialGanttTasks || []);
  }, []);

  const today = useMemo(() => startOfDay(new Date()), []);

  const { rangeStart, rangeEnd } = useMemo(() => {
    if (!tasks.length) {
      return { rangeStart: addDays(today, -3), rangeEnd: addDays(today, 7) };
    }
    let minStart = tasks[0].start;
    let maxEnd = tasks[0].end;
    for (const task of tasks) {
      if (task.start < minStart) minStart = task.start;
      if (task.end > maxEnd) maxEnd = task.end;
    }
    const maxGapMs = 60 * 24 * 60 * 60 * 1000;
    const includeTodayStart = today < minStart && minStart - today <= maxGapMs ? addDays(today, -1) : minStart;
    const includeTodayEnd = today > maxEnd && today - maxEnd <= maxGapMs ? addDays(today, 2) : maxEnd;
    return { rangeStart: includeTodayStart, rangeEnd: includeTodayEnd };
  }, [tasks, today]);

  const columns = [{ id: 'text', header: 'Actividad', width: 220, flexgrow: 1 }];
  const scales = [
    { unit: 'month', step: 1, format: (date) => date.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }) },
    { unit: 'day', step: 1, format: '%j' },
  ];
  const highlightTime = (date, unit) => (unit === 'day' && isSameDay(date, today) ? 'gantt-today-cell' : '');

  return (
    <Willow fonts={false}>
      <Gantt
        tasks={tasks}
        columns={columns}
        scales={scales}
        start={rangeStart}
        end={rangeEnd}
        highlightTime={highlightTime}
        readonly
        inclusiveEnd
        cellWidth={48}
        cellHeight={48}
        gridWidth={220}
      />
    </Willow>
  );
}

createRoot(document.getElementById('root')).render(<Chart />);
