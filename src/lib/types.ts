/* The lesson data model. TypeScript rejects typos in element ids at compile time;
   tests/lessons.test.ts checks the rules a type can't (one right answer, valid markup, ...). */

/** Anchor points on the stage that bubbles and flows can attach to. */
export type PosId =
  | 'user' | 'api' | 'etcd' | 'sched' | 'ctrl'
  | 'k1' | 'p1' | 'k2' | 'p2' | 'np-placed' | 'k3' | 'p3' | 'np-pending';

/** Elements that can be highlighted (everything else dims). */
export type ElId = 'user' | 'api' | 'etcd' | 'sched' | 'ctrl' | 'k1' | 'k2' | 'k3' | 'p1' | 'p2' | 'p3' | 'np';

export type Waypoint = PosId | readonly [x: number, y: number];
export type IconName = 'service' | 'client' | 'cloud' | 'api' | 'etcd' | 'sched' | 'ctrl' | 'kubelet' | 'pod' | 'deploy' | 'replicaset' | 'job' | 'node' | 'endpoints' | 'sa';
export type Side = 'top' | 'bottom' | 'left' | 'right';

/** [command, output]. Both are inline markup (see lib/markup.ts). */
export type TermTab = readonly [cmd: string, out: string];

export interface Bubble {
  at: Waypoint;
  /** Width as a percentage of the stage (default ~27). */
  width?: number;
  who: string;
  side?: Side;
  dx?: number;
  dy?: number;
  /** Which tab is open first (defaults to the first one). */
  tab?: string;
  tabs: Record<string, TermTab>;
}

export type PodState = 'running' | 'pending' | 'terminating' | 'crashing';

/** One ReplicaSet panel on the workload stage. */
export interface RsRow {
  /** Which panel this is, for highlighting. */
  id: 'old' | 'new';
  /** `bare` draws Pods with no owner. */
  kind?: 'rs' | 'bare';
  name: string;
  image: string;
  /** How many Pods this ReplicaSet wants (empty slots are drawn dashed). */
  want: number;
  pods: PodState[];
}

export interface DeployInfo { name: string; image: string; replicas: number }

export interface SvcPod {
  name: string;
  /** Second line under the name: an IP address or a label. */
  sub?: string;
  state: 'running' | 'notready' | 'pending' | 'terminating';
  /** False when its labels do not match the Service selector (default true). */
  match?: boolean;
  /** A small verdict shown next to the Pod, such as a label check: ✓ matches / ✕ no match. */
  check?: { ok: boolean; text: string };
}

/** One picture of the service stage. */
export interface SvcView {
  client?: { label: string; outside?: boolean };
  /** How outside traffic gets in. */
  entry?: 'nodeport' | 'loadbalancer';
  svc?: { name: string; type: 'ClusterIP' | 'NodePort' | 'LoadBalancer'; addr: string; selector: string };
  /** A small caption on the Service-to-Pod link, such as the ports. */
  portNote?: string;
  pods: SvcPod[];
  /** Index of the Pod the current request reaches. */
  hit?: number;
  /** The request is sent to a Pod IP that no longer exists, or to a Service with no Pods. */
  fail?: boolean;
  /** What the client is calling, written above its arrow. */
  calls?: string;
  dim?: ('client' | 'svc' | 'pods')[];
}

/** One cell of the lifecycle timeline. Which values are allowed depends on the row (see LifeView). */
export type LifeCell = '' | 'start' | 'run' | 'restart' | 'stop' | 'gone' | 'ok' | 'fail' | 'skip' | 'on' | 'off' | 'drop';
/** One picture of the lifecycle stage: a time line, one column per tick.
    container: start | run | restart | stop | gone.  probes: ok | fail | skip (not running yet).
    traffic: on (receives requests) | off (kept out) | drop (a request lands on a container that is stopping). */
export interface LifeView {
  container: LifeCell[];
  startup: LifeCell[];
  readiness: LifeCell[];
  liveness: LifeCell[];
  traffic: LifeCell[];
  /** Rows to show. A probe that is not configured is left out. */
  rows?: ('startup' | 'readiness' | 'liveness')[];
  /** Short note written under the time line, for example the settings in force. */
  note?: string;
}
export const LIFE_COLUMNS = 12;

