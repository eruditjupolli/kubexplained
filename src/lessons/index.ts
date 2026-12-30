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
import { probes } from './11-probes';

/** Lessons that are written. Add new lesson files here. */
export const lessons: Lesson[] = [clusterAnatomy, controllers, manifestAnatomy, pods, deployments, services, config, ingress, scheduling, troubleshooting, probes];

export type LevelId = 'beginner' | 'intermediate' | 'advanced';
export interface CourseItem { title: string; id?: string }
/** A track is a subcategory with one purpose: a short, ordered sequence of lessons. */
export interface Track { id: string; title: string; blurb: string; items: CourseItem[] }
export interface Level { id: LevelId; title: Lesson['level']; blurb: string; tracks: Track[] }

/** The course outline: level, then track, then lessons. An item without an `id` shows as "soon".
    Planned topics are in docs/CURRICULUM.md. Titles of lessons that are not built yet may still change. */
export const levels: Level[] = [
  {
    id: 'beginner', title: 'Beginner', blurb: 'The core objects and how to read a cluster. Start here.',
    tracks: [{
      id: 'foundations', title: 'Foundations', blurb: 'From the cluster to troubleshooting, in ten lessons.',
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
    }],
  },
  {
    id: 'intermediate', title: 'Intermediate', blurb: 'Run a real application: state, storage, networking, access and scale.',
    tracks: [
      {
        id: 'workloads', title: 'Workloads', blurb: 'Beyond the Deployment: lifecycle, state and scheduled work.',
        items: [
          { title: 'Probes & the Pod lifecycle', id: probes.id },
          { title: 'Init containers & sidecars' },
          { title: 'StatefulSets' },
          { title: 'DaemonSets, Jobs & CronJobs' },
        ],
      },
      {
        id: 'storage', title: 'Storage', blurb: 'Disks that outlive Pods.',
        items: [{ title: 'Volumes' }, { title: 'PersistentVolumes & claims' }, { title: 'StorageClasses & provisioning' }],
      },
      {
        id: 'networking', title: 'Networking', blurb: 'How Pods talk, and who may talk to whom.',
        items: [{ title: 'The Pod network model' }, { title: 'Cluster DNS' }, { title: 'NetworkPolicy' }, { title: 'Gateway API' }],
      },
      {
        id: 'access', title: 'Organising & access', blurb: 'Share a cluster safely.',
        items: [{ title: 'Namespaces, quotas & limit ranges' }, { title: 'Authentication & RBAC' }, { title: 'ServiceAccounts & Pod identity' }, { title: 'Pod security basics' }],
      },
      {
        id: 'scale', title: 'Scale & delivery', blurb: 'Grow, survive disruption, ship safely.',
        items: [{ title: 'Horizontal Pod Autoscaler' }, { title: 'QoS & eviction' }, { title: 'Disruptions & PodDisruptionBudgets' }, { title: 'Helm & Kustomize' }, { title: 'Release strategies' }],
      },
    ],
  },
  {
    id: 'advanced', title: 'Advanced', blurb: 'How the platform really works, and how to run it at scale.',
    tracks: [
      { id: 'architecture', title: 'Architecture deep dive', blurb: 'The API request path, etcd, controllers, the scheduler and the kubelet.', items: [{ title: 'Life of an API request' }, { title: 'etcd & Raft' }, { title: 'Controllers, informers & work queues' }, { title: 'The scheduler framework' }, { title: 'The kubelet, CRI & the node' }] },
      { id: 'lifecycle', title: 'Lifecycle & garbage collection', blurb: 'Owners, finalizers and what gets cleaned up.', items: [{ title: 'Owners & cascading deletion' }, { title: 'Finalizers & stuck deletion' }] },
      { id: 'adv-networking', title: 'Advanced networking', blurb: 'CNI, kube-proxy and tracing a packet.', items: [{ title: 'CNI in depth' }, { title: 'Services under the hood' }, { title: 'Traffic policy & topology' }, { title: 'Network troubleshooting' }] },
      { id: 'adv-scheduling', title: 'Scheduling & resource management', blurb: 'Preemption, spreading, CPU and memory in depth.', items: [{ title: 'Priority & preemption' }, { title: 'Topology spread & anti-affinity' }, { title: 'CPU in depth' }, { title: 'Memory in depth' }] },
      { id: 'autoscaling', title: 'Autoscaling & KEDA', blurb: 'HPA internals, event-driven scale, scaling nodes.', items: [{ title: 'HPA internals' }, { title: 'The metrics pipeline' }, { title: 'Event-driven scaling with KEDA' }, { title: 'Scaling the nodes' }] },
      { id: 'security', title: 'Advanced security', blurb: 'Identity, admission policy, hardening, secrets.', items: [{ title: 'Identity in depth' }, { title: 'Admission control & policy' }, { title: 'Hardening the workload' }, { title: 'Secrets management' }] },
      { id: 'ha', title: 'HA, reliability & DR', blurb: 'Quorum, upgrades, node failure, SLOs, backup.', items: [{ title: 'A highly available control plane' }, { title: 'Rolling upgrades' }, { title: 'Node failure & graceful shutdown' }, { title: 'Reliability engineering' }, { title: 'Backup & restore' }] },
      { id: 'operators', title: 'CRDs & operators', blurb: 'Extend the API and write correct controllers.', items: [{ title: 'Custom resource definitions' }, { title: 'The operator pattern' }, { title: 'Writing a reconciler' }] },
      { id: 'gitops', title: 'GitOps & platform engineering', blurb: 'Git as the source of truth, and internal platforms.', items: [{ title: 'GitOps principles' }, { title: 'Argo CD & Flux' }, { title: 'Progressive delivery' }, { title: 'Platform engineering' }] },
      { id: 'observability', title: 'Advanced observability', blurb: 'Metrics, alerts, tracing and the control plane.', items: [{ title: 'The metrics model' }, { title: 'Alerting that people trust' }, { title: 'Distributed tracing' }, { title: 'Observing the control plane' }] },
      { id: 'storage-deep', title: 'Storage deep dive', blurb: 'Topology and zones.', items: [{ title: 'Topology & zones' }] },
    ],
  },
];

/** Every outline entry, in order. */
export const course: CourseItem[] = levels.flatMap(l => l.tracks.flatMap(t => t.items));

/** The level and track a lesson belongs to. */
export const levelOf = (id: string): Level | undefined => levels.find(l => l.tracks.some(t => t.items.some(i => i.id === id)));
export const trackOf = (id: string): Track | undefined => levelOf(id)?.tracks.find(t => t.items.some(i => i.id === id));

export const findLesson = (id: string | undefined): Lesson | undefined => lessons.find(l => l.id === id);
