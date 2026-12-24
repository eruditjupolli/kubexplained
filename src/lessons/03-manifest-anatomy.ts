/* Lesson 03 — Anatomy of a manifest (document format).
   Sources: https://kubernetes.io/docs/concepts/overview/working-with-objects/
            https://kubernetes.io/docs/concepts/overview/working-with-objects/kubernetes-objects/
   Terminal output is illustrative: written to look like real kubectl output, not captured. */
import type { DocumentLesson } from '../lib/types';

const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;
const mark = (t: string) => `{mark|${t}}`;
const dim = (t: string) => `{dim|${t}}`;

// Line numbers below refer to this file (1-based). Keep them in sync with `fields[].lines`.
const yaml = [
  'apiVersion: apps/v1',            // 1
  'kind: Deployment',               // 2
  'metadata:',                      // 3
  '  name: web',                    // 4
  '  namespace: default',           // 5
  '  labels:',                      // 6
  '    app: web',                   // 7
  'spec:',                          // 8
  '  replicas: 3',                  // 9
  '  selector:',                    // 10
  '    matchLabels:',               // 11
  '      app: web',                 // 12
  '  template:',                    // 13
  '    metadata:',                  // 14
  '      labels:',                  // 15
  '        app: web',               // 16
  '    spec:',                      // 17
  '      containers:',              // 18
  '        - name: web',            // 19
  '          image: nginx:1.27',    // 20
  '          ports:',               // 21
  '            - containerPort: 80', // 22
  'status:   # written by Kubernetes, not by you', // 23
  '  replicas: 3',                  // 24
  '  readyReplicas: 3',             // 25
];

