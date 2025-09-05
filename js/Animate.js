// AnimationJob: stateless animation function with t (0-1)
class AnimationJob {
  constructor(drawFunc, duration, getStaticGroup = null) {
    this.drawFunc = drawFunc;
    this.duration = duration;
    this.startTime = millis();
    this.active = true;
    this.getStaticGroup = getStaticGroup || (() => null);
  }
  update(now) {
    let t = (now - this.startTime) / this.duration;
    if (t > 1) t = 1;
    this.drawFunc(t);
    if (t >= 1) {
      this.active = false;
      enableStaticGroups = true;

      // console.log("animation finished");
    }
  }
}

class Animation {
  constructor() {
    this.animations = [];
  }

  // Start a transform animation between two groups (stateless drawFunc)
  transform(group1, group2, duration = 1000) {
    // console.log("Starting transform animation");
    enableStaticGroups = false;
    staticGroups.push(group2);

    if (group1.type !== group2.type) {
      this.morphPolygon(group1, group2, duration);
      return;
    }
    // Remove finished transform animations for the same group (by label)
    this.animations = this.animations.filter((anim) => {
      if (anim.type !== "transform") return true;
      if (!anim.getStaticGroup()) return true;
      return anim.active || anim.getStaticGroup().label !== group1.label;
    });
    let groupType = group1.type || (group1.triangles ? "triangles" : "circles");
    let arr1 = groupType === "triangles" ? group1.triangles : group1.circles;
    let arr2 = groupType === "triangles" ? group2.triangles : group2.circles;
    let animatedGroup = new Group(arr1.length, [], groupType);
    animatedGroup.size = group1.size.copy();
    animatedGroup.pos = group1.pos.copy();
    animatedGroup.label = group1.label;
    let startStates, endStates;
    if (groupType === "triangles") {
      animatedGroup.triangles = arr1.map((t) => new Triangle(t.pos.copy(), t.size, t.rotation));
      startStates = animatedGroup.triangles.map((t) => ({
        pos: t.pos.copy(),
        rot: t.rotation,
        size: t.size,
      }));
      endStates = arr2.map((t) => ({
        pos: t.pos.copy(),
        rot: t.rotation,
        size: t.size,
      }));
    } else {
      animatedGroup.circles = arr1.map((c) => new Circle(c.pos.copy(), c.size));
      startStates = animatedGroup.circles.map((c) => ({
        pos: c.pos.copy(),
        size: c.size,
      }));
      endStates = arr2.map((c) => ({
        pos: c.pos.copy(),
        size: c.size,
      }));
    }
    let drawFunc = (t) => {
      let ease_t = (tt) => ease[easeType](tt);
      if (groupType === "triangles") {
        for (let i = 0; i < animatedGroup.triangles.length; i++) {
          animatedGroup.triangles[i].pos = p5.Vector.lerp(startStates[i].pos, endStates[i].pos, ease_t(t));
          let deltaAngle = endStates[i].rot - startStates[i].rot;
          if (deltaAngle > PI / 3) {
            deltaAngle -= PI / 1.5;
          } else if (deltaAngle < -PI / 3) {
            deltaAngle += PI / 1.5;
          }
          animatedGroup.triangles[i].rotation = startStates[i].rot + deltaAngle * ease_t(t);
          animatedGroup.triangles[i].size = startStates[i].size + (endStates[i].size - startStates[i].size) * ease_t(t);
        }
      } else if (groupType === "circles") {
        for (let i = 0; i < animatedGroup.circles.length; i++) {
          animatedGroup.circles[i].pos = p5.Vector.lerp(startStates[i].pos, endStates[i].pos, ease_t(t));
          animatedGroup.circles[i].size = startStates[i].size + (endStates[i].size - startStates[i].size) * ease_t(t);
        }
      }
    };
    let getStaticGroup = () => animatedGroup;
    let job = new AnimationJob(drawFunc, duration, getStaticGroup);
    job.type = "transform";
    this.animations.push(job);
  }

