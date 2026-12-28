# Curriculum plan: Intermediate and Advanced

A working plan, meant to be edited. Nothing here is built yet. The Beginner level (10 lessons) is done and is the foundation: cluster anatomy, controllers, manifests, Pods, Deployments, Services, ConfigMaps and Secrets, Ingress, scheduling basics, troubleshooting.

## 1. Principles

**Depth, not breadth.** The placeholder list in the navbar had one lesson per topic. A deep topic does not fit in one lesson. Each **track** below is a short, ordered sequence that goes from the mental model to the mechanism, then to failure modes and tuning.

**The depth ladder.** Every lesson climbs the same four rungs, so a learner always knows where they are:

1. **Model**: what it is, and the question it answers, in plain words.
2. **Mechanism**: what actually happens, step by step, with the real component names.
3. **Failure**: how it breaks, what you see, and how to read the evidence.
4. **Limits**: tuning, trade-offs, and when *not* to use it.

**Same teaching style.** Animated stage, 8 to 10 steps, prose with tips, click-to-open terminals, evidence-based practice questions (still paused). No typing, no YAML editing for the learner.

**Math-checked visuals.** The beginner lessons have tests that stop a picture from contradicting its own numbers (capacity bars, verdicts). Advanced topics are full of formulas, so each one gets the same guard. Examples: the HPA formula, etcd quorum, CFS throttling, PodDisruptionBudget allowed disruptions, error-budget burn rate. The formula is written once in code, and both the animation and a test use it.

**Sources.** Kubernetes docs remain the source of truth. Advanced lessons may also cite the KEP (design proposal) for a feature, and, for ecosystem tools, that project's own documentation. The current test only allows `kubernetes.io` links, so it needs a small allow-list (see section 6).

**Versions and feature status.** Advanced material changes quickly. Each lesson states the Kubernetes minor version it was written against, and marks features as alpha, beta or GA, checked at writing time. A lesson never teaches an alpha feature as if it were standard.

**Ecosystem tools.** KEDA, Cilium, Argo CD, Flux, Kyverno, Prometheus, OpenTelemetry and similar are taught as **the reference implementation of an idea**, in a lesson clearly marked *ecosystem*. The idea comes first and is portable. The tool shows one concrete way to do it.

## 2. Structure: levels, tracks, lessons

Level, then **track** (a subcategory with a clear purpose), then lessons. A track is the unit a learner picks: "I want to get good at networking". Non-linear navigation stays: any lesson can be opened at any time, and prerequisites are advice, not locks.

| Level | Purpose | Tracks | Lessons |
|---|---|---|---|
| Beginner | The core objects and how to read a cluster | 1 (done) | 10 |
| Intermediate | Run real applications: state, storage, networking, access, scale | 5 | 20 |
| Advanced | Understand and operate the platform itself | 11 | 78 (40 core, 38 stretch) |

108 lessons in total, counting the 10 beginner ones. That is a very large course, so the advanced level is split into a **core** set of 40 lessons (section 5) and a **stretch** set of 38 that can wait. Section 5 also proposes a build order.

---

## 3. Intermediate level (20 lessons)

Question this level answers: **"How do I run a real, stateful, multi-service application well?"**

### Track I-A: Workloads beyond Deployments
*Prerequisite: Deployments, Pods.*

| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| I-A1 | Probes and the Pod lifecycle | When is a Pod "ready", and what happens when it stops? | startup, readiness and liveness probes; restart policy; the termination sequence (preStop, SIGTERM, grace period, SIGKILL) | workload stage with a timeline strip |
| I-A2 | Init containers and sidecars | How do containers inside one Pod cooperate? | init ordering; sidecar patterns; native sidecar containers; shared volumes and network | Pod-internal view (new, small) |
| I-A3 | StatefulSets | What if each replica needs its own name and disk? | stable identity, ordered start and stop, headless Service, per-Pod PVC | workload stage, ordered pods |
| I-A4 | DaemonSets, Jobs and CronJobs | How do I run one-per-node, run-to-completion, and scheduled work? | DaemonSet placement, completions and parallelism, backoff limit, concurrencyPolicy, missed schedules | workload stage |

### Track I-B: Storage
*Prerequisite: Pods, ConfigMaps.*

| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| I-B1 | Volumes | Where do a container's files live, and when do they vanish? | emptyDir, hostPath, configMap and secret volumes, projected volumes | storage stage (new) |
| I-B2 | PersistentVolumes and Claims | How does a Pod get a disk that outlives it? | PV, PVC, binding, access modes, reclaim policy | storage stage |
| I-B3 | StorageClasses and dynamic provisioning | Who creates the disk? | provisioner, parameters, volumeBindingMode (WaitForFirstConsumer), default class | storage stage |

### Track I-C: Networking fundamentals
*Prerequisite: Services, Ingress.*

| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| I-C1 | How Pods talk: the network model | Why can any Pod reach any Pod? | flat Pod network, Pod IPs, the CNI plugin's job, node-to-node routing | network-path stage (new) |
| I-C2 | Cluster DNS | How does `web` become an IP? | CoreDNS, search domains, `ndots`, headless Services, SRV records | sequence stage (new) |
| I-C3 | NetworkPolicy | How do I stop Pods talking to each other? | default allow, selectors, ingress and egress rules, the "default deny" pattern | service stage extended |
| I-C4 | Gateway API | What replaces Ingress for complex routing? | GatewayClass, Gateway, HTTPRoute, role separation, Ingress comparison | ingress stage extended |

### Track I-D: Organising and securing a cluster
*Prerequisite: Controllers, manifests.*

| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| I-D1 | Namespaces, quotas and limit ranges | How do teams share a cluster fairly? | namespace scope, ResourceQuota, LimitRange defaults | sched stage extended |
| I-D2 | Authentication and RBAC | Who is allowed to do what? | users vs ServiceAccounts, Role, ClusterRole, bindings, `can-i`, least privilege | sequence stage |
| I-D3 | ServiceAccounts and Pod identity | How does a Pod prove who it is? | projected tokens, audiences, automount, workload identity idea | sequence stage |
| I-D4 | Pod security basics | What can a container do on the node? | securityContext, run as non-root, capabilities, Pod Security Standards levels | new small stage |

### Track I-E: Scaling, availability and delivery
*Prerequisite: Deployments, scheduling basics.*

| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| I-E1 | Horizontal Pod Autoscaler | How does the replica count follow the load? | metrics-server, target utilisation, the formula, stabilisation | graph stage (new) |
| I-E2 | Quality of service and eviction | Who is killed first when a node is short? | Guaranteed, Burstable, BestEffort, node pressure, eviction order | sched stage extended |
| I-E3 | Disruptions and PodDisruptionBudgets | How do I drain a node without an outage? | voluntary vs involuntary, `kubectl drain`, minAvailable and maxUnavailable | topology stage (new) |
| I-E4 | Packaging: Helm and Kustomize | How do I ship the same app to many environments? | charts and values, overlays and patches, when to pick which | pipeline stage (new) |
| I-E5 | Release strategies | How do I ship safely? | rolling, recreate, blue-green and canary done with plain objects | workload stage |

**Intermediate capstone idea:** a "stateful app" troubleshooting round (a StatefulSet that will not start because of a claim in the wrong zone), reusing the triage stage with new stages (volume bound, network allowed, identity allowed).

---

## 4. Advanced level (78 lessons, 11 tracks)

Question this level answers: **"How does the platform really work, and how do I run it well at scale?"**

Every advanced track ends with a **deep-dive troubleshooting** lesson that uses the triage stage with that track's failure stages.

### Track A-1: Kubernetes architecture deep dive
*The foundation for most other tracks. Build it first.*

| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A1-1 | Life of an API request | What happens between `kubectl apply` and a stored object? | authentication, authorization, mutating admission, schema validation, validating admission, etcd write | sequence stage |
| A1-2 | etcd and Raft | Why is etcd the part that must never be lost? | key space, revisions, watches, compaction, Raft leader and quorum, write path, disk latency | topology stage |
| A1-3 | Controllers, informers and work queues | How does a controller actually react to change? | list and watch, the local cache, resourceVersion, work queue, rate limiting, level-triggered logic | reconcile stage (new) |
| A1-4 | API machinery | How do versions, defaults and ownership of fields work? | API groups and versions, conversion, server-side apply, field managers, conflicts, deprecation | sequence stage |
| A1-5 | The scheduler framework | How does the scheduler really decide? | scheduling queues, filter, score and bind plugins, extension points, scheduling cycle vs binding cycle | sched stage extended |
| A1-6 | The kubelet, CRI and the node | What happens on the node after binding? | pod sync loop, CRI, containerd and runc, CNI and CSI calls, cgroups, static Pods | reconcile stage |
| A1-7 | Control plane under load | What breaks first when the cluster is busy? | API Priority and Fairness, watch cache, large objects, list cost, etcd limits | graph stage |

