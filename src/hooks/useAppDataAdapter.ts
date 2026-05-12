// Adapter hook that wraps Firebase hook with the old useAppData API
// This allows gradual migration of pages to use Firebase
import { useFirebaseAppData } from './useFirebaseAppData';

export function useAppData() {
  const firebase = useFirebaseAppData();

  return {
    lessons: firebase.lessons,
    tasks: firebase.tasks,
    completions: firebase.completions,
    attendance: firebase.attendance,
    quran: firebase.quran,
    settings: firebase.settings,
    loaded: firebase.loaded,
    
    // Wrapper methods for backward compatibility
    updateLessons: firebase.updateLessons,
    updateTasks: firebase.updateTasks,
    updateSettings: firebase.updateSettings,
    toggleCompletion: firebase.toggleCompletion,
    isCompletedToday: firebase.isCompletedToday,
    toggleAttendance: firebase.toggleAttendance,
    isAttendedOnDate: firebase.isAttendedOnDate,
    addQuranEntry: firebase.addQuranEntry,
    deleteLesson: firebase.deleteLesson,
    deleteTask: firebase.deleteTask,
  };
}

// Re-export from storage for utility functions that don't need user context
export { todayKey } from '@/lib/storage';
