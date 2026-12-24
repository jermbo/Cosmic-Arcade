# Cosmic Arcade

I was looking at the games on my phone and wishing they were slightly different. What if this game had power-ups? What if that game was mashed up with another genre? I've had that kind of list in the back of my head for years.

As a developer who's forced to use AI all the time at work, I wondered whether it's possible to have fun with the technology. Work isn't a great place to find out. There's always a deadline and something on the line. Games felt like the right sandbox. This site is my playground: a personal arcade in the browser where I finally build the things I always meant to make, in public. Different genres pull on different muscles, different engines make me think differently, and nobody gets hurt if I break something.

I'm still learning what AI is actually good at and where it falls flat. If a game stops being fun to make, I set it down and pick up something else.

I wrote more about [how I use AI](src/pages/how-i-use-ai.astro), including the stuff I'm still torn about. The [vision](docs/vision.md) says who this is for and what it isn't.

## Run it

You need Node 22.23.4 or higher.

```bash
npm ci
npm run dev
```

It builds every game first, then opens the site at `http://localhost:4000`.

No Node? Docker works too. Same address, and the page reloads when you save a file.

```bash
docker compose up --build --watch
```

[Running the arcade](docs/running-the-arcade.md) has the other commands, how to add a game, and what to do when something breaks.

## How I work here

I give AI direction, it builds something I can react to, I push back, and we iterate. When a game needs more than vibes, I write it down first: a small [plan](docs/initiatives/) becomes a spec and bite-sized stories, and the choices that matter end up in a decision log so I don't forget why I picked one path over another. Not every game gets that stack. The messy parts of the loop are on the site; the plans and logs live in `docs/` when I need them.

That's the experiment. I'm not trying to ship a product line. I'm trying to see what sticks, stay honest about how it got built, and keep the copycats and dumb ideas out of the way so the good ones have room.