### Track A-2: Lifecycle and garbage collection
| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A2-1 | Owners, dependents and cascading deletion | Why does deleting a Deployment delete its Pods? | ownerReferences, the garbage collector, background, foreground and orphan deletion | tree stage (new) |
| A2-2 | Finalizers and stuck deletion | Why is my object stuck in Terminating? | finalizers, deletionTimestamp, namespace termination, safely clearing a stuck object | tree stage |
| A2-3 | Cleaning up on the node | What removes old images, containers and logs? | kubelet image and container GC, thresholds, node pressure, ephemeral storage | sched stage extended |
| A2-4 | TTL, expiry and cleanup of finished work | How do finished Jobs and old data go away? | ttlSecondsAfterFinished, history limits, event and lease expiry | workload stage |

### Track A-3: Advanced networking
*Prerequisite: Intermediate networking track.*

| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A3-1 | CNI in depth | How is the Pod network really built? | veth pairs, bridges, overlay (VXLAN) vs routed (BGP), MTU, IPAM | network-path stage |
| A3-2 | Services under the hood | What does a ClusterIP actually do? | kube-proxy modes (iptables, IPVS, nftables), NAT, conntrack, session affinity | network-path stage |
| A3-3 | eBPF networking (ecosystem: Cilium) | How do you replace kube-proxy and add visibility? | eBPF programs, kube-proxy replacement, identity-based policy, observability | network-path stage |
| A3-4 | Traffic policy and topology | How do you keep traffic local and keep the client IP? | externalTrafficPolicy, internalTrafficPolicy, topology-aware routing, source IP preservation | network-path stage |
| A3-5 | Service mesh (ecosystem) | What does a mesh add, and what does it cost? | sidecar vs ambient, mTLS, retries and timeouts, traffic splitting | network-path stage |
| A3-6 | DNS at scale and egress | What breaks DNS and how do you control outbound traffic? | `ndots` cost, NodeLocal DNSCache, egress gateways, NAT | sequence stage |
| A3-7 | Multi-cluster networking | How do clusters talk to each other? | service export and import, cluster mesh, east-west gateways | topology stage |
| A3-8 | Network troubleshooting | Where did the packet stop? | follow the path hop by hop, tcpdump and ephemeral containers, MTU and conntrack symptoms | triage stage |

### Track A-4: Scheduling and resource management
*Prerequisite: scheduling basics, QoS.*

| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A4-1 | Priority and preemption | What happens when the cluster is full of important work? | PriorityClass, preemption, victims, non-preempting classes | sched stage extended |
| A4-2 | Topology spread and anti-affinity | How do I spread replicas across failure domains? | topologySpreadConstraints, maxSkew, pod affinity and anti-affinity, trade-offs | topology stage |
| A4-3 | CPU in depth | Why is my app slow when it is under its limit? | cgroups, CFS quota and throttling, requests as shares, the CPU manager | graph stage |
| A4-4 | Memory in depth | What exactly happens at the memory limit? | cgroup memory, page cache, OOM killer, working set, swap | graph stage |
| A4-5 | Node resources and topology | How are CPUs, memory and devices placed on a node? | allocatable, reserved resources, CPU and memory managers, NUMA, huge pages | sched stage extended |
| A4-6 | Devices and GPUs | How does a Pod get a GPU? | device plugins, extended resources, dynamic resource allocation, sharing | sched stage extended |
| A4-7 | Batch and queueing (ecosystem: Kueue) | How do you run large batch work fairly? | quotas, queues, gang scheduling, fair sharing | sched stage extended |
| A4-8 | Rightsizing and the descheduler | How do I fix placement and sizes after the fact? | VPA recommendations, in-place resize, descheduler strategies | graph stage |

### Track A-5: Autoscaling and event-driven scale
| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A5-1 | HPA internals | Why did it scale (or not)? | the control loop, the formula, tolerance, stabilisation windows, scaling policies, behavior | graph stage |
| A5-2 | The metrics pipeline | Where do the numbers come from? | metrics-server, custom and external metrics APIs, adapters, scrape delay | sequence stage |
| A5-3 | Event-driven scaling with KEDA (ecosystem) | How do you scale on a queue, not on CPU? | ScaledObject, scalers, scale to zero, activation, how KEDA drives the HPA | graph stage |
| A5-4 | KEDA in production | Jobs, authentication and failure modes | ScaledJob, TriggerAuthentication, fallback, cooldown, polling cost | graph stage |
| A5-5 | Scaling the nodes | Who adds machines? | Cluster Autoscaler vs Karpenter, scale-up and scale-down, bin packing, disruption | sched stage extended |
| A5-6 | Scaling troubleshooting | Why is it not scaling, or flapping? | read the HPA conditions and events, metric gaps, limits, thrash | triage stage |

