function sleep(ms) {
  staticGroups = [];
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function chainTransforms(start = 0, end = groups.length - 1, duration = 600, delay = 0, decrease = 0) {
  // Switch to animation mode
  mode = "animate";

  function startNextTransform(index) {
    if (index < start || index >= end) return; // Only act on specified range

    // Clear any existing animations
    animation.clearAll();
    staticGroups = [];

    // Start transform from current group to next group
    animation.transform(groups[index], groups[index + 1], duration);
    duration -= decrease;

    // Set up one-time listener for animation completion
    let checkComplete = setInterval(() => {
      // Check if current animation is finished
      if (!animation.animations.some((anim) => anim.active)) {
        clearInterval(checkComplete);
        // Start next pair after a short delay
        setTimeout(() => startNextTransform(index + 1), delay);
      }
    }, 50);
  }

  // Start with first group in range
  startNextTransform(start);
}

async function transitionAndSpread(duration, pre, center, f) {
  /*
    for 3circles animation: ease type = 'inOutQuart'; transitionAndSpread(400,28,14,0.8); 

    */
  stickyGroups = []
  if (pre != null && pre < 2 * center) {
    return Promise.reject(new Error("pre group must be last"));
  }
  mode = "animate";

  // pre pattern (keep existing pre-move if group 28 exists)
  if (pre != null) {
    animation.transform(groups[pre], groups[center], duration);
    await sleep(duration);
  }

  // Extend pattern to 14 iterations: anchors 14..27, cols 0..13
  const count = center;
  const anchors = Array.from({ length: count }, (_, i) => count + i);
  const cols = Array.from({ length: count }, (_, i) => i);

  // show first anchor if available
  if (groups[anchors[0]]) stickyGroups.push(groups[anchors[0]]);

  for (let j = 0; j < count; j++) {
    const anchorIdx = anchors[j];
    const colIdx = cols[j];

    // skip if anchor or target column group doesn't exist
    if (!groups[anchorIdx] || !groups[colIdx]) continue;

    // short: anchor -> column (use shortened duration)
    animation.transform(groups[anchorIdx], groups[colIdx], Math.round(duration * f));
    await sleep(Math.round(duration * f));

    // sticky: keep the filled columns so far
    stickyGroups = cols
      .slice(0, j + 1)
      .map((idx) => groups[idx])
      .filter(Boolean);

    // if there is a next anchor, move current anchor -> next anchor
    if (j < anchors.length - 1 && groups[anchors[j + 1]]) {
      animation.transform(groups[anchorIdx], groups[anchors[j + 1]], duration);
      await sleep(duration);

      // after full anchor move, include the new anchor with current columns
      stickyGroups = stickyGroups.concat([groups[anchors[j + 1]]]).filter(Boolean);
    }
  }

  // final state: ensure last anchor is present
  const lastAnchor = anchors[anchors.length - 1];
  if (groups[lastAnchor] && !stickyGroups.includes(groups[lastAnchor])) {
    stickyGroups.push(groups[lastAnchor]);
  }
}

function style1(callback, duration) {}

async function allToLast(duration, delay, first, last) {
  mode = 'animate'
  // push all groups to stickyGroups and remove before transform occcurs
  for (let i = first; i < last; i++) {
    stickyGroups.push(groups[i]);
  }

  for (let i = first; i < last; i++) {
    // remove groups[i] from stickyGroups
    stickyGroups = stickyGroups.filter(g => g !== groups[i]);
    animation.transform(groups[i], groups[last], duration);
    await sleep(delay);
  }

  // await sleep(delay*i); i++;  animation.transform(groups[2],  groups[8], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[3],  groups[8], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[4],  groups[8], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[5],  groups[8], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[6],  groups[8], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[7],  groups[8], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[8],  groups[8], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[9],  groups[14], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[10], groups[14], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[11], groups[14], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[12], groups[14], duration);
  // await sleep(delay*i); i++;  animation.transform(groups[13], groups[14], duration);

}

function threeCirc3(duration) {
  mode = 'animate'
  animation.transform(groups[15], groups[14], duration);
  animation.transform(groups[0], groups[16], duration);
  animation.transform(groups[1], groups[17], duration);
  animation.transform(groups[2], groups[18], duration);
  animation.transform(groups[3], groups[19], duration);
  animation.transform(groups[4], groups[20], duration);
  animation.transform(groups[5], groups[21], duration);
  animation.transform(groups[6], groups[22], duration);
  animation.transform(groups[7], groups[23], duration);
  animation.transform(groups[8], groups[24], duration);
  animation.transform(groups[9], groups[25], duration);
  animation.transform(groups[10], groups[26], duration);
  animation.transform(groups[11], groups[27], duration);
  animation.transform(groups[12], groups[28], duration);
  animation.transform(groups[13], groups[29], duration);
}


function pairs(){
    animation.transform(groups[0], groups[8], duration);
    animation.transform(groups[1], groups[9],  duration);
    animation.transform(groups[2], groups[10], duration);
    animation.transform(groups[3], groups[11], duration);
    animation.transform(groups[4], groups[12], duration);
    animation.transform(groups[5], groups[13], duration);
    animation.transform(groups[6], groups[14], duration);
    animation.transform(groups[7], groups[15], duration);
}