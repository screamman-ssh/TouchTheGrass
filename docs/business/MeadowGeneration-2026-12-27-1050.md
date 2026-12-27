# Meadow Generation

## Overview
Touch The Grass grows a shared pixel-art meadow across your browser tabs on the extension's 5 CSS px grid. The meadow combines three behaviors so it feels natural while keeping web pages easy to read:

1. **Natural patches and flower clusters:** Grass grows in denser patches, lighter areas, and small clearings instead of a uniform wall. Wildflowers appear in loose clusters of 2–5 blooms alongside occasional single flowers, with enough spacing that flower heads never overlap.
2. **Gentle ecological spreading and regrowth:** Wild species gradually spread into neighboring patches over time, and areas you mow or pull regrow with a fresh local species mix. Spreading is bounded so no single species can take over the whole meadow, and your hatched meadow animals wander safely across the meadow without being harmed by scissors.
3. **Diverse plant species and individual shapes:** Common meadow grass stays the most frequent plant, mixed with fescue fans, foxtail plumes, wild oats, arching sedge, tall reeds with cattails, small branching ferns, and low moss cushions. Fourteen wildflower species (the original seven plus tulip, bluebell, dandelion, buttercup, violet, sunflower, and wild lily) each have distinct chunky pixel silhouettes and varied heights, lean, and leaves.

## Compatibility
- Existing saved meadows, growth settings, and tool gestures keep working unchanged.
- Legacy unused seeds and active planted flowers convert one-to-one into unplaced animal eggs on upgrade without losing any rewards.
- One meadow is shared across tabs and websites; wider browser windows reveal more of the same meadow to the right.

## Animal Eggs
- Taking a break rewards an animal egg (either chosen by the user or picked automatically).
- Seven tiny pixel animals are supported: Frog, Chicken, Duckling, Rabbit, Turtle, Snail, and Hedgehog. They and their eggs are small enough to sit among the grass.
- Placing an egg in the meadow makes it wobble and hatch into a wandering animal that persists across reloads (up to 24 animals in the meadow).
- Each animal is randomly placed either behind or in front of the long grass. It keeps that layer while moving and after reloads. Animals behind the grass remain partly visible and can still be picked up with the hand tool.
- Clicking an animal or the small area immediately around it with the hand tool returns it to an unplaced egg of the same species without removing the grass underneath. Scissors always leave animals alone.
- Opening the Toolbox shows an **In meadow** list of placed animals and unhatched eggs with a two-step **Remove** confirmation to permanently remove an individual animal without affecting the grass underneath.

## Animal Interactions
- All animals part the grass as they pass, and the grass springs back afterward.
- Rabbits and turtles occasionally nibble the tips of grass. The tips grow back within a few seconds; saved grass and flowers are not eaten.
- Chickens and ducklings pause to peck at the ground.
- Frogs and snails visit flowers to sniff them, and hedgehogs rest beside flowers.
- When nearby grass is cut or pulled, frogs, chickens, ducklings, and rabbits move a short distance away. Turtles and snails hide, and hedgehogs curl up, before returning to normal. The hand tool can still pick up any animal and return it to an egg.
- These interactions are occasional, keep each animal in its existing layer, and stop when reduced motion is enabled.