### Track A-6: Advanced security
*Prerequisite: RBAC, Pod security basics.*

| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A6-1 | The threat model | What are we defending, and from whom? | attack surface by layer, trust boundaries, the 4Cs | topology stage |
| A6-2 | Identity in depth | How does the API server know who you are? | client certificates, OIDC, bound ServiceAccount tokens, webhook auth, workload identity | sequence stage |
| A6-3 | Authorization design | How do you design RBAC that stays safe? | aggregated roles, escalation and bind checks, dangerous verbs, auditing access | sequence stage |
| A6-4 | Admission control and policy | How do you enforce rules before an object is stored? | webhooks, ValidatingAdmissionPolicy and CEL, Kyverno and OPA Gatekeeper (ecosystem) | sequence stage |
| A6-5 | Hardening the workload | How do you shrink what a container can do? | Pod Security Admission, seccomp, AppArmor, capabilities, read-only root, user namespaces | new small stage |
| A6-6 | Secrets management | How do secrets stay secret? | encryption at rest and KMS, External Secrets and CSI secret stores, rotation | sequence stage |
| A6-7 | Supply chain security | How do you trust what you run? | image signing, SBOMs, admission verification, registries, provenance | pipeline stage |
| A6-8 | Runtime security and isolation | What if a container is already compromised? | sandboxes (gVisor, Kata), detection (Falco), network isolation, multi-tenancy models | topology stage |
| A6-9 | Audit and incident response | How do you find out what happened? | audit policy and levels, log pipelines, reading an attack in the audit log | triage stage |

### Track A-7: High availability, reliability and disaster recovery
| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A7-1 | A highly available control plane | How many of what, and where? | stacked vs external etcd, leader election, API load balancing, quorum maths | topology stage |
| A7-2 | Failure domains and blast radius | What fails together? | zones, nodes, racks, cells, designing so one failure stays small | topology stage |
| A7-3 | Rolling upgrades | How do you upgrade a cluster safely? | version skew policy, control plane first, node surge and drain, rollback limits | topology stage |
| A7-4 | Node failure and graceful shutdown | What happens when a node disappears? | node lifecycle controller, taint-based eviction, grace periods, graceful node shutdown | topology stage |
| A7-5 | Reliability engineering | How do you set and keep a reliability target? | SLIs, SLOs, error budgets, burn-rate alerts, toil | graph stage |
| A7-6 | Chaos and game days | How do you know it survives? | failure injection, steady state, blast radius control, tools | topology stage |
| A7-7 | Backup and restore | What can you lose, and how do you get it back? | etcd snapshots, Velero (ecosystem), volume snapshots, what a backup does not cover | pipeline stage |
| A7-8 | Disaster recovery and multi-cluster | How do you recover from losing a region? | RPO and RTO, active-passive and active-active, DNS and traffic failover, runbooks | topology stage |

### Track A-8: Custom resources, operators and extensibility
| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A8-1 | Custom resource definitions | How do you add your own object type? | CRD, schema, scope, printer columns, categories, what the API server does for you | sequence stage |
| A8-2 | Validation, defaulting and versions | How do you keep a custom API correct as it changes? | OpenAPI schema, CEL rules, version served and stored, conversion webhooks | sequence stage |
| A8-3 | The operator pattern | What is an operator, really? | a controller for a CRD, desired vs observed, human knowledge in code | reconcile stage |
| A8-4 | Writing a reconciler (concepts) | What makes a controller correct? | idempotency, level-triggered logic, owner references, status conditions, requeue and backoff | reconcile stage |
| A8-5 | Finalizers and external resources | How do you clean up what Kubernetes does not own? | finalizers in operators, deleting cloud resources, drift | reconcile stage |
| A8-6 | Webhooks and API aggregation | How else can you extend the API? | mutating and validating webhooks, aggregated API servers, when to choose which | sequence stage |
| A8-7 | Designing a good API | What makes a custom API pleasant and safe? | spec vs status, conditions, immutability, naming, evolution | reconcile stage |
| A8-8 | Operating operators | How do you run them in production? | leader election, upgrades of CRDs, RBAC for controllers, metrics and alerts | triage stage |

