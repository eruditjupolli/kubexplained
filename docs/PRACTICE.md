# Practice questions: notes

Practice mode is built but paused (add `?dev` to the URL to preview it). This file lists every question written so far, the idea each one tests, and what Practice still needs before it ships. It is generated from the lesson files in `src/lessons/`, so the lesson files stay the source of truth.

## How a question works

- Each question is a **scenario**: a picture of the stage plus a terminal with the evidence. The learner reads the evidence and picks one of 2 to 4 answers.
- There is **one** correct answer. Every wrong answer has a *why*, so a mistake teaches something.
- Each question links back (`review`) to the lesson step that explains it.
- No typing, no YAML editing, no terminal for the learner. Logic from evidence only.

## Questions written so far

### Cluster anatomy (Beginner)

**1. Pod stuck with no node**  
*Tests:* A new Pod exists, but it is **Pending** and its node is `<none>`. Read the terminal: which component has **not** done its job yet?  
*Review step:* 5, "A gap: wanted 4, have 3"  
*Correct:* kube-scheduler  
*Distractors:* kube-apiserver / etcd / kubelet

**2. Assigned, but not running**  
*Tests:* The Pod has `nodeName: worker-2` but still isn't running. Scheduling is done. Where do you look next?  
*Review step:* 6, "The scheduler picks a node"  
*Correct:* The kubelet on worker-2  
*Distractors:* The scheduler again / etcd / The kubelet on worker-1

**3. Where does a request land?**  
*Tests:* You create a new Deployment. Which component receives your request **first**?  
*Review step:* 3, "Everything goes through the API server"  
*Correct:* kube-apiserver  
*Distractors:* etcd / kube-scheduler / kubelet

### Pods (Beginner)

**1. Restarting over and over**  
*Tests:* A Pod shows `CrashLoopBackOff` with 5 restarts. The logs of the previous run say a config file is missing. What is the right conclusion?  
*Review step:* 5, "A container keeps crashing"  
*Correct:* The app exits on startup, so the kubelet keeps restarting it  
*Distractors:* The scheduler picked a bad node / etcd lost the Pod / The image cannot be pulled

**2. Running but not receiving traffic**  
*Tests:* The Pod is **Running** but is not getting requests. Events show `Readiness probe failed`. What is happening?  
*Review step:* 6, "Probes let Kubernetes check health"  
*Correct:* It is kept out of Service traffic until the probe passes  
*Distractors:* It was restarted by the kubelet / It was deleted / It is Pending

**3. A Pod that died**  
*Tests:* You delete `web-3` and the node it ran on. What happens to that exact Pod?  
*Review step:* 7, "Pods are disposable"  
*Correct:* It is gone. A controller can create a new one with a new name and IP  
*Distractors:* It moves to another node and keeps its IP / The kubelet recreates it on the same node / It stays Running without a node

### ReplicaSets & Deployments (Beginner)

**1. The rollout that stopped**  
*Tests:* You pushed `web:1.2`. `kubectl rollout status` has been waiting for a long time. Read the terminal: what is happening for your **users** right now?  
*Review step:* 8, "A broken version stalls safely"  
*Correct:* They are still served by the three old Pods while the rollout waits  
*Distractors:* They get errors, because the new version replaced the old one / The Deployment has already rolled back by itself / The ReplicaSet deleted all the Pods to restart them

**2. Five instead of three**  
*Tests:* You only change `replicas` from 3 to 5 and apply the manifest. How many ReplicaSets does the Deployment own afterwards?  
*Review step:* 9, "Scaling only changes the number"  
*Correct:* One: the same ReplicaSet now holds five Pods  
*Distractors:* Two: a new one for the extra Pods / Five: one per Pod / None: the Deployment manages the Pods directly

**3. Who replaces the Pod?**  
*Tests:* You delete one Pod of a Deployment. Seconds later a new one exists. Which controller **created** the replacement Pod?  
*Review step:* 3, "A Pod disappears and comes back"  
*Correct:* The ReplicaSet controller  
*Distractors:* The Deployment controller / The kubelet / The scheduler

### Services (Beginner)

**1. The silent Service**  
*Tests:* Requests to the `web` Service all fail, but both Pods show **Running**. Read the terminal: what is wrong?  
*Review step:* 8, "The Service that sends nowhere"  
*Correct:* The Pod labels do not match the Service selector  
*Distractors:* kube-proxy has crashed on every node / The Pods are not running / The Service type should be LoadBalancer

