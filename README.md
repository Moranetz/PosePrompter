# PosePrompter

Build a detailed photo prompt by choosing the pose, outfit, lighting and camera from lists. A jointed figure shows the pose while you choose, and you can send the finished prompt to an image generator from the same page.

The web app is at [pose-prompter.web.app](https://pose-prompter.web.app).

## What you can do

- Choose from 32 categories, or lock the ones you like and shuffle the rest.
- Add your own options to a category.
- Save prompts, and share a set of them with other people as a package.
- Generate images with credits, which are sold through Stripe.

## Run it

You need Node and a Firebase project with email sign-in, Firestore and Storage switched on.

```bash
git clone https://github.com/Moranetz/PosePrompter.git
cd PosePrompter
npm install
cp .env.example .env.local     # add your Firebase values
npm run dev                    # http://localhost:5173
```

[FIREBASE_SETUP_INSTRUCTIONS.md](FIREBASE_SETUP_INSTRUCTIONS.md) covers the Firebase side. Publish the rules in `firestore.rules` and `storage.rules` before anyone signs up, because they keep each person's photos private.

Image generation and payments go through the server in `server/`, which needs its own keys. See [server/README.md](server/README.md).

```bash
npm test
npm run build
```

## Where things are

| Path | What's there |
|---|---|
| `src/` | The React web app |
| `src/data/categories/` | The options in each category |
| `src/components/ArticulatedFigure/` | The jointed figure |
| `server/` | Payments, credits and image generation |
| `PosePrompterApp/` | The iPhone app |

I wrote up the payment mistakes I made here in [poseprompter-stripe-teardown](https://github.com/Moranetz/poseprompter-stripe-teardown).

## License

All rights reserved. See [LICENSE](LICENSE).