/** The journey of a Pod, from "scheduled" to "reachable". */
export const TRI_STAGES = ['Scheduled', 'Image pulled', 'Config ready', 'Running', 'Ready', 'Reachable'] as const;
/** One card in a debugging trail. */
export interface TriCard { kind: 'symptom' | 'check' | 'finding' | 'fix'; title: string; lines?: string[] }
/** One picture of the triage stage: how far the Pod got, and the trail of what you did about it. */
export interface TriView {
  /** One entry per TRI_STAGES: passed, failed, or not looked at yet. */
  stages: ('ok' | 'fail' | 'todo')[];
  cards: TriCard[];
}

/** A Pod sitting on a node, with what it reserved (requests). */
export interface SchedPod { name: string; cpu: number; mem: number; state?: 'running' | 'oom'; new?: boolean }
export interface SchedNode {
  name: string;
  labels?: string;
  taint?: string;
  /** Capacity in millicores and MiB. */
  cpu: number;
  mem: number;
  pods: SchedPod[];
  /** The scheduler's verdict on this node for the Pod being placed. */
  verdict?: { ok: boolean; text: string };
}
/** A usage-versus-limit meter shown for the Pod being studied. */
export interface SchedMeter { label: string; use: number; limit: number; unit: string; over?: boolean }
/** One picture of the scheduling stage: the Pod being placed above, nodes with capacity bars below. */
export interface SchedView {
  nodes: SchedNode[];
  pod?: { name: string; req?: string; extra?: string; state: 'pending' | 'placed' | 'oom' | 'throttled' | 'running'; meters?: SchedMeter[] };
  /** Index of the node the Pod is sent to. */
  to?: number;
  fail?: boolean;
}

/** One routing rule of an Ingress. */
export interface IngRule { host?: string; path?: string; to: string; hit?: boolean; bad?: boolean }
/** A Service with the Pods behind it, on the ingress stage. */
export interface IngSvc { name: string; tag?: string; pods: SvcPod[] }

/** One picture of the ingress stage: client, Ingress with its rules, Services, Pods. */
export interface IngView {
  client: { label: string };
  /** Written above the client, e.g. the URL it calls. */
  calls?: string;
  /** Without an Ingress the client calls each Service directly. */
  ingress?: { name: string; controller: boolean; ctrlName?: string; tls?: string };
  rules?: IngRule[];
  svcs: IngSvc[];
  /** The request reaches this Service (and Pod, when given). */
  hit?: { svc: number; pod?: number };
  /** Where the request stops: at the Ingress or at the Service. */
  fail?: 'ingress' | 'svc';
  failText?: string;
}

export interface CfgEntry { k: string; v: string; masked?: boolean; changed?: boolean; bad?: boolean }
export interface CfgSource { id: 'cm' | 'secret'; name: string; kind: 'ConfigMap' | 'Secret'; entries: CfgEntry[] }
/** A line inside the Pod: an environment variable or a file. */
export interface CfgRow { k: string; v: string; from?: 'cm' | 'secret'; stale?: boolean; missing?: boolean; masked?: boolean }

/** One picture of the config stage: ConfigMap/Secret cards on the left, a Pod on the right. */
export interface CfgView {
  sources: CfgSource[];
  pod: {
    name: string;
    image: string;
    state: 'running' | 'creating' | 'error' | 'restarting';
    env: CfgRow[];
    files: CfgRow[];
    mountDir?: string;
  };
  /** Which part of the Pod receives a moving value from its source. */
  flow?: 'env' | 'files';
  dim?: ('cm' | 'secret' | 'env' | 'files')[];
}

/** One picture of a stage. A scene can play a list of them in a loop. */
export interface Frame {
  deploy?: DeployInfo;
  rows?: RsRow[];
  svc?: SvcView;
  cfg?: CfgView;
  ing?: IngView;
  sched?: SchedView;
  tri?: TriView;
  life?: LifeView;
  hl?: ('deploy' | 'old' | 'new')[];
  /** Short line shown under the diagram while this frame is on screen. */
  caption?: string;
}

