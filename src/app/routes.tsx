import type { RouteObject } from 'react-router';
import { HomePage } from '@/features/home/HomePage';
import { FootworkPage } from '@/features/footwork/FootworkPage';
import { LessonPage, ResumeRedirect } from '@/features/lessons/LessonPage';
import { ProgressPage } from '@/features/progress/ProgressPage';
import { AppLayout } from './App';
import { NotFound } from './NotFound';
import { RouteError } from './RouteError';

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'lessons', element: <ResumeRedirect /> },
      { path: 'lessons/:lessonId', element: <LessonPage /> },
      { path: 'footwork', element: <FootworkPage /> },
      { path: 'progress', element: <ProgressPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];
