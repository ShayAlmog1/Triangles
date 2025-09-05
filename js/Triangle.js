class Triangle {
  constructor(pos, size = triStartSize, rotation = PI / 6) {
    this.pos = pos;
    this.size = size;
    this.rotation = rotation;
    this.color = 255;
    this.intersections = [];
    this.rotSpeed = random(-0.01, 0.01);
  }

  getVertices() {
    let verts = [];
    for (let i = 0; i < 3; i++) {
      let angle = this.rotation + (i * TWO_PI) / 3;
      let x = this.pos.x + cos(angle) * this.size;
      let y = this.pos.y + sin(angle) * this.size;
      verts.push(createVector(x, y));
    }
    return verts;
  }

  display() {
    let verts = this.getVertices();
    stroke(lineColor);
    strokeWeight(lineWeight);
    noFill();
    triangle(verts[0].x, verts[0].y, verts[1].x, verts[1].y, verts[2].x, verts[2].y);
  }

  highlight() {
    let verts = this.getVertices();
    stroke(40, 0, 200, 128);
    noFill();
    strokeWeight(4);
    triangle(verts[0].x, verts[0].y, verts[1].x, verts[1].y, verts[2].x, verts[2].y);
    this.display();
  }

  contains(x, y) {
    let verts = this.getVertices();
    let p = createVector(x, y);
    let a = verts[0],
      b = verts[1],
      c = verts[2];

    let area = 0.5 * (-b.y * c.x + a.y * (-b.x + c.x) + a.x * (b.y - c.y) + b.x * c.y);
    let s = (1 / (2 * area)) * (a.y * c.x - a.x * c.y + (c.y - a.y) * p.x + (a.x - c.x) * p.y);
    let t = (1 / (2 * area)) * (a.x * b.y - a.y * b.x + (a.y - b.y) * p.x + (b.x - a.x) * p.y);

    return s > 0 && t > 0 && 1 - s - t > 0;
  }

  // checks how many vertices from another triangle this triangle contains
  containsVerts(other) {
    let count = 0;
    for (let v of other.getVertices()) {
      if (this.contains(v.x, v.y)) {
        count++;
      }
    }
    return count;
  }

  lineIntersect(p1, p2, p3, p4) {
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

  startScale(anchorX, anchorY) {
    this.initialDistance = dist(mouseX, mouseY, anchorX, anchorY);
    this.scaleRatio = this.initialDistance / this.size;
  }

  scale(anchorX, anchorY) {
    let currentDistance = dist(mouseX, mouseY, anchorX, anchorY);
    this.size = currentDistance / this.scaleRatio;
  }

  startMove() {
    dragOffset = createVector(mouseX - this.pos.x, mouseY - this.pos.y);
  }

  move() {
    this.pos.set(mouseX - dragOffset.x, mouseY - dragOffset.y);
  }

  rotate(increments) {
    let angle = atan2(mouseY - this.pos.y, mouseX - this.pos.x);
    if (increments) {
      let snapAngle = PI / 6;
      angle = Math.round(angle / snapAngle) * snapAngle;
      // angle = angle % PI*2/3
    }
    this.rotation = angle;
  }

  // finds intersections between this triangle and another triangle
  findIntersections(other) {
    let vertsA = this.getVertices();
    let vertsB = other.getVertices();
    let intersections = [];
    for (let i = 0; i < 3; i++) {
      let a1 = vertsA[i];
      let a2 = vertsA[(i + 1) % 3];
      for (let j = 0; j < 3; j++) {
        let b1 = vertsB[j];
        let b2 = vertsB[(j + 1) % 3];
        let intersection = this.lineIntersect(a1, a2, b1, b2);
        if (intersection) {
          intersections.push(createVector(intersection.x, intersection.y));
        }
      }
    }
    this.intersections = intersections;
    return intersections;
  }

  spin() {
    this.rotation += this.rotSpeed;
  }

  rotateByAngle(angle) {
    this.rotation += angle;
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
    let newX = g.pos.x + x;
    let newY = g.pos.y + y;
    this.pos = createVector(newX, newY);
  }
}
