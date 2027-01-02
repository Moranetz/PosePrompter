# PosePrompter

<img src="docs/natural-grace.jpg" width="440" alt="A faceless wooden artist's figure sweeping back a mane of glossy red hair, one hand on its hip. The plate says NATURAL GRACE.">

PosePrompter is for people who can picture a photo and can't describe it well enough for an image generator. It has 32 menus. You can lock the parts you like, shuffle the rest, and make the image without leaving the page.

One of the poses here is a hand brushing hair back, "caught mid-gesture in moment of natural grace". Nobody caught it. You chose it from a menu, along with the light, the clothes and the camera, and a jointed figure held the pose while you decided.

Turning a look into menus makes you name things people usually leave unsaid. Bodies come with a body fat percentage. Spontaneity is spelled out as an instruction. That's uncomfortable to read, and it's also what an image generator needs.

Pictures are paid for with credits, and I got those payments wrong in several ways. I wrote up the mistakes in [their own project](https://github.com/Moranetz/poseprompter-stripe-teardown). What this one can't tell you is whether the finished picture looks like the one you had in mind.

<img src="docs/studio.png" width="760" alt="The builder. A wooden figure stands on a round stand with one hand in its red hair, and the brass plate under it says LEANING S-CURVE GESTURE. The menus and the finished prompt are on the right.">

Tap an arm, a leg or the hair to open its menu. The figure has no face until you pick one.

The web app is at [pose-prompter.web.app](https://pose-prompter.web.app). It still has the older, dark look.

## What you can do

- Add your own options to a category.
- Save prompts, and switch the built-in packages of options on or off. Sharing packages between people isn't finished.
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

Without a Stripe key the buy buttons are hidden, and building and copying prompts still works.

## Where things are

| Path | What's there |
|---|---|
| `src/` | The React web app |
| `src/data/categories/` | The options in each category |
| `src/studio/` | The builder screen and the wooden figure. `pose.js` turns each choice into joint angles |
| `server/` | Payments, credits and image generation |
| `PosePrompterApp/` | The iPhone app. It builds and copies prompts; making images and buying credits are switched off until it can talk to the server |

## License

All rights reserved. See [LICENSE](LICENSE).
