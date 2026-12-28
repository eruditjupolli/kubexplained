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

export type LevelId = 'beginner' | 'intermediate' | 'advanced';
export interface CourseItem { title: string; id?: string }
export interface Level { id: LevelId; title: Lesson['level']; blurb: string; items: CourseItem[] }

/** The course outline, by level. An item without an `id` shows as "soon".
    The intermediate and advanced topics are placeholders: rename, reorder or replace them when those levels are planned. */
export const levels: Level[] = [
  {
    id: 'beginner', title: 'Beginner', blurb: 'The core objects and how to read a cluster. Start here.',
    items: [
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
    ],
  },
  {
    id: 'intermediate', title: 'Intermediate', blurb: 'Storage, state, access and scale. Needs the beginner lessons.',
    items: [
      { title: 'Volumes & PVCs' },
      { title: 'StatefulSets' },
      { title: 'Jobs & CronJobs' },
      { title: 'Autoscaling' },
      { title: 'RBAC & ServiceAccounts' },
      { title: 'NetworkPolicies' },
    ],
  },
  {
    id: 'advanced', title: 'Advanced', blurb: 'Extending, securing and running clusters in production.',
    items: [
      { title: 'Custom resources & operators' },
      { title: 'Observability' },
      { title: 'Security hardening' },
      { title: 'Cluster upgrades & backups' },
      { title: 'GitOps & Helm' },
    ],
  },
];

/** Every outline entry, in order. */
export const course: CourseItem[] = levels.flatMap(l => l.items);

/** The level a lesson belongs to. */
export const levelOf = (id: string): Level | undefined => levels.find(l => l.items.some(i => i.id === id));

export const findLesson = (id: string | undefined): Lesson | undefined => lessons.find(l => l.id === id);