**2. Running, but no traffic**  
*Tests:* `web-3` is **Running** and its labels are correct, but it never gets a request. The terminal shows `READY 0/1`. Why?  
*Review step:* 5, "Only ready Pods receive traffic"  
*Correct:* It failed its readiness check, so it was removed from the endpoints  
*Distractors:* Its selector label is wrong / The Service load balances only across two Pods / It was deleted

**3. Reaching it from the internet**  
*Tests:* On a cloud cluster the `web` Service is type **ClusterIP**. You want visitors on the internet to reach it through **one public address**. What do you change?  
*Review step:* 7, "ClusterIP, NodePort and LoadBalancer"  
*Correct:* Change the type to LoadBalancer  
*Distractors:* Keep ClusterIP and open a port on the Pods / Change the type to NodePort / Change the type to ExternalName

### ConfigMaps & Secrets (Beginner)

**1. The change that did nothing**  
*Tests:* You changed `LOG_LEVEL` to `debug` in the ConfigMap an hour ago. The Pod still logs at `info`. The app reads `LOG_LEVEL` from an **environment variable**. Why?  
*Review step:* 5, "Changing a ConfigMap: files follow, variables do not"  
*Correct:* Environment variables are copied once when the container starts, so it needs a restart  
*Distractors:* The ConfigMap was not saved / Kubernetes refreshes variables only every 24 hours / The Pod must be in another namespace

**2. CreateContainerConfigError**  
*Tests:* A new Pod stays at `0/1` with the status `CreateContainerConfigError`. Read the terminal: what is the problem?  
*Review step:* 8, "The Pod that cannot start"  
*Correct:* The ConfigMap exists, but the key the Pod asks for is not in it  
*Distractors:* The image cannot be pulled / There is no room on any node / The readiness probe fails

**3. Is a Secret encrypted?**  
*Tests:* A teammate says: "It is a Secret, so the password is safely encrypted." You run the command in the terminal. What do you tell them?  
*Review step:* 6, "A Secret is a ConfigMap for sensitive data"  
*Correct:* It is only base64-encoded, so protect it with RBAC, encryption at rest and by keeping it out of Git  
*Distractors:* Right: Secrets are always encrypted / It is safe, as long as you use it as an environment variable / It is encrypted, but only when the Pod is running

### Ingress (Beginner)

**1. Nothing happens**  
*Tests:* You created an Ingress an hour ago. Every request to it times out, and the `ADDRESS` column is empty. Read the terminal: what is missing?  
*Review step:* 3, "The Ingress needs a controller to do anything"  
*Correct:* An Ingress controller is not running in the cluster  
*Distractors:* The Services have no Pods / The Ingress needs more replicas / The Service type must be changed to LoadBalancer

**2. Which status code?**  
*Tests:* The Ingress has the rules `/shop` and `/api`. A visitor opens `/blog`. What do they get, and why?  
*Review step:* 4, "Route by path"  
*Correct:* 404, because no rule matches /blog  
*Distractors:* 503, because the Service has no Pods / 200, the Ingress sends it to the first Service / 301, the Ingress redirects to /shop

**3. Rule matches, but 503**  
*Tests:* Requests to `/shop` work, but `/api` returns **503**. The terminal shows the Service endpoints. What is the problem?  
*Review step:* 8, "The rule matches, but nothing answers"  
*Correct:* The Service api has no ready Pods behind it  
*Distractors:* The Ingress has no rule for /api / The Ingress controller is not installed / The certificate has expired

### Scheduling & resources (Beginner)

**1. Pending for an hour**  
*Tests:* A Pod has been **Pending** for an hour. Read the event in the terminal. What is the problem, and what can you do?  
*Review step:* 4, "Pending: no node has room"  
*Correct:* No node has 1500m of CPU unreserved: lower the request, free up room, or add a node  
*Distractors:* The container image cannot be pulled / The Pod exceeded its memory limit / The nodes are too busy right now, so it will start by itself soon

**2. The restarting worker**  
*Tests:* A Pod keeps restarting and the status flips to `CrashLoopBackOff`. The terminal shows its last state. What is happening?  
*Review step:* 5, "OOMKilled: over the memory limit"  
*Correct:* The container reaches its memory limit and is killed, so raise the limit or fix a leak  
*Distractors:* The scheduler cannot find a node / The CPU limit is too low, and the container is being throttled / The Service selector does not match the Pod

**3. The tainted node**  
*Tests:* node-3 is the only node with room for this Pod, but the Pod stays Pending. Read the event: what does it need?  
*Review step:* 8, "Taints keep Pods away, tolerations let them in"  
*Correct:* A toleration for gpu=true on the Pod, so that node-3 will accept it  
*Distractors:* A nodeSelector for disk=ssd / A higher memory limit / Nothing: the scheduler ignores taints for important Pods