  // Start a morph-polygon animation between two groups (stateless drawFunc)
  morphPolygon(group1, group2, duration = 1000) {
    staticGroups.push(group2);
    // Remove finished morph-polygon animations for the same group (by label)
    this.animations = this.animations.filter((anim) => {
      if (anim.type !== "morph-polygon") return true;
      if (!anim.getStaticGroup()) return true;
      return anim.active || anim.getStaticGroup().label !== group1.label;
    });
    let type1 = group1.type || (group1.triangles ? "triangles" : "circles");
    let type2 = group2.type || (group2.triangles ? "triangles" : "circles");
    if (type1 === type2) {
      console.error("Groups must be of different types (triangle/circle)");
      return;
    }
    let fromType, toType, fromGroup, toGroup;
    if (type1 === "triangles" && type2 === "circles") {
      fromType = "triangles";
      toType = "circles";
      fromGroup = group1;
      toGroup = group2;
    } else if (type1 === "circles" && type2 === "triangles") {
      fromType = "circles";
      toType = "triangles";
      fromGroup = group1;
      toGroup = group2;
    }
    if (
      (fromType === "triangles" ? fromGroup.triangles?.length : fromGroup.circles?.length) !==
      (toType === "triangles" ? toGroup.triangles?.length : toGroup.circles?.length)
    ) {
      console.error("Groups must have the same number of shapes");
      return;
    }
    const n = 100;
    let count = fromType === "triangles" ? fromGroup.triangles.length : fromGroup.circles.length;
    let morphPolygons = [];
    for (let i = 0; i < count; i++) {
      let offset = radians(random(-60, 60));
      let fromPoly = [];
      let triRotFrom = fromType === "triangles" ? fromGroup.triangles[i].rotation || 0 : 0;
      let triRotTo = toType === "triangles" ? toGroup.triangles[i].rotation || 0 : 0;
      if (fromType === "triangles") {
        let tri = fromGroup.triangles[i];
        let triVerts = tri.getVertices();
        for (let j = 0; j < 3; j++) {
          let v0 = triVerts[j];
          let v1 = triVerts[(j + 1) % 3];
          for (let k = 0; k < n / 3; k++) {
            let t = k / (n / 3);
            fromPoly.push(p5.Vector.lerp(v0, v1, t));
          }
        }
      } else {
        let circ = fromGroup.circles[i];
        let angleShift = triRotTo + offset;
        for (let j = 0; j < n; j++) {
          let angle = (TWO_PI * j) / n + angleShift;
          fromPoly.push(createVector(circ.pos.x + cos(angle) * circ.size, circ.pos.y + sin(angle) * circ.size));
        }
      }
      let toPoly = [];
      if (toType === "triangles") {
        let tri = toGroup.triangles[i];
        let triVerts = tri.getVertices();
        for (let j = 0; j < 3; j++) {
          let v0 = triVerts[j];
          let v1 = triVerts[(j + 1) % 3];
          for (let k = 0; k < n / 3; k++) {
            let t = k / (n / 3);
            toPoly.push(p5.Vector.lerp(v0, v1, t));
          }
        }
      } else {
        let circ = toGroup.circles[i];
        let angleShift = triRotFrom + offset;
        for (let j = 0; j < n; j++) {
          let angle = (TWO_PI * j) / n + angleShift;
          toPoly.push(createVector(circ.pos.x + cos(angle) * circ.size, circ.pos.y + sin(angle) * circ.size));
        }
      }
      morphPolygons.push({ fromPoly, toPoly });
    }
    let drawFunc = (t) => {
      let kof = (tt) => ease[easeType](tt);
      if (t < 1) {
        for (let i = 0; i < morphPolygons.length; i++) {
          // Set color for each morphing shape from toGroup
          strokeWeight(lineWeight);
          noFill();
          if (toType === "circles" && toGroup.circles[i]?.color) {
            stroke(toGroup.circles[i].color);
          } else if (toType === "triangles" && toGroup.triangles[i]?.color) {
            stroke(toGroup.triangles[i].color);
          } else {
            stroke(baseLineColor);
          }
          beginShape();
          for (let j = 0; j < n; j++) {
            let v = p5.Vector.lerp(morphPolygons[i].fromPoly[j], morphPolygons[i].toPoly[j], kof(t));
            vertex(v.x, v.y);
          }
          endShape(CLOSE);
        }
      }
    };
    let getStaticGroup = () => toGroup;
    let job = new AnimationJob(drawFunc, duration, getStaticGroup);
    job.type = "morph-polygon";
    this.animations.push(job);
  }