export interface Scene {
  /** Workload stage only. */
  deploy?: DeployInfo;
  rows?: RsRow[];
  hl?: ('deploy' | 'old' | 'new')[];
  caption?: string;
  svc?: SvcView;
  cfg?: CfgView;
  ing?: IngView;
  sched?: SchedView;
  tri?: TriView;
  life?: LifeView;
  /** Looping animation: each frame replaces deploy/rows/hl/caption in turn. */
  frames?: Frame[];
  /** Milliseconds per frame (default 1500). */
  frameMs?: number;
  focus?: ElId[];
  newpod?: 'pending' | 'placed' | 'running';
  flows?: Waypoint[][];
  bubbles?: Bubble[];
  /** [running, pending] shown in the status chip. */
  pods?: readonly [running: number, pending: number];
}

/** A small terminal shown inside the article, as a worked example. */
export interface Example {
  who: string;
  tab?: string;
  tabs: Record<string, TermTab>;
  /** Steps lessons: the stage element the "inspect" chip sits on. */
  at?: Waypoint;
  /** Which side of that element the terminal opens on (default right). */
  side?: Side;
}

/** A short aside shown under the text: a tip, a fun fact, or a plain-words version. */
export interface Tip { kind: 'tip' | 'fun' | 'simple'; text: string }

export interface Step {
  label: string;
  kind: 'CONCEPT' | 'PROBLEM' | 'RECAP';
  title: string;
  /** Paragraphs of the explanation (inline markup). Explain, don't list. */
  body: string[];
  example?: Example;
  tips?: Tip[];
  /** Show the interactive rolling-update playground under the text. */
  playground?: boolean;
  /** Learn mode shows only the highlights and flows. Terminal bubbles appear in Practice. */
  scene: Scene;
}

export interface Option { t: string; ok?: boolean; why: string }

export interface Question {
  title: string;
  /** Index of the lesson step to link back to. */
  review: number;
  prompt: string;
  scene: Scene;
  options: Option[];
}

interface LessonBase {
  id: string;
  title: string;
  sub: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  minutes: number;
  docs: { label: string; url: string };
}

/** Guided walkthrough on the cluster stage, with an optional Practice quiz. */
export interface StepsLesson extends LessonBase {
  format: 'steps';
  /** `cluster` (default) draws the whole cluster. `workload` draws a Deployment, its ReplicaSets and their Pods. `service` draws a client, a Service and the Pods behind it. `config` draws ConfigMap and Secret cards feeding a Pod. */
  stage?: 'cluster' | 'workload' | 'service' | 'config' | 'ingress' | 'sched' | 'triage' | 'lifecycle';
  steps: Step[];
  practice: Question[];
}

export interface ExplorerItem {
  id: string;
  /** Short name on the stage hexagon. */
  label: string;
  /** Full name in the panel heading. */
  name: string;
  icon: IconName;
  /** Position on the stage (viewBox 960x600), inside the frame. */
  x: number;
  y: number;
  kicker: string;
  watches: string;
  acts: string;
  body: string[];
  example: Example;
  tips?: Tip[];
}

/** Free exploration: click any item on the stage and the side panel switches to it. */
export interface ExplorerLesson extends LessonBase {
  format: 'explorer';
  frame: string;
  intro: Intro;
  items: ExplorerItem[];
  links: { from: string; to: string; label: string }[];
}

/** One clickable thing in an explorer/document lesson, as the shared side panel shows it. */
export interface Detail {
  id: string;
  label: string;
  /** Heading in the panel (defaults to label). */
  name?: string;
  kicker: string;
  pair: [label: string, value: string][];
  body: string[];
  tips?: Tip[];
}

export interface Intro { title: string; body: string[]; tips?: Tip[] }

export interface DocField {
  id: string;
  label: string;
  kicker: string;
  writer: string;
  needed: string;
  body: string[];
  tips?: Tip[];
  /** 1-based inclusive line ranges this field covers (may be several). */
  lines: [from: number, to: number][];
  example: Example;
}

/** A read-only file whose parts you click to understand (a manifest, for example). */
export interface DocumentLesson extends LessonBase {
  format: 'document';
  file: string;
  /** One string per line of the file (plain text, not markup). */
  yaml: string[];
  /** 1-based line where Kubernetes-written (ghost) lines begin. */
  ghostFrom: number;
  intro: Intro;
  fields: DocField[];
}

export type Lesson = StepsLesson | ExplorerLesson | DocumentLesson;
