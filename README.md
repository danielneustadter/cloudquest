# ⚔️ CloudQuest

**Learn AWS the fun way.** A gamified web app that teaches every AWS service a developer needs to know — through quizzes, matching battles, and real-world architecture scenarios. Earn XP, level up from *Free Tier Explorer* to *AWS Legend*, and collect badges along the way.

No build step, no framework, no backend — one HTML file, vanilla JS, and your progress saved in localStorage.

![Home — world map](screenshots/home.png)

## Why

Because "what's CodeCommit?" shouldn't be answered by reading 40 tabs of AWS docs. CloudQuest compresses the services that actually matter into 8 themed worlds, each with plain-English explanations, "use it when" guidance, and the pro tips that come up in interviews and cert exams — including which services AWS has quietly sunset (yes, CodeCommit, we're looking at you).

## The 8 worlds

| World | Covers |
|---|---|
| 🖥️ Compute Canyon | EC2, Lambda, ECS, EKS, Fargate, Beanstalk, App Runner, Lightsail |
| 🪣 Storage Shores | S3, Glacier, EBS, EFS, FSx, Storage Gateway |
| 🗄️ Database Depths | RDS, Aurora, DynamoDB, ElastiCache, Redshift, DocumentDB, Neptune |
| 🌐 Network Nexus | VPC, Route 53, CloudFront, API Gateway, ALB/NLB, NAT, Direct Connect, Global Accelerator |
| 🛠️ DevTools District | CodeCommit, CodeBuild, CodeDeploy, CodePipeline, CodeArtifact, CloudFormation, CDK, X-Ray, Amplify, Cloud9 |
| 🔐 Security Citadel | IAM, roles, Cognito, KMS, Secrets Manager, Parameter Store, ACM, WAF & Shield |
| 📬 Integration Isles | SQS, SNS, EventBridge, Step Functions, AppSync, SES, Kinesis |
| 📈 Ops Observatory | CloudWatch, CloudTrail, Config, Trusted Advisor, Organizations, Budgets, Systems Manager, Synthetics |

**62 services · 80 authored challenges · 8 world badges + 1 boss badge**

## How to play

Each world has four activities:

1. **📖 Learn the services** — study cards with a description, *use it when* guidance, and a pro tip (+2 XP each). Services AWS has sunset carry a red warning flag.

![Learn mode — DevTools District](screenshots/world-devtools.png)

2. **❓ Quiz Battle** — multiple choice with instant feedback and explanations (+10 XP per correct answer).

![Quiz mode](screenshots/quiz.png)

3. **🔗 Service Match** — pair each service with its job. First-try matches score (+10 XP).

![Match mode](screenshots/match.png)

4. **🏗️ Architect Mode** — real-world scenarios: pick the right service for the job (+15 XP).

Score **80%+ in all three challenge modes** to earn a world's badge. Then face the **🐉 Boss Battle** — 15 random questions drawn from every world.

![Progress and badges](screenshots/progress.png)

## Run it locally

```
git clone https://github.com/danielneustadter/cloudquest.git
cd cloudquest
python -m http.server 4350
```

Open http://localhost:4350 — that's it. Any static file server works; there are zero dependencies.

## Tech

- Vanilla HTML/CSS/JS — no framework, no build, no npm
- Hash-based routing (`#/world/compute`, `#/quiz/security`, …) so every screen is deep-linkable
- Progress, XP, and badges persisted in `localStorage`
- Content lives in one readable file: [js/data.js](js/data.js) — PRs welcome for new questions

## Disclaimer

CloudQuest is an unofficial learning project, not affiliated with or endorsed by Amazon Web Services. Service facts are current as of 2026 — pricing and features change, so always confirm against the [AWS docs](https://docs.aws.amazon.com).

## License

MIT