### Track A-9: GitOps and platform engineering
| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A9-1 | GitOps principles | Why make Git the source of truth? | declarative, versioned, pulled, continuously reconciled; push vs pull; drift | pipeline stage |
| A9-2 | Argo CD and Flux (ecosystem) | How does a GitOps controller work? | sources, sync, health, prune, diff; the two tools compared | pipeline stage |
| A9-3 | Structuring repositories and environments | How do you lay out many apps and many environments? | mono vs multi repo, app-of-apps, ApplicationSets, promotion | pipeline stage |
| A9-4 | Progressive delivery | How do you roll out with a safety net? | canary and blue-green controllers (Argo Rollouts, Flagger), analysis, automatic rollback | workload stage |
| A9-5 | Policy and secrets in GitOps | How do you keep policy and secrets right in Git? | policy as code, sealed or external secrets, drift detection | pipeline stage |
| A9-6 | Platform engineering | What is an internal platform? | golden paths, self-service, developer portals (Backstage), the platform as a product | topology stage |
| A9-7 | Infrastructure as Kubernetes | How do you manage cloud resources and clusters with Kubernetes? | Crossplane compositions, Cluster API, fleets of clusters | reconcile stage |
| A9-8 | Cost and fleet operations | How do you keep a platform affordable and consistent? | showback, rightsizing, quotas per tenant, standard cluster baselines | graph stage |

### Track A-10: Advanced observability
| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A10-1 | The metrics model | How does Prometheus see the cluster? | scrape, targets, labels and cardinality, counters and gauges, `rate`, histograms | graph stage |
| A10-2 | Kubernetes metrics | Which metrics matter, and where do they come from? | kube-state-metrics, cAdvisor, node exporter, control plane metrics | graph stage |
| A10-3 | Alerting that people trust | How do you alert on symptoms, not noise? | SLO burn-rate alerts, routing, grouping, silence, runbooks | graph stage |
| A10-4 | Logs | How do logs leave the node? | node agents, structured logs, log levels, retention, cost | pipeline stage |
| A10-5 | Distributed tracing (ecosystem: OpenTelemetry) | How do you follow one request across services? | traces and spans, context propagation, sampling, collectors | sequence stage |
| A10-6 | eBPF and continuous profiling | How do you see inside without changing the app? | eBPF observability, profiles, flame graphs | graph stage |
| A10-7 | Observing the control plane | How do you know the platform itself is healthy? | API latency and errors, etcd metrics, work queue depth, scheduler latency | graph stage |
| A10-8 | Debugging in production | What do you do when the dashboards are not enough? | ephemeral containers, `kubectl debug`, node debugging, events and audit | triage stage |

### Track A-11: Storage deep dive
*Prerequisite: Intermediate storage track.*

| # | Lesson | Question it answers | Key ideas | Visual |
|---|---|---|---|---|
| A11-1 | CSI in depth | How does a storage driver plug in? | controller and node plugins, sidecars, the volume lifecycle, attach vs mount | storage stage |
| A11-2 | Topology and zones | Why will my Pod not start next to its disk? | zonal volumes, topology-aware provisioning, WaitForFirstConsumer, node affinity of a PV | storage stage |
| A11-3 | Snapshots, clones and expansion | How do you copy, grow and protect a volume? | VolumeSnapshot, cloning, online expansion, limits | storage stage |
| A11-4 | Running databases on Kubernetes | Should you, and how? | StatefulSet limits, operators, backups, failover, the managed-service alternative | topology stage |

---

## 5. Build order

Advanced topics lean on each other, so order matters more than at the beginner level.

**Phase 1: Intermediate, core (10 lessons).** I-A1, I-A3, I-B1 to I-B3, I-C1 to I-C3, I-D2, I-E1. These unblock almost everything else, and they introduce the storage, network-path and graph stages once, at a simple level.

**Phase 2: Intermediate, rest (10 lessons).** Finish the five tracks. Then the intermediate capstone.

**Phase 3: Advanced foundations.** Track A-1 (architecture) first, in full. It gives every later track its vocabulary: the request path, etcd, controllers, the scheduler, the kubelet.