  // Build animation: stateless drawFunc per shape, with per-shape delay
  build(group, delay = 0, mode = "single", duration) {
    if (mode !== "single") return;
    if (group.type === "triangles") {
      for (let i = 0; i < group.triangles.length; i++) {
        const tri = group.triangles[i];
        const startTime = millis() + i * delay;
        let drawFunc = (t) => {
          if (t < 0) return;
          if (t > 1) t = 1;
          let verts = tri.getVertices();
          let totalLen = 0;
          let segLens = [];
          for (let j = 0; j < 3; j++) {
            let v0 = verts[j];
            let v1 = verts[(j + 1) % 3];
            let len = p5.Vector.dist(v0, v1);
            segLens.push(len);
            totalLen += len;
          }
          let drawLen = totalLen * t;
          beginShape();
          let drawn = 0;
          for (let j = 0; j < 3; j++) {
            let v0 = verts[j];
            let v1 = verts[(j + 1) % 3];
            let segLen = segLens[j];
            if (drawn + segLen < drawLen) {
              vertex(v0.x, v0.y);
              vertex(v1.x, v1.y);
              drawn += segLen;
            } else {
              let remain = drawLen - drawn;
              let tt = remain / segLen;
              let v = p5.Vector.lerp(v0, v1, tt);
              vertex(v0.x, v0.y);
              vertex(v.x, v.y);
              break;
            }
          }
          endShape();
        };
        let getStaticGroup = () => animatedGroup;
        let job = new AnimationJob(drawFunc, duration, getStaticGroup);
        job.type = "build-triangle";
        job.startTime = startTime;
        this.animations.push(job);
      }
    } else if (group.type === "circles" && Array.isArray(group.circles)) {
      for (let i = 0; i < group.circles.length; i++) {
        const circ = group.circles[i];
        const startTime = millis() + i * delay;
        let drawFunc = (t) => {
          if (t < 0) return;
          if (t > 1) t = 1;
          // stroke(220);
          // strokeWeight(2);
          noFill();
          let startAngle = -HALF_PI;
          let endAngle = startAngle + t * TWO_PI;
          arc(circ.pos.x, circ.pos.y, circ.size * 2, circ.size * 2, startAngle, endAngle);
        };
        let getStaticGroup = () => animatedGroup;
        let job = new AnimationJob(drawFunc, duration, getStaticGroup);
        job.type = "build-circle";
        job.startTime = startTime;
        this.animations.push(job);
      }
    }
  }

  clearAll() {
    this.animations = [];
    animatedGs = [];
  }

  update() {
    let now = millis();
    for (let anim of this.animations) {
      if (anim.active) anim.update(now);
    }
    // Rebuild animatedGs
    animatedGs = [];
    for (let anim of this.animations) {
      // Only show active animations; do not keep finished groups on screen
      if (anim.active) {
        if (anim.type !== "morph-polygon" && anim.getStaticGroup) {
          let g = anim.getStaticGroup();
          if (g) animatedGs.push(g);
        }
        // For morph-polygon, nothing is pushed while animating (drawn directly)
      }
    }
  }
}

// Singleton instance
const animation = new Animation();
