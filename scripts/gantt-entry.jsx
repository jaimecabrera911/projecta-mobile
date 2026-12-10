import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Gantt, Willow } from '@svar-ui/react-gantt';
import '@svar-ui/react-gantt/all.css';

const dateFromString = (value) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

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

  const columns = [{ id: 'text', header: 'Actividad', width: 220, flexgrow: 1 }];
  const scales = [
    { unit: 'month', step: 1, format: (date) => date.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }) },
    { unit: 'day', step: 1, format: '%j' },
  ];
  return <Willow fonts={false}><Gantt tasks={tasks} columns={columns} scales={scales} readonly inclusiveEnd cellWidth={48} cellHeight={48} gridWidth={220} /></Willow>;
}

createRoot(document.getElementById('root')).render(<Chart />);