**Phase 4: Advanced, in this order** (each track needs the ones before it more than the ones after):
1. A-4 Scheduling and resource management (extends what exists)
2. A-5 Autoscaling and KEDA
3. A-3 Advanced networking
4. A-6 Advanced security
5. A-7 High availability, reliability and DR
6. A-2 Lifecycle and garbage collection
7. A-8 Custom resources and operators
8. A-10 Advanced observability
9. A-9 GitOps and platform engineering
10. A-11 Storage deep dive

**Core and stretch.** The 40 **core** advanced lessons give the deepest value per lesson and cover every area you named. The other 38 are **stretch**: worth doing, and they can wait until the core is done and tested with real learners.

| Track | Core lessons | Stretch lessons |
|---|---|---|
| A-1 Architecture | A1-1, A1-2, A1-3, A1-5, A1-6 | A1-4, A1-7 |
| A-2 Lifecycle and GC | A2-1, A2-2 | A2-3, A2-4 |
| A-3 Networking | A3-1, A3-2, A3-4, A3-8 | A3-3, A3-5, A3-6, A3-7 |
| A-4 Scheduling and resources | A4-1, A4-2, A4-3, A4-4 | A4-5, A4-6, A4-7, A4-8 |
| A-5 Autoscaling and KEDA | A5-1, A5-2, A5-3, A5-5 | A5-4, A5-6 |
| A-6 Security | A6-2, A6-4, A6-5, A6-6 | A6-1, A6-3, A6-7, A6-8, A6-9 |
| A-7 HA, reliability and DR | A7-1, A7-3, A7-4, A7-5, A7-7 | A7-2, A7-6, A7-8 |
| A-8 CRDs and operators | A8-1, A8-3, A8-4 | A8-2, A8-5, A8-6, A8-7, A8-8 |
| A-9 GitOps and platform | A9-1, A9-2, A9-4, A9-6 | A9-3, A9-5, A9-7, A9-8 |
| A-10 Observability | A10-1, A10-3, A10-5, A10-7 | A10-2, A10-4, A10-6, A10-8 |
| A-11 Storage deep dive | A11-2 | A11-1, A11-3, A11-4 |

**New stage types to build** (each one is built once, with its first lesson, then reused):

| Stage | Shows | First needed by |
|---|---|---|
| storage | Pod, claim, volume, class and disk, with zones | I-B1 |
| network-path | a packet's route through the node and the network | I-C1 |
| sequence | a request moving between components, as swim lanes | I-C2 |
| graph | a metric over time, with thresholds and replicas following it | I-E1 |
| topology | zones, nodes and failures, with quorum | I-E3 |
| pipeline | source to cluster, with drift | I-E4 |
| reconcile | a controller's loop: events, cache, work queue, action | A1-3 |
| tree | ownership and deletion propagating | A2-1 |

Existing stages that get extended: workload, service, ingress, sched, triage.

## 6. Changes to the product before the first intermediate lesson

1. **Selector.** Level tabs stay. Under a level, lessons are grouped by **track** with a heading and a small progress count. A track can be collapsed. With about 77 lessons a plain list will not do. A track also gets a one-line purpose, shown as a tooltip or subtitle.
2. **Data model.** `levels[].items` becomes `levels[].tracks[].items`. A lesson gains `track`, optional `needs` (advice, not a lock) and optional `ecosystem` and `status` (alpha, beta, GA) tags. The existing test that checks a lesson sits under the level it declares extends to the track.
3. **Docs allow-list.** The test that requires a `kubernetes.io` link becomes a list of allowed hosts (Kubernetes, KEDA, Argo CD, Flux, Cilium, Prometheus, OpenTelemetry, and so on), still https only.
4. **Lesson length.** Some advanced topics need more than 9 steps. Either allow up to about 12, or split the topic into two lessons. Splitting is preferred.
5. **Practice.** Questions are written together with each lesson, not afterwards, and reuse the per-stage consistency tests. Practice mode itself stays paused. See `docs/PRACTICE.md`.
6. **Browser tests.** The Playwright smoke tests already cover every lesson in `src/lessons`, so each new lesson is exercised automatically.

## 7. Open questions

- **Scope:** is the core-and-stretch split right? Are any core lessons really stretch, or the reverse? Tracks A-9 and A-11 and the multi-cluster lessons are the first candidates to move to "later".
- **Ecosystem tools:** which ones deserve a full lesson (KEDA, Cilium, Argo CD, Flux, Kyverno, Prometheus, OpenTelemetry, Karpenter, Velero, Crossplane), and which only a mention?
- **Version target:** pin one Kubernetes minor for the whole course, or per lesson?
- **Capstones:** one capstone per level, or one per track?
