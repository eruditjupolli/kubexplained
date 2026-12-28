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
    body: [
      'A **manifest** is a text file, written in YAML, that describes one object you want in the cluster. It is how you tell Kubernetes what you want: not a list of commands to run, but a description of the end result. The file on the left is a real manifest for a Deployment. Click any line to read what it does.',
      'Almost every manifest starts with the same four fields. `apiVersion` and `kind` say **what type** of object this is. `metadata` says **which one** it is, with a name and labels. `spec` says **what you want** it to be. Learn to read these four, and you can read the manifest of almost any object.',
      'The last block, `status`, is different. You do not write it. Kubernetes fills it in to report what it actually observes, so you can compare it with what you asked for. A few objects, such as ConfigMap and Secret, hold `data` instead of a `spec`, but the idea is the same.',
      'The file is read-only here on purpose. To write and apply manifests for real, run a small local cluster with kind or minikube.',
    ],
  },

  fields: [
    {
      id: 'apiversion', label: 'apiVersion', kicker: 'Field 1', writer: 'You', needed: 'Required',
      lines: [[1, 1]],
      body: [
        'Kubernetes has many kinds of objects, and they are grouped into **API groups**. The `apiVersion` line says which group and which version of that group this object belongs to. Here it is `apps/v1`: the `apps` group, version `v1`. Deployments, ReplicaSets and StatefulSets all live in `apps`.',
        'The format is `group/version`. The oldest, most basic objects, such as Pods and Services, belong to the core group, which has no name, so they are written only as `v1`.',
        'The version also tells you how stable the object is. `v1` is stable and will not change in a way that breaks your file. Versions that say alpha or beta can change or disappear. If you are unsure, `kubectl api-versions` lists everything your cluster supports.',
      ],
      tips: [
        { kind: 'tip', text: 'Cannot remember the version? Run `kubectl api-resources` and read the APIVERSION column.' },
      ],
      example: {
        who: 'which group is Deployment in?', tab: 'groups', tabs: {
          groups: ['kubectl api-resources --api-group=apps', `NAME                  SHORTNAMES   APIVERSION   NAMESPACED   KIND\ncontrollerrevisions                apps/v1      true         ControllerRevision\ndaemonsets            ds           apps/v1      true         DaemonSet\ndeployments           deploy       ${mark('apps/v1')}      true         Deployment\nreplicasets           rs           apps/v1      true         ReplicaSet\nstatefulsets          sts          apps/v1      true         StatefulSet`],
          versions: ['kubectl api-versions | head -4', `admissionregistration.k8s.io/v1\napiextensions.k8s.io/v1\napiregistration.k8s.io/v1\n${mark('apps/v1')}`],
        },
      },
    },
    {
      id: 'kind', label: 'kind', kicker: 'Field 2', writer: 'You', needed: 'Required',
      lines: [[2, 2]],
      body: [
        '`kind` is the type of object you are describing: a Deployment, a Pod, a Service, a ConfigMap, and so on. `apiVersion` and `kind` together name exactly one type, so Kubernetes knows which rules apply to the rest of the file.',
        'It is case-sensitive. In a manifest you write `Deployment`, with a capital letter. On the command line you will meet the lowercase plural, such as `deployments`, but that is only how kubectl names it. The manifest always uses the Kind.',
        'The kind also decides what the file can contain. A Deployment has `replicas`, a Service has `ports`, and a ConfigMap has `data`. To see what a kind supports, run `kubectl explain` with its name.',
      ],
      tips: [
        { kind: 'fun', text: 'Capital letters matter here. Writing `deployment` instead of `Deployment` is one of the most common first-day errors.' },
      ],
      example: {
        who: 'kind: what exists?', tab: 'explain', tabs: {
          explain: ['kubectl explain deployment', `GROUP:      apps\nKIND:       ${mark('Deployment')}\nVERSION:    v1\n\nDESCRIPTION:\n    Deployment enables declarative updates for Pods and ReplicaSets.`],
          typo: ['kubectl apply -f bad.yaml', `error: resource mapping not found for name: "web" namespace: "" from "bad.yaml":\nno matches for kind ${bad('"deployment"')} in version "apps/v1"\nensure CRDs are installed first`],
        },
      },
    },
    {
      id: 'metadata', label: 'metadata', kicker: 'Field 3', writer: 'You (and Kubernetes)', needed: 'Name required',
      lines: [[3, 7]],
      body: [
        '`metadata` answers the question *which one?* It holds the data that identifies this particular object. The **name** is required, and it must be unique among objects of the same kind in the same namespace. The **namespace** is the folder-like space the object lives in, and `default` is used if you leave it out.',
        'The most useful part is **labels**: small key-value tags such as `app: web`. A label does nothing by itself. Other objects use labels to find this one, for example a Service finds its Pods by their labels, and a Deployment finds its Pods the same way.',
        'Kubernetes also adds its own fields to the metadata after you apply the file, such as a unique `uid`, a `creationTimestamp` and a `resourceVersion`. You never write those. The example shows how they look on a live object.',
      ],
      tips: [
        { kind: 'simple', text: 'Name tells you *which one*. Labels are sticky notes other objects use to find it.' },
      ],
      example: {
        who: 'metadata: what gets added?', tab: 'live', tabs: {
          live: ['kubectl get deployment web -o yaml', `metadata:\n  annotations:\n    deployment.kubernetes.io/revision: "1"\n  ${mark('creationTimestamp: "2026-12-24T10:15:02Z"')}\n  generation: 1\n  labels:\n    app: web\n  name: web\n  namespace: default\n  ${mark('resourceVersion: "48213"')}\n  ${mark('uid: 9c1f6a7e-5b0e-4a5f-8f55-2d6f7c1b0a11')}`],
          labels: ['kubectl get pods -l app=web', `NAME                  READY   STATUS    RESTARTS   AGE\nweb-6f9c7d8b5-4xk2p   1/1     Running   0          3m\nweb-6f9c7d8b5-9tq7m   1/1     Running   0          3m\n${dim('… 1 more')}`],
        },
      },
    },
    {
      id: 'spec', label: 'spec', kicker: 'Field 4', writer: 'You', needed: 'Required',
      lines: [[8, 22]],
      body: [
        '`spec` is the **desired state**: what you want this object to be or do. For this Deployment it says three copies, and describes the Pods to run. It is usually the biggest part of the file, and everything in it depends on the kind.',
        'Think of it as the wish, while `status` at the bottom is the reality. Controllers, which you met in the last lesson, constantly compare the two and act to close any gap. When you change the spec and apply it, you are changing the wish, and the controllers do the rest.',
        'You do not need to memorize the spec of every kind. `kubectl explain deployment.spec` prints every field with a description, straight from the cluster.',
      ],
      tips: [
        { kind: 'simple', text: 'The spec is your order at a restaurant. The status is what the kitchen reports back.' },
      ],
      example: {
        who: 'spec: what can I ask for?', tab: 'explain', tabs: {
          explain: ['kubectl explain deployment.spec', `GROUP:      apps\nKIND:       Deployment\nVERSION:    v1\n\nFIELD: spec <DeploymentSpec>\n\nDESCRIPTION:\n    Specification of the desired behavior of the Deployment.`],
          replicas: ['kubectl get deploy web -o jsonpath={.spec.replicas}', '3'],
        },
      },
    },
    {
      id: 'selector', label: 'selector & labels', kicker: 'Field 5', writer: 'You', needed: 'Required',
      lines: [[10, 12], [14, 16]],
      body: [
        'The **selector** under `spec` tells the Deployment which Pods belong to it, using labels. Here it says: any Pod with the label `app: web`. The Deployment does not remember Pods by name, because Pods are replaced all the time. It finds its Pods by label.',
        'Those labels must also appear in the Pod template below, shown as the second highlighted range. This is what connects the two: the template creates Pods with `app: web`, and the selector looks for Pods with `app: web`. If they do not match, Kubernetes rejects the Deployment, because it would create Pods it could never find again.',
        'The selector cannot be changed after the Deployment exists. Services use the same idea: they pick the Pods they send traffic to with a label selector.',
      ],
      tips: [
        { kind: 'tip', text: 'A mismatch between the selector and the template labels is the number one reason a new Deployment is rejected. Copy the label to both places.' },
      ],
      example: {
        who: 'selector: does it match?', tab: 'mismatch', tabs: {
          mismatch: ['kubectl apply -f deploy.yaml', `The Deployment "web" is invalid:\nspec.template.metadata.labels: Invalid value:\nmap[string]string{"app":"api"}:\n${bad('`selector` does not match template `labels`')}`],
          match: ['kubectl get pods -l app=web', `NAME                  READY   STATUS    RESTARTS   AGE\nweb-6f9c7d8b5-4xk2p   1/1     ${good('Running')}   0          3m\nweb-6f9c7d8b5-9tq7m   1/1     ${good('Running')}   0          3m\n${dim('… 1 more')}`],
        },
      },
    },
    {
      id: 'template', label: 'template', kicker: 'Field 6', writer: 'You', needed: 'Required',
      lines: [[13, 22]],
      body: [
        'The `template` is the blueprint for every Pod this Deployment creates. It is a small Pod manifest placed inside the larger manifest, with its own `metadata` for labels and its own `spec` for the containers. Every Pod the Deployment makes is a copy of it.',
        '`containers` is a **list**, and each entry starts with a dash. Each one needs at least a `name` and an `image`. Here the image is `nginx:1.27`, and `containerPort: 80` documents the port the app listens on. Use a specific image tag like this, instead of `latest`, so you always know what is running.',
        'Changing anything in the template, such as the image tag, makes the Deployment roll out new Pods and retire the old ones. Changing only `replicas` does not touch the template. It just adds or removes Pods of the same kind.',
      ],
      tips: [
        { kind: 'fun', text: 'The `containers` entry starts with a dash because it is a YAML **list**. A Pod can have several containers, so each one gets its own dash.' },
      ],
      example: {
        who: 'template: what runs?', tab: 'image', tabs: {
          image: ['kubectl get pod web-6f9c7d8b5-4xk2p -o jsonpath={.spec.containers[0].image}', mark('nginx:1.27')],
          update: ['kubectl set image deployment/web web=nginx:1.28', `deployment.apps/web image updated\n${dim('# new template → new ReplicaSet → rolling update')}`],
        },
      },
    },
    {
      id: 'status', label: 'status', kicker: 'Field 7', writer: 'Kubernetes', needed: 'Never written by you',
      lines: [[23, 25]],
      body: [
        '`status` is what Kubernetes **actually sees** right now, for example how many Pods exist and how many are ready. It is written by the controllers, not by you. In this file it is shown as dashed lines, to mark that it is not part of what you write.',
        'If you put a `status` block in a file you apply, it is ignored. It would be like writing your own bank balance on a form. You read the status, you do not set it.',
        'Compare it with the spec, and you see whether the cluster has reached your wish. If `spec.replicas` is 3 but `status.readyReplicas` is 2, something is still not ready. `kubectl get deployment web -o yaml` shows both together.',
      ],
      tips: [
        { kind: 'tip', text: 'Do not put `status` in files you apply. It is ignored, and it only confuses the next person to read the file.' },
      ],
      example: {
        who: 'status: what is real?', tab: 'summary', tabs: {
          summary: ['kubectl get deployment web', `NAME   READY   UP-TO-DATE   AVAILABLE   AGE\nweb    ${good('3/3')}     3            3           3m`],
          raw: ['kubectl get deploy web -o jsonpath={.status}', `availableReplicas: 3\nreadyReplicas: 3\nreplicas: 3\nupdatedReplicas: 3`],
        },
      },
    },
  ],
};
