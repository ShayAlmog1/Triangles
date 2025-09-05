class Group {
  constructor(count, parentArray, type) {
    // Accept triangles array as a parameter
    this.pos = createVector(mouseX, mouseY);
    this.size = createVector(200 * count, 230);
    this.triangles = [];
    this.circles = [];
    this.type = type;
    this.verts = [];
    this.intersections = [];
    this.regions = [];
    this.areas = [];
    this.toggleRegions = true;
    this.label = "";
    this.regSign = "";
    this.envSign = "";
    this.signature = "";
    this.network = "";
    this.error = false;
    this.boxOffset = 10;
    this.textSize = 20;
    this.localToggle = true;
    this.order = [2, 0, 1];
    this.pallette = [
      color(20, 0, 20),
      color(20, 0, 40),
      color(20, 0, 60),
      color(20, 0, 80),
      color(20, 0, 100),
      color(20, 0, 120),
    ];

    this.pointCount = 0;

    this.parent = null;
    this.inSelectionGroup = false;

    if (type === "triangles") {
      for (let i = 0; i < count; i++) {
        if (randomise) {
          let offset = createVector(((i % 10) * width) / 10, (Math.floor(i / 10) * height) / 10);
          let triangle = new Triangle(p5.Vector.add(this.pos, offset), random(1, 100), random(0, TWO_PI));
          this.triangles.push(triangle);
          parentArray.push(triangle); // Push the triangle to the global array
        } else {
          let offset = createVector(200 * i + 90, 125);
          let triangle = new Triangle(p5.Vector.add(this.pos, offset), triStartSize /* + 30 * i*/, 0); //radians(i*10))//random(-PI / 3, PI / 3));
          this.triangles.push(triangle);
          parentArray.push(triangle); // Push the triangle to the global array
        }
      }
    }
    if (type === "circles") {
      for (let i = 0; i < count; i++) {
        let offset = createVector(200 * i + 90, 125);
        let circle = new Circle(p5.Vector.add(this.pos, offset), triStartSize /* + 30 * i*/);
        this.circles.push(circle);
        parentArray.push(circle); // Push the circle to the global array
      }
    }
  }

  display() {
    if (!this.isOnScreen()) return;
    this.textSize = 25; //clamp(this.size.x / 30, min(this.size.x / 6, 20), 30);
    // Draw bounding rectangle
    this.drawBox();

    if (toggleLabel) {
      this.drawLabel();
    }

    this.resize();
    this.updateLabel();

    if (this.type === "triangles") {
      this.findAllIntersections();
      this.findContainedVerts();
    }

    // this.drawTriangles(); // for testing. normally draw after regions

    if (toggleRegions || regionsSwitch > 0) {
      this.getRegionsAndSignature();
    }
    if (toggleRegions || regionsSwitch === 1) {
      this.drawRegions();
    }

    if (toggleRegions || regionsSwitch === 2) {
      this.drawFlipableRegions();
    }

    if (toggleAreaStats) {
      this.displayAreaStats();
    }

    if (toggleTriangles) {
      this.drawTriangles();
      this.drawCircles();
    }

    if (toggleMarks){ // && this.localToggle && toggleTriangles) {
      this.markPoints();
    }

    if (toggleNetwork) {
      this.getRegionsAndSignature();
      this.drawNetwork();
      this.drawCentroids();
    }

    if (toggleGroupIndex) {
      this.drawIndex();
    }
  }

  drawTriangles() {
    // stroke(120);
    // strokeWeight(2);

    for (let i = 0; i < this.triangles.length; i++) {
      if (toggleColors) {
        this.triangles[i].color = colors[i];
      } else {
        this.triangles[i].color = baseLineColor;
      }
      if (i === this.hide) {
        this.triangles[i].color = [255, 255, 255, 10];
      }
      this.triangles[i].display();
    }
  }

  drawCircles() {
    // stroke(120);
    for (let i = 0; i < this.circles.length; i++) {
      if (toggleColors) {
        this.circles[i].color = colors[i];
      } else {
        this.circles[i].color = baseLineColor;
      }
      if (i === this.hide) {
        this.circles[i].color = [255, 255, 255, 10];
      }

      this.circles[i].display();
    }
  }

  updateLabel() {
    if (this.triangles.length === 2) {
      this.label = this.findConfiguration(this.triangles[0], this.triangles[1]);
    } else if (this.triangles.length === 3) {
      let tags = this.findConfigutarion3(this.triangles);
      this.reorder = this.sortLabel(tags);
      this.label = `${tags[0]}-${tags[1]}-${tags[2]}`;
    }
  }

  sortLabel(tags) {
    // Pair each element with its index
    let paired = tags.map((value, index) => [value, index]);
    // Sort the paired array by value
    paired.sort((a, b) => a[0] - b[0]);
    // Extract the sorted input values
    for (let i = 0; i < tags.length; i++) {
      tags[i] = paired[i][0];
    }
    // Reorder the global order array based on how indices were rearranged
    return paired.map((pair) => this.order[pair[1]]);
  }

  highlight() {
    stroke(40, 0, 200, 128);
    noFill();
    strokeWeight(3);
    rect(this.pos.x, this.pos.y, this.size.x, this.size.y);
    this.display();
  }

  contains(x, y) {
    return x > this.pos.x && x < this.pos.x + this.size.x && y > this.pos.y && y < this.pos.y + this.size.y;
  }

  startMove() {
    dragOffset = createVector(mouseX - this.pos.x, mouseY - this.pos.y);
  }

  move(newX, newY) {
    let deltaX = newX - this.pos.x;
    let deltaY = newY - this.pos.y;

    this.pos.set(newX, newY);

    for (let t of this[this.type]) {
      t.pos.add(deltaX, deltaY);
    }
  }

  startScale() {
    this.center = createVector((this.pos.x * 2 + this.size.x) / 2, (this.pos.y * 2 + this.size.y) / 2);
    this.initialDistance = dist(mouseX, mouseY, this.center.x, this.center.y);

    // Store each triangle's initial offset and size
    for (let t of this[this.type]) {
      t._initialOffset = p5.Vector.sub(t.pos, this.center);
      t._initialSize = t.size;
    }
  }

  scale(factor = 0) {
    let center = this.center; // Use the stored center
    let currentDistance = dist(mouseX, mouseY, center.x, center.y);
    let scaleRatio;
    if (factor == 0) {
      scaleRatio = currentDistance / this.initialDistance;
    } else {
      scaleRatio = factor;
    }

    for (let t of this[this.type]) {
      // Scale position relative to group center
      let scaledOffset = p5.Vector.mult(t._initialOffset, scaleRatio);
      t.pos = p5.Vector.add(center, scaledOffset);

      // Scale triangle size
      t.size = t._initialSize * scaleRatio;
    }
  }

  startRotate() {
    this.center = createVector((this.pos.x * 2 + this.size.x) / 2, (this.pos.y * 2 + this.size.y) / 2);
    this.initialAngle = atan2(mouseY - this.center.y, mouseX - this.center.x);
    for (let t of this[this.type]) {
      t._initialOffset = p5.Vector.sub(t.pos, this.center);
      t._initialRotation = t.rotation || 0;
    }
  }

  rotate() {
    let center = this.center;
    let currentAngle = atan2(mouseY - center.y, mouseX - center.x);
    let angleDelta = currentAngle - this.initialAngle;

    for (let t of this[this.type]) {
      // Rotate position
      let rotated = t._initialOffset.copy().rotate(angleDelta);
      t.pos = p5.Vector.add(center, rotated);

      // Rotate triangle itself (if you want triangles to rotate visually)
      t.rotation = t._initialRotation + angleDelta;
    }
  }

  resize() {
    let verts = [];
    if (this.type === "triangles") {
      verts = this.triangles.map((t) => t.getVertices()).flat();
    }

    if (this.type === "circles") {
      this.circles.forEach((c) => {
        verts.push(p5.Vector.add(c.pos, createVector(c.size, 0)));
        verts.push(p5.Vector.add(c.pos, createVector(-c.size, 0)));
        verts.push(p5.Vector.add(c.pos, createVector(0, c.size)));
        verts.push(p5.Vector.add(c.pos, createVector(0, -c.size)));
      });
    }

    let max = {
      x: Math.max(...verts.map((v) => v.x)),
      y: Math.max(...verts.map((v) => v.y)),
    };
    let min = {
      x: Math.min(...verts.map((v) => v.x)),
      y: Math.min(...verts.map((v) => v.y)),
    };

    let margin = (max.x - min.x) * marginRatio.x;

    this.pos.set(min.x - margin, min.y - margin);
    this.size.set(max.x - min.x + 2 * margin, max.y - min.y + 2 * margin + this.textSize);
    this.max = max;
    this.min = min;
  }

  // copyToClipboard() {
  //   console.log("group copy");

  //   return {
  //     pos: this.pos.copy(),
  //     // size: this.size.copy(),3
  //     type: this.type,
  //     count: this[this.type].length,

  //   };
  // }

  // pasteFromClipboard(clipboard) {
  //   console.log("group copy");
  //   groups.push(new Group(clipboard.count, groups, clipboard.type));
  //   // this.move(clipboard.pos.x, clipboard.pos.y);
  //   // this.scaleToWidth(clipboard.size.x);
  // }

  findConfiguration(triA, triB) {
    let vertsA = triA.containsVerts(triB);
    let vertsB = triB.containsVerts(triA);
    let intersections = triA.findIntersections(triB).length;

    if (intersections === 6) {
      return "6";
    }
    if (vertsA === 1 && vertsB === 1) {
      return "3";
    } else if (vertsA === 1 || vertsB === 1) {
      if (intersections === 2) {
        return "2";
      } else if (intersections === 4) {
        return "4";
      }
    } else if (vertsA === 2 || vertsB === 2) {
      return "5";
    } else if (vertsA === 3 || vertsB === 3) {
      return "8";
    } else if (vertsA === 0 && vertsB === 0) {
      if (intersections === 0) {
        return "1";
      } else if (intersections === 4) {
        return "7";
      }
    } else {
      return `intersections: ${intersections} | verts contained : ${min(vertsA, vertsB)},${max(vertsA, vertsB)}`;
    }
  }

  findConfigutarion3(triangles) {
    let tags = [];
    for (let i = 0; i < 3; i++) {
      tags.push(this.findConfiguration(triangles[i], triangles[(i + 1) % 3]));
    }
    return tags;
  }

  findAllIntersections() {
    if (this.triangles.length < 2) return;
    let intrABC = []; // intersecsiont between AB, BC and CA
    this.intersections = [];
    intrABC[0] = this.triangles[0].findIntersections(this.triangles[1]);

    if (this.triangles.length === 2) {
      intrABC[0].forEach((intr) => {
        this.intersections.push({ pos: intr, type: "i" });
      });
    }

    if (this.triangles.length === 3) {
      intrABC[1] = this.triangles[1].findIntersections(this.triangles[2]);
      intrABC[2] = this.triangles[2].findIntersections(this.triangles[0]);

      for (let i = 0; i < 3; i++) {
        intrABC[i].forEach((intr) => {
          if (this.triangles[(i + 2) % 3].contains(intr.x, intr.y)) {
            //if third triangle contains intersection
            this.intersections.push({ pos: intr, type: "I" });
          } else {
            this.intersections.push({ pos: intr, type: "i" });
          }
        });
      }
    }
  }

  findContainedVerts() {
    let count = this.triangles.length;
    this.verts = [];

    for (let i = 0; i < count; i++) {
      let verts = this.triangles[i].getVertices();
      for (let vert of verts) {
        let containment = 0;
        // find contained vetrs
        if (
          this.triangles[(i + 1) % count].contains(vert.x, vert.y) ||
          this.triangles[(i + count - 1) % count].contains(vert.x, vert.y)
        ) {
          containment++;
        }
        // find doubly contained vetrs
        if (
          count === 3 &&
          this.triangles[(i + 1) % 3].contains(vert.x, vert.y) &&
          this.triangles[(i + 2) % 3].contains(vert.x, vert.y)
        ) {
          containment++;
        }

        let type = containment === 0 ? "v" : containment === 1 ? "V" : "W";

        this.verts.push({ pos: vert, type: type });
      }
    }
  }

  markPoints() {
    this.intersections.forEach((i) => {
      if (i.type === "I") {
        stroke(0, 0, 255);
        strokeWeight(pointSizeL);
        point(i.pos.x, i.pos.y);
      }
      stroke(255, 0, 0);
      strokeWeight(pointSize);
      point(i.pos.x, i.pos.y);
    });

    this.verts.forEach((v) => {
      if (v.type === "W") {
        stroke(0, 0, 255);
        strokeWeight(pointSizeL);
        point(v.pos.x, v.pos.y);
      }
      if (v.type === "W" || v.type === "V") {
        stroke(0, 255, 0);
        strokeWeight(pointSize);
        point(v.pos.x, v.pos.y);
      }
    });
  }

  drawLabel() {
    this.error ? fill(200, 0, 0) : fill(180);
    noStroke();
    textSize(this.textSize);
    textAlign(CENTER, CENTER);
    if (true) {
      // let textColor = map(this.pos.y+this.size.y, )
      // let txtSize = map(this.pos.y + this.size.y, 150, 410, 0, 35);
      // let txtSize = map(this.pos.y + this.size.y, 600, 160, 0, 35);
      let txtSize = map(this.size.x, 0, 200, 0, 35);
      if (txtSize < 0) txtSize = 0;
      if (txtSize > 35) txtSize = 35;
      if (false){
        let egdecColor = '#b90044ff'
        stroke(egdecColor);
        strokeWeight(map(mouseX, 0, width, 0, 4));
      }
      textSize(txtSize);
      // textSize(35);
    }

    text(this.label, this.pos.x + this.size.x / 2, this.pos.y + this.size.y - this.textSize / 5); //1.6
  }

  isolatePair() {
    if (this.triangles.length === 3) {
      fill(150, 150);
      noStroke();
      textSize(this.textSize);
      let boxWidth = this.textSize * 0.8;
      let f = 1.5;
      let pos = {
        x: this.pos.x + this.size.x / 2,
        y: this.pos.y + this.size.y,
      };
      if (mouseY > pos.y - (2 * this.textSize) / 2 && mouseY < pos.y) {
        if (mouseX > pos.x - f * boxWidth && mouseX < pos.x - 0.5 * boxWidth) {
          rect(pos.x - f * boxWidth, pos.y - (2 * this.textSize) / 2, boxWidth, (2 * this.textSize) / 2);
          this.hide = this.reorder[0];
          this.localToggle = false;
        } else if (mouseX > pos.x - boxWidth / 2 && mouseX < pos.x + boxWidth / 2) {
          rect(pos.x - boxWidth / 2, pos.y - (2 * this.textSize) / 2, boxWidth, (2 * this.textSize) / 2);
          this.hide = this.reorder[1];
          this.localToggle = false;
        } else if (mouseX > pos.x + 0.5 * boxWidth && mouseX < pos.x + f * boxWidth) {
          rect(pos.x + 0.5 * boxWidth, pos.y - (2 * this.textSize) / 2, boxWidth, (2 * this.textSize) / 2);
          this.hide = this.reorder[2];
          this.localToggle = false;
        } else {
          this.hide = null;
          this.localToggle = true;
        }
      } else {
        this.hide = null;
        this.localToggle = true;
      }
    }
  }

  drawBox() {
    if ((enableBox && this.contains(mouseX, mouseY)) || this.inSelectionGroup) {
      strokeWeight(1);
      stroke(30);
      noFill();
      rect(this.pos.x, this.pos.y, this.size.x, this.size.y);
    }
  }

  flip(direction) {
    let verts = this.triangles.map((t) => t.getVertices()).flat();

    let max = {
      x: Math.max(...verts.map((v) => v.x)),
      y: Math.max(...verts.map((v) => v.y)),
    };
    let min = {
      x: Math.min(...verts.map((v) => v.x)),
      y: Math.min(...verts.map((v) => v.y)),
    };

    let center = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2 };
    let offset;
    let angle;
    for (let t of this.triangles) {
      if (direction === "horizontal") {
        offset = { x: (center.x - t.pos.x) * 2, y: 0 };
        angle = PI - t.rotation * 2;
      }
      if (direction === "vertical") {
        offset = { x: 0, y: (center.y - t.pos.y) * 2 };
        angle = -t.rotation * 2;
      }

      t.pos.x += offset.x;
      t.pos.y += offset.y;
      t.rotation += angle;
    }
  }

  _segmentIntersection(p1, p2, p3, p4) {
    let denom = (p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y);
    if (denom === 0) return null; // Lines are parallel or coincident

    let ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denom;
    let ub = ((p2.x - p1.x) * (p1.y - p3.y) - (p2.y - p1.y) * (p1.x - p3.x)) / denom;

    if (ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1) {
      // Calculate the intersection point
      let x = p1.x + ua * (p2.x - p1.x);
      let y = p1.y + ua * (p2.y - p1.y);
      return createVector(x, y);
    }

    return null; // No intersection
  }

  _getSegmentNetwork() {
    // tested, OK
    const segments = [];

    // Step 1: Collect raw edges from all triangles
    for (let triangleIndex = 0; triangleIndex < this.triangles.length; triangleIndex++) {
      const verts = this.triangles[triangleIndex].getVertices();
      for (let edgeIndex = 0; edgeIndex < 3; edgeIndex++) {
        const start = verts[edgeIndex];
        const end = verts[(edgeIndex + 1) % 3];
        segments.push({
          start,
          end,
          triangleIndex,
          edgeIndex,
          intersections: [],
        });
      }
    }

    // Step 2: Find intersections between edges of different triangles
    for (let i = 0; i < segments.length; i++) {
      for (let j = i + 1; j < segments.length; j++) {
        const segA = segments[i];
        const segB = segments[j];

        if (segA.triangleIndex === segB.triangleIndex) continue;

        const intersection = this._segmentIntersection(segA.start, segA.end, segB.start, segB.end);
        if (intersection) {
          segA.intersections.push(intersection);
          segB.intersections.push(intersection);
        }
      }
    }
    /*
    // console.log(`Found ${segments.length} segments with intersections.`);
    // console.log(`Segments:`);
    // segments.forEach(seg => {
    //   console.log(`   Triangle ${seg.triangleIndex}, Edge ${seg.edgeIndex}: from (${round(seg.start.x)}, ${round(seg.start.y)}) to (${round(seg.end.x)}, ${round(seg.end.y)}) with ${seg.intersections.length} intersections`);
    // });
    */

    return segments;
  }

  _splitSegments(segments) {
    // tested, OK
    const subsegments = [];

    for (let seg of segments) {
      const { start, end, triangleIndex, edgeIndex } = seg;

      // Collect all endpoints and intersections
      const points = [start, ...seg.intersections, end];

      // Sort by distance from start
      points.sort((p1, p2) => p5.Vector.sub(p1, start).magSq() - p5.Vector.sub(p2, start).magSq());

      // Form subsegments
      for (let i = 0; i < points.length - 1; i++) {
        subsegments.push({
          a: points[i],
          b: points[i + 1],
          triangleIndex,
          edgeIndex,
        });
      }
    }

    return subsegments;
  }

  isInternal(seg) {
    const mid = p5.Vector.add(seg.a, seg.b).div(2);
    const dir = p5.Vector.sub(seg.b, seg.a).normalize();
    const normal = createVector(-dir.y, dir.x);
    let eps = 0.1;
    let inside1 = this.triangles.some((tri) => tri.contains(mid.x + normal.x * eps, mid.y + normal.y * eps));
    let inside2 = this.triangles.some((tri) => tri.contains(mid.x - normal.x * eps, mid.y - normal.y * eps));
    return inside1 && inside2;
  }

  isCWsurrounding(seg) {
    const mid = p5.Vector.add(seg.a, seg.b).div(2);
    const dir = p5.Vector.sub(seg.b, seg.a).normalize();
    const normal = createVector(-dir.y, dir.x);
    let eps = 0.1;
    return this.triangles.some((tri) => tri.contains(mid.x + normal.x * eps, mid.y + normal.y * eps));
  }

  normalizeDirection(seg) {
    if (this.isCWsurrounding(seg)) {
      return seg;
    } else {
      return { a: seg.b, b: seg.a };
    }
  }

  getDirectedSegments(segments) {
    let directedSegments = [];
    for (let seg of segments) {
      if (this.isInternal(seg)) {
        directedSegments.push({
          a: seg.a,
          b: seg.b,
          visited: false,
        });
        directedSegments.push({
          a: seg.b,
          b: seg.a,
          visited: false,
        });
      } else if (this.isCWsurrounding(seg)) {
        directedSegments.push({
          a: seg.a,
          b: seg.b,
          visited: false,
        });
      } else {
        directedSegments.push({
          a: seg.b,
          b: seg.a,
          visited: false,
        });
      }
    }
    // sort directed segments by x, then y
    directedSegments.sort((s1, s2) => {
      if (s1.a.x !== s2.a.x) return s1.a.x - s2.a.x;
      if (s1.a.y !== s2.a.y) return s1.a.y - s2.a.y;
      if (s1.b.x !== s2.b.x) return s1.b.x - s2.b.x;
      return s1.b.y - s2.b.y;
    });
    /*
    // console.log('directed segments:');
    // directedSegments.forEach( seg =>console.log(` from: (${round(seg.a.x)},${round(seg.a.y)}) to: (${round(seg.b.x)},${round(seg.b.y)}), visited: ${seg.visited}`) )
    */

    return directedSegments;
  }

  findNextSegment(directedSegments, currentSeg, traceOutside = false) {
    let candidates = directedSegments.filter(
      (seg) => !seg.visited && seg.a.x === currentSeg.b.x && seg.a.y === currentSeg.b.y
    );

    let bestSeg = null;

    let v1 = p5.Vector.sub(currentSeg.b, currentSeg.a);
    let minAngle = Infinity;
    let maxAngle = -Infinity;

    for (let seg of candidates) {
      let v2 = p5.Vector.sub(seg.a, seg.b);
      let angle = this.angleBetween360(v1, v2);
      seg.angle = angle;

      if (angle > 0 && angle - minAngle < 1e-6) {
        minAngle = angle;
      }

      if (angle - maxAngle > 1e-6) {
        maxAngle = angle;
      }
    }

    if (false) {
      console.log(`candidates: `);
      candidates.forEach((seg) => {
        console.log(
          ` from: (${round(seg.a.x)},${round(seg.a.y)}) to: (${round(seg.b.x)},${round(seg.b.y)}), angle: ${seg.angle}`
        );
      });
      console.log(`   min angle: ${minAngle}`);
      console.log(`   max angle: ${maxAngle}`);
    }

    if (!traceOutside) {
      bestSeg = candidates.find((seg) => seg.angle === maxAngle);
    } else {
      bestSeg = candidates.find((seg) => seg.angle === minAngle);
    }

    /*
    // console.log('current');
    // console.log(` from: (${round(currentSeg.a.x)},${round(currentSeg.a.y)}) to: (${round(currentSeg.b.x)},${round(currentSeg.b.y)}), visited: ${currentSeg.visited}`);
    // console.log('bestSeg');
    // console.log(` from: (${round(bestSeg.a.x)},${round(bestSeg.a.y)}) to: (${round(bestSeg.b.x)},${round(bestSeg.b.y)}), visited: ${bestSeg.visited}`);
    */
    return bestSeg;
  }

  traceRegions(directedSegments, traceOutside = false) {
    // Returns an array of regions, each region is an array of points (in order)
    let regions = [];

    // Main tracing loop: always start from the first unvisited segment in the sorted list
    for (let i = 0; i < directedSegments.length; i++) {
      let seg = directedSegments[i];
      if (seg.visited) {
        /// this.logSeg('skipped', seg) //*//
        continue;
      }
      let region = [];

      let currSeg = seg;
      let startPt = seg.a;
      let currPt = startPt;
      let loopClosed = false;

      /// console.log(`startPt: (${round(startPt.x)}, ${round(startPt.y)})`); //*//
      // Walk the region //*//
      while (currSeg) {
        // checking currSeg ensures that vertex-edge intersection or triple intersection don't break
        // the edge detection process. no need for checkVertexCollinearity() or checkTripleIntersection()
        region.push(currPt);

        currSeg.visited = true;

        /// console.log(` [${region.length}] current: (${round(currPt.x)}, ${round(currPt.y)})`) //*//
        currPt = currSeg.b;

        let nextSeg = this.findNextSegment(directedSegments, currSeg, traceOutside);

        currSeg = nextSeg;

        // Stop if loop is closed
        if (this.pointsEqual(currPt, startPt) && region.length > 2) {
          loopClosed = true;
          /// console.log(region); //*//

          break;
        }
      }

      // Save region if closed and non-degenerate
      if (loopClosed && region.length > 2) {
        regions.push({ points: region });
      }
      if (traceOutside && regions.length === 1) break;
      /// console.log('----------'); //*//
    }

    return regions;
  }

  normalizeString(str) {
    let normal = this.minimizeString(str);
    let mirrored = this.minimizeString(this.reverse(str));

    return normal < mirrored ? normal : mirrored;
  }

  minimizeString(str) {
    const rotations = [];
    for (let i = 0; i < str.length; i++) {
      rotations.push(str.slice(i) + str.slice(0, i));
    }
    return rotations.sort()[0]; // lexicographically smallest rotation
  }

  normalizeArray(arr) {
    const reverse = arr.toReversed();
    const rotations = [];
    for (let i = 0; i < arr.length; i++) {
      rotations.push(arr.slice(i).concat(arr.slice(0, i)));
      rotations.push(reverse.slice(i).concat(reverse.slice(0, i)));
    }
    return rotations.sort()[0]; // lexicographically smallest rotation
  }

  minimizeCyclic(obj, prop) {
    const arr = obj[prop];
    const reverse = [...arr].reverse();
    const rotations = [];
    for (let i = 0; i < arr.length; i++) {
      rotations.push([...arr.slice(i), ...arr.slice(0, i)]);
      rotations.push([...reverse.slice(i), ...reverse.slice(0, i)]);
    }
    rotations.sort();
    obj[prop] = rotations[0];
    return obj;
  }

  reverse(str) {
    let splitString = str.split("");
    let reverseArray = splitString.reverse();
    let joinArray = reverseArray.join("");
    return joinArray;
  }

  getRegionsAndSignature() {
    // console.clear(); //*//
    const segments = this._getSegmentNetwork();
    const subs = this._splitSegments(segments);
    const directedSegments = this.getDirectedSegments(subs);
    this.regions = this.traceRegions(directedSegments);

    directedSegments.forEach((seg) => (seg.visited = false));

    this.regSign = this.labelRegionPoints(this.regions);

    this.envelope = this.traceRegions(directedSegments, true);
    this.envSign = this.labelRegionPoints(this.envelope);

    this.signature = this.regSign + this.envSign;
    return this.signature;
  }

  // pointKey(p) {
  //   return `${p.x.toFixed(0)},${p.y.toFixed(0)}`;
  // }

  logSeg(label, seg) {
    console.log(`${label} (${round(seg.a.x)},${round(seg.a.y)})-->(${round(seg.b.x)},${round(seg.b.y)})`);
  }

  logPt(label, pt) {
    console.log(`${label} (${round(pt.x)},${round(pt.y)})`);
  }

  drawRegions() {
    for (let i = 0; i < this.regions.length; i++) {
      let region = this.regions[i].points;
      fill(this.pallette[i % this.pallette.length]);
      // fill(20)
      stroke(0, 80);
      strokeWeight(1);
      beginShape();
      for (let pt of region) {
        vertex(pt.x, pt.y);
      }
      endShape(CLOSE);
    }
  }

  drawFlipableRegions() {
    for (let i = 0; i < this.regions.length; i++) {
      let region = this.regions[i].points;
      let label = this.regions[i].label.slice(0, -1);
      if (label.length > 3) continue;
      if (label === "IIi" || label === "III") {
        fill("rgb(255, 0, 170)");
        stroke(0, 80);
        strokeWeight(1);
        beginShape();
        for (let pt of region) {
          vertex(pt.x, pt.y);
        }
        endShape(CLOSE);
      }

      if (label === "Iii") {
        fill("rgb(0, 255, 85)");
        stroke(0, 80);
        strokeWeight(1);
        beginShape();
        for (let pt of region) {
          vertex(pt.x, pt.y);
        }
        endShape(CLOSE);
      }
    }
  }

  drawCentroids() {
    for (let i = 0; i < this.regions.length; i++) {
      let c = this.findCenterOfMass(this.regions[i].points);
      stroke("rgb(177, 0, 177)");
      strokeWeight(10);
      point(c.x, c.y);
      if (!toggleRegionLabels) continue;
      fill(255);
      stroke(30);
      strokeWeight(3);
      textSize(this.textSize * 1.3);
      text(`${this.regions[i].label.slice(0, -1)}`, c.x, c.y + 20);
    }
  }

  pointsEqual(p1, p2) {
    return Math.abs(p1.x - p2.x) < 1e-6 && Math.abs(p1.y - p2.y) < 1e-6;
  }

  labelRegionPoints(regions) {
    // Build lookup table: key = `${x},${y}` (rounded to 6 decimals), value = type
    const lookup = {};
    const key = (p) => `${p.x.toFixed(6)},${p.y.toFixed(6)}`;
    [...this.intersections, ...this.verts].forEach((obj) => {
      lookup[key(obj.pos)] = obj.type;
    });

    // Annotate each point in each region
    let labels = [];
    let signature = "";

    for (let region of regions) {
      let label = "";
      for (let pt of region.points) {
        pt.type = lookup[key(pt)] || null;
        label += pt.type;
      }
      region.label = this.normalizeString(label);
      region.label += "-";
      labels.push(region.label);
    }

    labels.sort();
    labels.forEach((label) => {
      signature += label;
    });
    signature.slice(0, -1);

    return signature;

    /// console.log(`signature: ${this.signature}`); //*//
  }

  shrinkRegions() {
    for (let region of this.regions) {
      let c = this.findCenterOfMass(region);
    }
  }

  findCenterOfMass(points) {
    let area = 0,
      cx = 0,
      cy = 0;
    const n = points.length;
    for (let i = 0; i < n; i++) {
      let j = (i + 1) % n;
      let cross = points[i].x * points[j].y - points[j].x * points[i].y;
      area += cross;
      cx += (points[i].x + points[j].x) * cross;
      cy += (points[i].y + points[j].y) * cross;
    }
    area *= 0.5;
    cx /= 6 * area;
    cy /= 6 * area;
    return { x: cx, y: cy, area };
  }

  checkTripleIntersection() {
    let intrs = this.intersections.map((i) => i.pos);
    let tolerance = 0.5;
    for (let i = 0; i < intrs.length; i++) {
      for (let j = i + 1; j < intrs.length; j++) {
        if (intrs[i].dist(intrs[j]) < tolerance) {
          // console.log("found triple intersection");
          return true; // Found near-duplicate
        }
      }
    }
    return false;
  }

  checkRegionAdjacency(r1, r2) {
    // should accept region[i].points as parameter

    for (let i = 0; i < r1.length; i++) {
      for (let j = 0; j < r2.length; j++) {
        let k = j === 0 ? r2.length - 1 : (j - 1) % r2.length;
        if (this.pointsEqual(r1[i], r2[j]) && this.pointsEqual(r1[(i + 1) % r1.length], r2[k])) {
          // console.log("found adjecent regions");

          return true;
        }
      }
    }
    // console.log("no adjecent regions");
    return false;
  }

  egdesEqual(e1, e2) {
    let tolerance = 1e-6;
    let xDif = Math.abs(e1.a.x - e1.b.x) - Math.abs(e2.a.x - e2.b.x);
    let yDif = Math.abs(e1.a.y - e1.b.y) - Math.abs(e2.a.y - e2.b.y);
    return xDif < tolerance && yDif < tolerance;
  }

  drawNetwork() {
    for (let i = 0; i < this.regions.length; i++) {
      for (let j = 0; j < this.regions.length; j++) {
        if (i !== j) {
          if (this.checkRegionAdjacency(this.regions[i].points, this.regions[j].points)) {
            let c1 = this.findCenterOfMass(this.regions[i].points);
            let c2 = this.findCenterOfMass(this.regions[j].points);
            strokeWeight(2);
            stroke("rgb(104, 255, 74)");
            line(c1.x, c1.y, c2.x, c2.y);
          }
        }
      }
    }
  }

  getAdjacencyNetwork() {
    this.getRegionsAndSignature();
    let nodes = [];
    let up = createVector(0, -1);

    if (this.label.startsWith("1-1")) return "error - it's just 1-1-x";
    if (this.label.startsWith("1") && this.label.endsWith("8")) return "error - it's just 1-x-8";
    if (this.label.endsWith("8-8")) return "error - it's just x-8-8";

    for (let i = 0; i < this.regions.length; i++) {
      nodes[i] = {
        label: this.regions[i].label,
        pos: this.findCenterOfMass(this.regions[i].points),
        neighbors: [],
      };
      for (let j = 0; j < this.regions.length; j++) {
        if (i !== j) {
          if (this.checkRegionAdjacency(this.regions[i].points, this.regions[j].points)) {
            let pos = this.findCenterOfMass(this.regions[j].points);
            let p1 = createVector(nodes[i].pos.x, nodes[i].pos.y);
            let p2 = createVector(pos.x, pos.y);
            nodes[i].neighbors.push({
              label: this.regions[j].label,
              angle: this.angleBetween360(up, p5.Vector.sub(p2, p1)),
            });
          }
        }
      }
    }

    // sort neighbors by angle
    for (let node of nodes) {
      node.neighbors.sort((a, b) => a.angle - b.angle);
    }

    let nodeStrings = [];
    nodes.forEach((node) => {
      let nodeString = `${node.label.slice(0, -1)}{`;
      let labels = node.neighbors.map((n) => n.label);
      console.log(`labels before: ${labels}`);

      let minimizedLabels = this.normalizeArray(labels);
      console.log(` labels after: ${minimizedLabels}`);

      nodeString += minimizedLabels.reduce((a, b) => a + b).slice(0, -1);
      nodeString += "}";

      nodeStrings.push(nodeString);
      console.log(`   nodeString: ${nodeString}`);
    });

    nodeStrings.sort();

    // combine network and envelope
    return (this.network = nodeStrings.reduce((a, b) => a + b) + this.envSign);
  }

  getAdjacencyMatrix() {
    this.getRegionsAndSignature();
    let matrix = [];
    let labels = [];

    if (this.label.startsWith("1-1")) return "error - it's just 1-1-1";
    for (let i = 0; i < this.regions.length; i++) {
      let row = this.regions.map((r) => 0);
      for (let j = 0; j < this.regions.length; j++) {
        if (i > j && this.checkRegionAdjacency(this.regions[i].points, this.regions[j].points)) {
          //matrix is symmetrical, i>j means only half is checked
          let sortedPair = [this.regions[i].label, this.regions[j].label].sort();
          // row[j] = (kof[0]+kof[1]).slice(0,-1)
          labels.push(`${sortedPair[0].slice(0, -1)}<=>${sortedPair[1].slice(0, -1)}|`);
        }
      }
      matrix[i] = row;
    }
    return labels
      .sort()
      .reduce((a, b) => a + b)
      .slice(0, -1);
  }

  logRegionPoints() {
    for (let region of this.regions) {
      console.log(`points: [${region.points.length}]`);
      for (let point of region.points) {
        this.logPt("  ", point);
      }
    }
  }

  drawIndex() {
    fill(200);
    noStroke();
    textSize(this.textSize);
    textAlign(LEFT, TOP);
    text(groups.indexOf(this), this.pos.x, this.pos.y);
  }

  angleBetween360 = (v1, v2) => {
    let angle = v1.angleBetween(v2);
    angle = degrees(angle);
    if (angle < 0) {
      angle = 360 + angle;
    }
    return angle;
  };

  // Rotates triangles to minimize width/height ratio (makes bounding box square)
  minimizeRatio(epsilon = 1) {
    // Find group center
    let center = createVector(this.pos.x + this.size.x / 2, this.pos.y + this.size.y / 2);
    let bestAngle = 0;
    let bestRatio = Infinity;
    let bestOffsets = this.triangles.map((t) => t.pos.copy());
    let bestRotations = this.triangles.map((t) => t.rotation);
    // Try angles from 0 to 2PI in small steps
    for (let angle = 0; angle < TWO_PI; angle += 0.01) {
      // Rotate all triangles
      for (let t of this.triangles) {
        let offset = p5.Vector.sub(t.pos, center).rotate(angle);
        t.pos = p5.Vector.add(center, offset);
        t.rotation += angle;
      }
      // Compute bounding box
      let verts = this.triangles.map((t) => t.getVertices()).flat();
      let minX = Math.min(...verts.map((v) => v.x));
      let maxX = Math.max(...verts.map((v) => v.x));
      let minY = Math.min(...verts.map((v) => v.y));
      let maxY = Math.max(...verts.map((v) => v.y));
      let w = maxX - minX;
      let h = maxY - minY;
      let ratio = Math.abs(w - h);
      // Save best
      if (ratio < bestRatio) {
        bestRatio = ratio;
        bestAngle = angle;
        bestOffsets = this.triangles.map((t) => t.pos.copy());
        bestRotations = this.triangles.map((t) => t.rotation);
        if (ratio < epsilon) break;
      }
      // Undo rotation for next step
      for (let i = 0; i < this.triangles.length; i++) {
        this.triangles[i].pos = bestOffsets[i].copy();
        this.triangles[i].rotation = bestRotations[i];
      }
    }
    // Apply best found
    for (let t of this.triangles) {
      let offset = p5.Vector.sub(t.pos, center).rotate(bestAngle);
      t.pos = p5.Vector.add(center, offset);
      t.rotation += bestAngle;
    }
  }

  // Animated version: call in draw()
  minimizeRatioVisual(epsilon = 50) {
    if (!this._minRatioState) {
      let center = createVector(this.pos.x + this.size.x / 2, this.pos.y + this.size.y / 2);
      this._minRatioState = {
        center,
        angle: 0,
        bestRatio: Infinity,
        bestAngle: 0,
        bestOffsets: this.triangles.map((t) => t.pos.copy()),
        bestRotations: this.triangles.map((t) => t.rotation),
      };
    }
    let state = this._minRatioState;
    let step = 0.01;
    // Rotate all triangles
    for (let t of this.triangles) {
      let offset = p5.Vector.sub(t.pos, state.center).rotate(step);
      t.pos = p5.Vector.add(state.center, offset);
      t.rotation += step;
    }
    state.angle += step;
    // Compute bounding box
    let verts = this.triangles.map((t) => t.getVertices()).flat();
    let minX = Math.min(...verts.map((v) => v.x));
    let maxX = Math.max(...verts.map((v) => v.x));
    let minY = Math.min(...verts.map((v) => v.y));
    let maxY = Math.max(...verts.map((v) => v.y));
    let w = maxX - minX;
    let h = maxY - minY;
    let ratio = Math.abs(w - h);
    // Save best
    if (ratio < state.bestRatio) {
      state.bestRatio = ratio;
      state.bestAngle = state.angle;
      state.bestOffsets = this.triangles.map((t) => t.pos.copy());
      state.bestRotations = this.triangles.map((t) => t.rotation);
    }
    // Stop if good enough
    if (ratio < epsilon || state.angle > TWO_PI) {
      // Apply best found
      for (let i = 0; i < this.triangles.length; i++) {
        this.triangles[i].pos = state.bestOffsets[i].copy();
        this.triangles[i].rotation = state.bestRotations[i];
      }
      delete this._minRatioState;
    }
  }

  getMeanArea() {
    this.getRegionsAndSignature();
    // returns NORMALIZED means
    this.areas = this.regions.map((r) => {
      let area = this.findCenterOfMass(r.points).area;
      return area;
    });
    // let arithmeticMean = this.areas.reduce((a, b) => a + b) / this.areas.length;
    let totalArea = this.areas.reduce((a, b) => a + b);
    let geometric =
      (1000 *
        Math.pow(
          this.areas.reduce((a, b) => a * b),
          1 / this.areas.length
        )) /
      totalArea;
    let harmonic = (1000 * this.areas.length) / this.areas.reduce((a, b) => a + 1 / b, 0) / totalArea;
    return { geometric, harmonic };
  }

  displayAreaStats() {
    let mean = this.getMeanArea();
    let size;
    if (mean.harmonic < thresholdXL) {
      size = "XL";
    } else if (mean.harmonic < thresholdL) {
      size = "L";
    } else if (mean.harmonic < thresholdM) {
      size = "M";
    } else {
      size = "S";
    }

    fill(200);
    noStroke();
    textSize(this.textSize);
    textAlign(RIGHT, TOP);
    // text(`arithmetic: ${round(100*arithmeticMean/totalArea,2)}`, this.pos.x + this.size.x, this.pos.y + this.textSize*2);
    // text(`geometric: ${round(mean.geometric,2)}`, this.pos.x + this.size.x, this.pos.y + this.textSize*2);
    text(`${size}`, this.pos.x + this.size.x, this.pos.y);
    text(`${round(mean.harmonic, 1)}`, this.pos.x + this.size.x, this.pos.y + this.textSize);
  }

  nudge(g, direction) {
    let x, y;

    if (direction === "right") {
      x = d;
      y = 0;
    }
    if (direction === "left") {
      x = -d;
      y = 0;
    }
    if (direction === "up") {
      x = 0;
      y = -d;
    }
    if (direction === "down") {
      x = 0;
      y = d;
    }
    this.move(g.pos.x + x, g.pos.y + y);
  }

  isOnScreen() {
    return this.pos.x + this.size.x > 0 && this.pos.x < width && this.pos.y + this.size.y > 0 && this.pos.y < height;
  }

  // build(delay = 0, mode = "single", duration = 1000) {
  //   if (typeof animation !== "undefined" && animation && typeof animation.build === "function") {
  //     mode = "animate";
  //     animation.build(this, delay, mode, duration);
  //   } else {
  //     console.error("animation.build() not available");
  //   }
  // }

  // transform(targetGroup, duration = 1000) {
  //   if (typeof animation !== "undefined" && animation && typeof animation.transform === "function") {
  //     mode = "animate";
  //     animation.transform(this, targetGroup, duration);
  //   } else {
  //     console.error("animation.transform() not available");
  //   }
  // }
}

let d = 5;