### Troubleshooting capstone (Beginner)

**1. Where is it stuck?**  
*Tests:* A new Pod has been **Pending** for ten minutes. Read the event in the terminal. What is the cause?  
*Review step:* 3, "Stage 1 fails: the Pod is Pending"  
*Correct:* The Pod's nodeSelector asks for a label that no node has  
*Distractors:* The image tag is wrong / The readiness probe is failing / The Service selector does not match

**2. A tag with a typo**  
*Tests:* The Pod was scheduled to a node, but the container never starts. What is wrong?  
*Review step:* 4, "Stage 2 fails: the image cannot be pulled"  
*Correct:* The image name or tag is wrong, or does not exist in the registry  
*Distractors:* No node has enough CPU / The ConfigMap key is missing / The container went over its memory limit

**3. Alive, but no traffic**  
*Tests:* The Pod has run for an hour with **0 restarts**, yet the Service sends it no traffic and `READY` is `0/1`. What do you do?  
*Review step:* 7, "Stage 5 fails: Running, but not Ready"  
*Correct:* Fix the readiness probe: the app does not answer on the path it checks  
*Distractors:* Increase the memory limit / Add an Ingress rule / Delete the node

**4. The crash with a clue**  
*Tests:* A Pod is in **CrashLoopBackOff**. Read the logs and the last state. What is the cause, and what is the fix?  
*Review step:* 6, "Stage 4 fails: the container keeps crashing"  
*Correct:* The app has a wrong database password: correct the Secret, then restart the Pod  
*Distractors:* The container ran out of memory: raise the limit / No node has room for the Pod / The Service has no endpoints

### Probes & the Pod lifecycle (Intermediate)

**1. Killed while it boots**  
*Tests:* A Pod restarts every 30 seconds in a `CrashLoopBackOff`. The logs show a normal start that is cut off, with no error. Read the events: what is the best fix?  
*Review step:* 5, "The slow app that keeps being killed"  
*Correct:* Add a startup probe, so liveness waits until the app has booted  
*Distractors:* Raise the memory limit / Remove the readiness probe / Add more replicas

**2. Errors at every deploy**  
*Tests:* Every rollout produces a few seconds of 502 errors, and then everything is fine. The Pods are healthy before and after. What should you change?  
*Review step:* 8, "Errors during every rollout"  
*Correct:* Add a short preStop sleep, so the Pod keeps serving until it is removed from the endpoints  
*Distractors:* Make the liveness probe stricter / Remove the readiness probe / Set the termination grace period to 0

**3. The outage that spread**  
*Tests:* The database was down for two minutes. Afterwards, **all five** web Pods had restarted at the same moment, and the outage lasted twice as long. What is the likely cause?  
*Review step:* 4, "Liveness probe: restart what is stuck"  
*Correct:* The liveness probe checks the database, so an outage restarted every Pod  
*Distractors:* The Pods ran out of memory / The startup probe was too short / The Service selector changed

28 questions in total.

Lessons with no questions yet (explorer and document formats do not support Practice): Controllers, Anatomy of a manifest.

## Open notes for later

Things noted while writing questions, to decide when Practice is picked up again:

- **Coverage:** the 3 to 4 questions per lesson test the failure modes. Concept-only lessons (cluster anatomy, controllers, manifests) have few or none, because they are explorer or document lessons.
- **Order and difficulty:** questions are per lesson today. Consider a mixed review that draws one question from several lessons, and a rough difficulty tag.
- **Capstone:** the Troubleshooting questions already mix stages. A longer "find the stage" round, with 5 to 6 scenarios in a row, would suit the end of the beginner level.
- **Progress:** Practice results are not stored yet. Decide whether to track correct answers per question (local only, no accounts) and how to show weak spots.
- **Feedback:** every option has a *why*. Keep that. Consider a "show me the step" link after a wrong answer that opens the `review` step beside the scenario.
- **Distractors:** the best wrong answers are real mistakes from the neighbouring lessons (for example, blaming the image when it is a selector). Reuse that pattern for new questions.
- **Accessibility:** Practice scenes rely on a terminal bubble as evidence. Check keyboard and screen-reader access before shipping.
- **Intermediate and advanced:** start writing questions together with each lesson, not afterwards.
- **Verification:** the scenes carry the same arithmetic checks as the lessons (capacity bars, selectors, stages), so a question can never contradict its own picture.
