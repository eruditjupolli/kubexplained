import type { Lesson } from '../lib/types';
import { clusterAnatomy } from './01-cluster-anatomy';
import { controllers } from './02-controllers';
import { manifestAnatomy } from './03-manifest-anatomy';

/** Lessons that are written. Add new lesson files here. */
export const lessons: Lesson[] = [clusterAnatomy, controllers, manifestAnatomy];

/** The planned course outline. A lesson without an `id` shows as "soon". */
export const course: { title: string; id?: string }[] = [
  { title: 'Cluster anatomy', id: clusterAnatomy.id },
  { title: 'Controllers', id: controllers.id },
  { title: 'Anatomy of a manifest', id: manifestAnatomy.id },
  { title: 'Pods' },
  { title: 'ReplicaSets & Deployments' },
  { title: 'Services' },
  { title: 'ConfigMaps & Secrets' },
  { title: 'Ingress' },
  { title: 'Scheduling & resources' },
  { title: 'Troubleshooting capstone' },
];

export const findLesson = (id: string | undefined): Lesson | undefined => lessons.find(l => l.id === id);