export const manifestAnatomy: DocumentLesson = {
  format: 'document',
  id: 'manifest-anatomy',
  title: 'Anatomy of a manifest',
  sub: 'Every Kubernetes object is described by the same few fields. Learn to read them.',
  level: 'Beginner',
  minutes: 6,
  docs: { label: 'Objects in Kubernetes', url: 'https://kubernetes.io/docs/concepts/overview/working-with-objects/' },
  file: 'deployment.yaml',
  yaml,
  ghostFrom: 23,

  intro: {
    title: 'Every manifest has the same shape',
    text: 'Almost every object you describe to Kubernetes starts with the same four fields: `apiVersion`, `kind`, `metadata` and `spec`. Click a part of the manifest to see what it means.',
    key: 'What type of thing, which one, and what you want.',
    facts: [
      '**You write the manifest.** Kubernetes adds `status` itself, to report what it observes.',
      '**Read-only on purpose.** To edit and apply manifests for real, try kind or minikube locally.',
      '**Most objects follow this shape.** A few, like ConfigMap and Secret, hold `data` instead of a `spec`.',
    ],
  },

  fields: [
    {
      id: 'apiversion', label: 'apiVersion', kicker: 'Field 1', writer: 'You', needed: 'Required',
      lines: [[1, 1]],
      summary: 'Which API group and version this object belongs to. Here that is the `apps` group, version `v1`.',
      key: 'Together with `kind`, it tells Kubernetes exactly which type this is.',
      facts: [
        '**The format is** `group/version`. Core objects such as Pods and Services have no group, so they just say `v1`.',
        '**Versions signal stability.** `v1` is stable, while alpha and beta versions can change or be removed.',
        '**Look them up:** `kubectl api-versions` lists every version your cluster serves.',
      ],
      terminal: {
        who: 'which group is Deployment in?', tab: 'groups', tabs: {
          groups: ['kubectl api-resources --api-group=apps', `NAME                  SHORTNAMES   APIVERSION   NAMESPACED   KIND\ncontrollerrevisions                apps/v1      true         ControllerRevision\ndaemonsets            ds           apps/v1      true         DaemonSet\ndeployments           deploy       ${mark('apps/v1')}      true         Deployment\nreplicasets           rs           apps/v1      true         ReplicaSet\nstatefulsets          sts          apps/v1      true         StatefulSet`],
          versions: ['kubectl api-versions | head -4', `admissionregistration.k8s.io/v1\napiextensions.k8s.io/v1\napiregistration.k8s.io/v1\n${mark('apps/v1')}`],
        },
      },
    },
    {
      id: 'kind', label: 'kind', kicker: 'Field 2', writer: 'You', needed: 'Required',
      lines: [[2, 2]],
      summary: 'The type of object you are describing: a Deployment, a Pod, a Service, and so on.',
      key: '`apiVersion` plus `kind` pick exactly one resource type.',
      facts: [
        '**It is case-sensitive.** In a manifest write `Deployment`, not `deployment`.',
        '**kubectl uses lowercase plurals** such as `deployments`. Manifests use the Kind.',
        '**Each kind has its own spec fields.** The kind decides what you can ask for.',
      ],
      terminal: {
        who: 'kind: what exists?', tab: 'explain', tabs: {
          explain: ['kubectl explain deployment', `GROUP:      apps\nKIND:       ${mark('Deployment')}\nVERSION:    v1\n\nDESCRIPTION:\n    Deployment enables declarative updates for Pods and ReplicaSets.`],
          typo: ['kubectl apply -f bad.yaml', `error: resource mapping not found for name: "web" namespace: "" from "bad.yaml":\nno matches for kind ${bad('"deployment"')} in version "apps/v1"\nensure CRDs are installed first`],
        },
      },
    },
    {
      id: 'metadata', label: 'metadata', kicker: 'Field 3', writer: 'You (and Kubernetes)', needed: 'Name required',
      lines: [[3, 7]],
      summary: 'Data that identifies this particular object: its name, its namespace, and labels that describe it.',
      key: 'Metadata answers "which one?" and gives other objects something to find it by.',
      facts: [
        '**The name must be unique** for its kind within a namespace.',
        '**Labels are key/value tags.** Services and Deployments use them to find the Pods they manage.',
        '**Kubernetes adds fields too,** such as `uid`, `creationTimestamp` and `resourceVersion`.',
      ],
      terminal: {
        who: 'metadata: what gets added?', tab: 'live', tabs: {
          live: ['kubectl get deployment web -o yaml', `metadata:\n  annotations:\n    deployment.kubernetes.io/revision: "1"\n  ${mark('creationTimestamp: "2026-12-24T10:15:02Z"')}\n  generation: 1\n  labels:\n    app: web\n  name: web\n  namespace: default\n  ${mark('resourceVersion: "48213"')}\n  ${mark('uid: 9c1f6a7e-5b0e-4a5f-8f55-2d6f7c1b0a11')}`],
          labels: ['kubectl get pods -l app=web', `NAME                  READY   STATUS    RESTARTS   AGE\nweb-6f9c7d8b5-4xk2p   1/1     Running   0          3m\nweb-6f9c7d8b5-9tq7m   1/1     Running   0          3m\n${dim('… 1 more')}`],
        },
      },
    },
    {
      id: 'spec', label: 'spec', kicker: 'Field 4', writer: 'You', needed: 'Required',
      lines: [[8, 22]],
      summary: 'Your desired state: what you want this object to be or do. Here, three copies of a web Pod.',
      key: '`spec` is what you want. `status` is what Kubernetes sees.',
      facts: [
        '**Its contents depend on the kind.** A Deployment has `replicas`, a Service has `ports`.',
        '**Controllers compare spec to status** and work to close the gap. That is the loop from the earlier lessons.',
        '**Explore any spec** with `kubectl explain deployment.spec`.',
      ],
      terminal: {
        who: 'spec: what can I ask for?', tab: 'explain', tabs: {
          explain: ['kubectl explain deployment.spec', `GROUP:      apps\nKIND:       Deployment\nVERSION:    v1\n\nFIELD: spec <DeploymentSpec>\n\nDESCRIPTION:\n    Specification of the desired behavior of the Deployment.`],
          replicas: ['kubectl get deploy web -o jsonpath={.spec.replicas}', '3'],
        },
      },
    },
    {
      id: 'selector', label: 'selector & labels', kicker: 'Field 5', writer: 'You', needed: 'Required',
      lines: [[10, 12], [14, 16]],
      summary: 'The selector tells the Deployment which Pods belong to it. It must match the labels in the Pod template below.',
      key: 'Selector labels and template labels must match, or the Deployment is rejected.',
      facts: [
        '**This is how a Deployment finds its Pods:** by label, not by name.',
        '**The selector cannot be changed** after a Deployment is created.',
        '**Services work the same way.** They also pick Pods with a label selector.',
      ],
      terminal: {
        who: 'selector: does it match?', tab: 'mismatch', tabs: {
          mismatch: ['kubectl apply -f deploy.yaml', `The Deployment "web" is invalid:\nspec.template.metadata.labels: Invalid value:\nmap[string]string{"app":"api"}:\n${bad('`selector` does not match template `labels`')}`],
          match: ['kubectl get pods -l app=web', `NAME                  READY   STATUS    RESTARTS   AGE\nweb-6f9c7d8b5-4xk2p   1/1     ${good('Running')}   0          3m\nweb-6f9c7d8b5-9tq7m   1/1     ${good('Running')}   0          3m\n${dim('… 1 more')}`],
        },
      },
    },
    {
      id: 'template', label: 'template', kicker: 'Field 6', writer: 'You', needed: 'Required',
      lines: [[13, 22]],
      summary: 'The blueprint for every Pod this Deployment creates. It is a small Pod manifest with its own `metadata` and `spec`.',
      key: 'A manifest can contain another manifest. The template is a Pod described inside a Deployment.',
      facts: [
        '`containers` **is a list.** Each entry needs at least a `name` and an `image`.',
        '**Pin the image tag** such as `nginx:1.27` rather than relying on `latest`, so you know what is running.',
        '**Changing the template triggers a rolling update.** Changing only `replicas` just scales.',
      ],
      terminal: {
        who: 'template: what runs?', tab: 'image', tabs: {
          image: ['kubectl get pod web-6f9c7d8b5-4xk2p -o jsonpath={.spec.containers[0].image}', mark('nginx:1.27')],
          update: ['kubectl set image deployment/web web=nginx:1.28', `deployment.apps/web image updated\n${dim('# new template → new ReplicaSet → rolling update')}`],
        },
      },
    },
    {
      id: 'status', label: 'status', kicker: 'Field 7', writer: 'Kubernetes', needed: 'Never written by you',
      lines: [[23, 25]],
      summary: 'What Kubernetes actually observes right now. Controllers keep it up to date, and you do not write it.',
      key: 'The gap between `spec` and `status` is what controllers work to close.',
      facts: [
        '**It is reported back, not requested.** `status` shows how many Pods really exist and are ready.',
        '**Anything you put in status is ignored** when you apply a manifest.',
        '**You see both together** with `kubectl get deployment web -o yaml`.',
      ],
      terminal: {
        who: 'status: what is real?', tab: 'summary', tabs: {
          summary: ['kubectl get deployment web', `NAME   READY   UP-TO-DATE   AVAILABLE   AGE\nweb    ${good('3/3')}     3            3           3m`],
          raw: ['kubectl get deploy web -o jsonpath={.status}', `availableReplicas: 3\nreadyReplicas: 3\nreplicas: 3\nupdatedReplicas: 3`],
        },
      },
    },
  ],
};
