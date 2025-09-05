class Circle {
  constructor(pos, size = triStartSize) {
    this.pos = pos;
    this.size = size; // radius
    this.color = 255;
    this.intersections = [];
  }

  display() {
    // stroke(this.color);
    stroke(lineColor);
    strokeWeight(lineWeight);
    noFill();
    circle(this.pos.x, this.pos.y, this.size * 2);
    // console.log("display circle");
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

  // Scale a group of circles around an anchor by a ratio
  static scaleGroup(circles, anchor, ratio) {
    for (let c of circles) {
      let dx = c._initialOffset.x * ratio;
      let dy = c._initialOffset.y * ratio;
      c.pos.set(anchor.x + dx, anchor.y + dy);
      c.size = c._initialSize * ratio;
    }
  }

  highlight() {
    stroke(40, 0, 200, 128);
    noFill();
    strokeWeight(4);
    circle(this.pos.x, this.pos.y, this.size * 2);
    this.display();
  }

  contains(x, y) {
    let d = dist(x, y, this.pos.x, this.pos.y);
    return d <= this.size;
  }

  // For now, just call contains for each vertex of other (assume other has getVertices)
  containsVerts(other) {
    let count = 0;
    if (typeof other.getVertices === "function") {
      for (let v of other.getVertices()) {
        if (this.contains(v.x, v.y)) {
          count++;
        }
      }
    }
    return count;
  }

  // Find intersections with another shape (circle or triangle)
  findIntersections(other) {
    let intersections = [];
    if (other instanceof Circle) {
      // Circle-circle intersection
      let dx = other.pos.x - this.pos.x;
      let dy = other.pos.y - this.pos.y;
      let d = sqrt(dx * dx + dy * dy);
      let r0 = this.size;
      let r1 = other.size;
      if (d > r0 + r1 || d < abs(r0 - r1) || d === 0) {
        // No intersection
        this.intersections = [];
        return [];
      }
      // Find intersection points
      let a = (r0 * r0 - r1 * r1 + d * d) / (2 * d);
      let h = sqrt(r0 * r0 - a * a);
      let xm = this.pos.x + (a * dx) / d;
      let ym = this.pos.y + (a * dy) / d;
      let xs1 = xm + (h * dy) / d;
      let ys1 = ym - (h * dx) / d;
      let xs2 = xm - (h * dy) / d;
      let ys2 = ym + (h * dx) / d;
      intersections.push(createVector(xs1, ys1));
      intersections.push(createVector(xs2, ys2));
    } else if (typeof other.getVertices === "function") {
      // Triangle-circle intersection: check each triangle edge for intersection with this circle
      let verts = other.getVertices();
      for (let i = 0; i < verts.length; i++) {
        let p1 = verts[i];
        let p2 = verts[(i + 1) % verts.length];
        let segInts = this._lineCircleIntersections(p1, p2);
        for (let pt of segInts) {
          intersections.push(pt);
        }
      }
    }
    this.intersections = intersections;
    return intersections;
  }

  // Helper: find intersection points between a line segment and this circle
  _lineCircleIntersections(p1, p2) {
    // Parametric: p = p1 + t*(p2-p1), 0<=t<=1
    let dx = p2.x - p1.x;
    let dy = p2.y - p1.y;
    let fx = p1.x - this.pos.x;
    let fy = p1.y - this.pos.y;
    let a = dx * dx + dy * dy;
    let b = 2 * (fx * dx + fy * dy);
    let c = fx * fx + fy * fy - this.size * this.size;
    let discriminant = b * b - 4 * a * c;
    let result = [];
    if (discriminant < 0) {
      return result;
    }
    discriminant = sqrt(discriminant);
    let t1 = (-b + discriminant) / (2 * a);
    let t2 = (-b - discriminant) / (2 * a);
    if (t1 >= 0 && t1 <= 1) {
      result.push(createVector(p1.x + t1 * dx, p1.y + t1 * dy));
    }
    if (t2 >= 0 && t2 <= 1 && t2 !== t1) {
      result.push(createVector(p1.x + t2 * dx, p1.y + t2 * dy));
    }
    return result;
  }
}
