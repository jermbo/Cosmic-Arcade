# Crash Report tuning

The numbers to change after a play test. All of them are in `src/config.ts`, except where the table says so. After a change, run `npm run bot 16` and check that `idle` scores low and `keen` scores high.

A change to `config.ts` or to a junction drops the saved replays. It does not touch the scores.

## The clock

The clock counts real seconds. Slow motion does not stretch it.

| What | Value now | Where |
| --- | --- | --- |
| Start time: Sleepy Tee | 20 s | `timeLimit` in `src/levels/` |
| Start time: Four Corners | 22 s | same |
| Start time: Tanker Alley | 25 s | same |
| Start time: Market Cross | 27 s | same |
| Start time: The Whirl | 25 s | same |
| Start time: Gridlock Grand | 30 s | same |

These are the only things that add time or hold the clock. Set one to 0 to turn it off.

| When this happens | Effect now | Setting |
| --- | --- | --- |
| A bus or a tanker is wrecked | +1.5 s | `clock.add.bonusWreck` |
| The chain reaches 10, 20, 30... | +1 s | `clock.add.chain`, `clock.chainStep` |
| The Crashbreaker goes off | +1.5 s | `clock.add.breaker` |
| Most time that one run can add | 10 s | `clock.maxAdded` |
| The big surprise goes off | +2.5 s | `clock.add.surprise` |
| The first hit | Clock holds for 0.8 s | `clock.holdAtFirstHit` |
| The clock is at 0 and a wreck still burns | Run waits up to 2 s | `clock.waitForFire` |

A run also ends early when nothing gets hit.

| What | Value now | Setting |
| --- | --- | --- |
| Wait after the last hit | 3.5 s | `run.settleTime` |
| The same, with a Crashbreaker ready or not earned yet | 6 s | `run.settleTimeArmed` |
| How long the "Run ends" bar shows | 2 s | `run.settleWarn` |

## How easy chains are

A chain must need the player. These numbers decide how far a crash goes by itself.

| What | Value now | Setting |
| --- | --- | --- |
| Wrecks to earn the first Crashbreaker | 2 for the Boomer, 3 for the others (was 0: it started full) | `cars.*.breakerStart` |
| Wrecks to charge it again, and more each time | 6, +2 (was 5, +1) | `breaker.wrecksToFill`, `breaker.wrecksToFillMore` |
| Size of the Crashbreaker blast | 13 m (was 17 m) | `breaker.radius` |
| How far it throws your car: up and sideways | 8, 11 m/s (was 12, 17 m/s) | `breaker.selfJump`, `breaker.selfPush` |
| Each blast that another blast sets off, next to the one before | 0.75 (was 1) | `links.fade` |
| The smallest that a linked blast can get | 0.4 of full size | `links.smallest` |
| Cars and vans that catch fire | 0.14 (was 0.2) | `carFire.share` |
| Traffic that touches a wreck slower than this only stops | 6 m/s (was: any touch wrecked it) | `traffic.bumpSpeed` |
| Vehicles that drive in after the crash | 0.7 (was 1) | `traffic.reserve` |
| Speed of traffic after the crash | 1.15 (was 1.3) | `traffic.crashSpeed` |

**Chains too easy?** Raise `breakerStart` first, then lower `links.fade`. **Chains too hard?** Raise `links.fade` to 0.85 first, then `breaker.radius`. Change one number at a time.

## The cars

All in `cars` in `src/config.ts`. Speed, steering and push are next to the normal value, so 1 is normal.

| Car | Price | Speed | Steering | Grip | Mass | Push |
| --- | --- | --- | --- | --- | --- | --- |
| Boomer | free | 1 | 1 | 5.5 | 2.4 | 1 |
| Trickster | $3M | 1.06 | 1.2 | 6.5 | 1.8 | 1.1 |
| Hopper | $10M | 1.15 | 1.1 | 6 | 1.5 | 1 |
| Bruiser | $25M | 0.88 | 0.7 | 4.2 | 6 | 0.8 |

Only the Boomer charges its Crashbreaker again (`breakerRecharges`). The others get one blast for each run.

| Power | What to change | Value now |
| --- | --- | --- |
| Traps | What it throws, in order: `powers.traps.load` | barrel, oil, barrel |
| Traps | Size and life of the oil: `oilRadius`, `oilTime` | 5 m, 9 s |
| Traps | Time until a barrel blows up: `fuse` | 1 s |
| Hop | How far it can jump: `powers.hop.range` | 45 m |
| Hop | Longest drive after a jump: `maxTime` | 2.6 s |
| Hop | Wrecks to charge it, and more each time: `wrecksToFill`, `wrecksToFillMore` | 5, +1 |
| Ram | How long it lasts: `powers.ram.time` | 0.9 s |
| Ram | Wrecks to charge it, and more each time | 6, +2 |

## The garage

Each finished run puts all of its money in the bank. A run that the player leaves or restarts pays nothing.

**Test mode** makes each car free to drive. It is off for new saves (`garage.testMode` in `src/config.ts`), and the switch is hidden. Tap the game name on the title seven times to show it in the garage. An old save keeps its own value.

## The big surprises

All in `surprise` in `src/config.ts`. Each surprise has its own block there for speed, size and blast. The place of the trigger is in the junction file.

| What | Setting |
| --- | --- |
| Money for setting it off | `surprise.value` |
| Size and weight of the trigger | `surprise.triggerSize`, `surprise.triggerMass` |
| How fast another wreck must hit the trigger | `surprise.wreckSpeed` |

The pay and the numbers of the odd jobs are in `jobs` in the junction files.

## The Evening News

All in `news` in `src/config.ts`.

| Feeling | Change | Value now |
| --- | --- | --- |
| The studio stays too long | Lower `news.studio` | 3 s |
| The slow part is too slow or too fast | `news.slow` | 0.32 |
| A moment lasts too long | Lower `news.longest` | 4 s |

## If the game feels...

| Feeling | Change | Value now |
| --- | --- | --- |
| Steering is stiff | Raise `player.steerRate` | 95 |
| Steering is twitchy | Lower `player.steerResponse` | 12 |
| Not enough drift | Lower `player.grip` | 5.5 |
| The push is too weak or too strong | `aftertouch.accel` | 52 (was 75) |
| The pushed wreck goes too slow or too fast | `aftertouch.maxSpeed` | 19 m/s (was 26) |
| The push runs out too soon or too late | `aftertouch.meter`, `aftertouch.refill` | 3 s, 0.25 s (were 4 s, 0.45 s) |
| The push with an empty meter is too weak or too strong | `aftertouch.emptyPush` | 0.15 (was 0.35) |
| The camera is too close or too far after the crash | `camera.crashRadius`, `camera.crashRadiusMax` | 21 m, 32 m |
| The camera does not stay on the car | Raise `camera.followPlayer` (most is 1) | 0.85 |
| The camera moves too much | Lower `camera.followSpeed` | 7 |
| Roads are empty | Raise `traffic.density`, or `density` in one junction | 1.8 |
| Too few cars come in after the crash | Raise `traffic.reserve` | 0.7 |
| The junction wrecks itself | Lower `traffic.reckless` | 0.08 |
| Chains break too soon | Raise `score.chainWindow` | 4 s |
| Not enough explosions | Raise `carFire.share` | 0.14 |
| The Crashbreaker charges too slowly | Lower `breaker.wrecksToFill` | 6 |
