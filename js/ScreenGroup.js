class ScreenGroup {
  constructor() {
    // this.pos = createVector(-5000, -5000);
    // this.size = createVector(10000, 10000);
    this.pos = createVector(0, 0);
    this.size = createVector(1, 1);
    // this.groups = [...groups];
    // this.selectionGroups = [...selectGroups];
    this.dragOffset;
  }

  /**
   * Scales the entire ScreenGroup and all its contents (groups, selectionGroups, triangles)
   * @param {number} scaleFactor - The scaling multiplier (e.g., 1.1 for zoom in, 0.9 for zoom out)
   * @param {number} centerX - The x coordinate of the scaling center (usually mouseX)
   * @param {number} centerY - The y coordinate of the scaling center (usually mouseY)
   */
  scaleAt(scaleFactor, centerX, centerY) {
    // Scale all groups (only those not parented by a selection group)
    let arrays = { triangles, circles };

    for (let g of groups) {
      if (g.parent === null) {
        // Move group position relative to scaling center
        let offset = p5.Vector.sub(g.pos, createVector(centerX, centerY));
        offset.mult(scaleFactor);
        g.pos = p5.Vector.add(createVector(centerX, centerY), offset);
        // Scale group size
        g.size.mult(scaleFactor);
        // Scale triangles in group
        for (let t of g[g.type]) {
          let tOffset = p5.Vector.sub(t.pos, createVector(centerX, centerY));
          tOffset.mult(scaleFactor);
          t.pos = p5.Vector.add(createVector(centerX, centerY), tOffset);
          t.size *= scaleFactor;
        }
      }
    }
    // Scale all selection groups
    for (let sg of selectionGroups) {
      let sgOffset = p5.Vector.sub(sg.pos, createVector(centerX, centerY));
      sgOffset.mult(scaleFactor);
      sg.pos = p5.Vector.add(createVector(centerX, centerY), sgOffset);
      sg.size.mult(scaleFactor);
      // Also scale all groups inside selection group
      for (let g of sg.groups) {
        let offset = p5.Vector.sub(g.pos, createVector(centerX, centerY));
        offset.mult(scaleFactor);
        g.pos = p5.Vector.add(createVector(centerX, centerY), offset);
        g.size.mult(scaleFactor);
        for (let t of g[g.type]) {
          let tOffset = p5.Vector.sub(t.pos, createVector(centerX, centerY));
          tOffset.mult(scaleFactor);
          t.pos = p5.Vector.add(createVector(centerX, centerY), tOffset);
          t.size *= scaleFactor;
        }
      }
    }
    // // Optionally, scale the screenGroup's own bounding box
    // let myOffset = p5.Vector.sub(this.pos, createVector(centerX, centerY));
    // myOffset.mult(scaleFactor);
    // this.pos = p5.Vector.add(createVector(centerX, centerY), myOffset);
    // this.size.mult(scaleFactor);
  }

  startMove() {
    dragOffset = createVector(mouseX - this.pos.x, mouseY - this.pos.y);
  }

  move(newX, newY) {
    let deltaX = newX - this.pos.x;
    let deltaY = newY - this.pos.y;

    this.pos.set(newX, newY);

    for (let g of groups) {
      if (g.parent === null) {
        g.move(g.pos.x + deltaX, g.pos.y + deltaY);
      }
    }

    for (let sg of selectionGroups) {
      sg.move(sg.pos.x + deltaX, sg.pos.y + deltaY);
    }
  }
}
