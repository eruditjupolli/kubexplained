import type { Lesson } from '../lib/types';
import { clusterAnatomy } from './01-cluster-anatomy';
import { controllers } from './02-controllers';
import { manifestAnatomy } from './03-manifest-anatomy';
import { pods } from './04-pods';
import { deployments } from './05-deployments';
import { services } from './06-services';
import { config } from './07-config';
import { ingress } from './08-ingress';
import { scheduling } from './09-scheduling';
import { troubleshooting } from './10-troubleshooting';

/** Lessons that are written. Add new lesson files here. */
export const lessons: Lesson[] = [clusterAnatomy, controllers, manifestAnatomy, pods, deployments, services, config, ingress, scheduling, troubleshooting];

/** The planned course outline. A lesson without an `id` shows as "soon". */
export const course: { title: string; id?: string }[] = [
  { title: 'Cluster anatomy', id: clusterAnatomy.id },
  { title: 'Controllers', id: controllers.id },
  { title: 'Anatomy of a manifest', id: manifestAnatomy.id },
  { title: 'Pods', id: pods.id },
  { title: 'ReplicaSets & Deployments', id: deployments.id },
  { title: 'Services', id: services.id },
  { title: 'ConfigMaps & Secrets', id: config.id },
  { title: 'Ingress', id: ingress.id },
  { title: 'Scheduling & resources', id: scheduling.id },
  { title: 'Troubleshooting capstone', id: troubleshooting.id },
];

export const findLesson = (id: string | undefined): Lesson | undefined => lessons.find(l => l.id === id);
