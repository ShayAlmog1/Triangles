let thresholdXL = 0.4;
let thresholdL = 4;
let thresholdM = 7;

class SelectionGroup {
  constructor() {
    this.pos = createVector(mouseX, mouseY);
    this.size = createVector(0, 0);
    this.label = "";
    this.groups = [];
    this.dragOffset;
    this.cornerOffset = 30;
    this.whichHandle;
    this.margin;
    this.marginX = 1;
    this.marginY = 1;
  }

  display() {
    if (toggleBoxes) {
      this.drawBox();
    }
  }

  setSize() {
    let x = mouseX - this.pos.x;
    let y = mouseY - this.pos.y;
    this.size = createVector(x, y);
  }

  normalizeCorners() {
    if (this.size.x < 0) {
      this.size.x *= -1;
      this.pos.x -= this.size.x;
    }

    if (this.size.y < 0) {
      this.size.y *= -1;
      this.pos.y -= this.size.y;
    }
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

    for (let g of this.groups) {
      g.move(g.pos.x + deltaX, g.pos.y + deltaY);
    }
  }

  startScale(anchorType = 'pos') {
    if (anchorType === 'pos') {
      this.anchor = this.pos.copy();
    } else {
      this.anchor = createVector((this.pos.x * 2 + this.size.x) / 2, (this.pos.y * 2 + this.size.y) / 2);
    }
    this.initialDistance = dist(mouseX, mouseY, this.anchor.x, this.anchor.y);

    // Store each shape's initial offset and size (works for triangles and circles)
    for (let g of this.groups) {
      let arr = g[g.type] || [];
      for (let s of arr) {
        s._initialOffset = p5.Vector.sub(s.pos, this.anchor);
        s._initialSize = s.size;
      }
    }
  }

  scale(x,y, anchorType = 'pos') {
    let anchor = (anchorType === 'pos') ? this.pos : this.anchor;
    let currentDistance = dist(x, y, anchor.x, anchor.y);
    let scaleRatio = currentDistance / this.initialDistance;

    for (let g of this.groups) {
      let arr = g[g.type] || [];
      if (g.type === "circles" && typeof Circle !== "undefined" && typeof Circle.scaleGroup === "function") {
        Circle.scaleGroup(arr, anchor, scaleRatio);
      } else {
        for (let s of arr) {
          let scaledOffset = p5.Vector.mult(s._initialOffset, scaleRatio);
          s.pos = p5.Vector.add(anchor, scaledOffset);
          s.size = s._initialSize * scaleRatio;
        }
      }
    }
    this.resizeAdaptive();
  }
  resizeAdaptive() {
    // Collect all vertices from all triangles in all groups

    let corners = [];

    for (let g of this.groups) {
      corners.push(g.pos, p5.Vector.add(g.pos, g.size));
    }
    if (corners.length === 0) return;

    let max = {
      x: Math.max(...corners.map((v) => v.x)),
      y: Math.max(...corners.map((v) => v.y)),
    };
    let min = {
      x: Math.min(...corners.map((v) => v.x)),
      y: Math.min(...corners.map((v) => v.y)),
    };

    this.margin = (max.x - min.x) * selectionMarginRatio; //this.margin; //(max.x - min.x) / 15;

    this.pos.set(min.x - this.margin, min.y - this.margin);
    this.size.set(max.x - min.x + 2 * this.margin, max.y - min.y + 2 * this.margin);
  }

  startResize() {
    let x, y;
    this.whichHandle = this.corner();

    switch (this.whichHandle) {
      case "top-left":
        x = mouseX - this.pos.x;
        y = mouseY - this.pos.y;

        break;
      case "top-right":
        x = mouseX - this.pos.x - this.size.x;
        y = mouseY - this.pos.y;

        break;
      case "bottom-left":
        x = mouseX - this.pos.x;
        y = mouseY - this.pos.y - this.size.y;

        break;
      case "bottom-right":
        x = mouseX - this.pos.x - this.size.x;
        y = mouseY - this.pos.y - this.size.y;

        break;

      default:
        break;
    }

    this.dragOffset = createVector(x, y);
  }

  resize() {
    let NEW = { x: mouseX - this.dragOffset.x, y: mouseY - this.dragOffset.y };

    // Top-left corner handle
    if (this.whichHandle === "top-left") {
      let offset = p5.Vector.sub(createVector(NEW.x, NEW.y), this.pos);
      let newSize = p5.Vector.sub(this.size, offset);
      this.pos.set(NEW.x, NEW.y);
      this.size.set(newSize.x, newSize.y);
    }
    // Top-right corner handle
    else if (this.whichHandle === "top-right") {
      let newX = mouseX - this.size.x;
      let offsetY = p5.Vector.sub(createVector(this.pos.x, NEW.y), this.pos);
      let newSizeY = p5.Vector.sub(this.size, offsetY);
      this.pos.set(this.pos.x, NEW.y);
      this.size.set(mouseX - this.pos.x, newSizeY.y);
    }
    // Bottom-left corner handle
    else if (this.whichHandle === "bottom-left") {
      let offsetX = p5.Vector.sub(createVector(NEW.x, this.pos.y), this.pos);
      let newSizeX = p5.Vector.sub(this.size, offsetX);
      this.pos.set(NEW.x, this.pos.y);
      this.size.set(newSizeX.x, mouseY - this.pos.y);
    }
    // Bottom-right corner handle
    else if (this.whichHandle === "bottom-right") {
      this.size.set(NEW.x - this.pos.x, NEW.y - this.pos.y);
    }
  }

  drawBox() {
    strokeWeight(1.5);
    noFill();
    // fill(40);
    if (this.contains(mouseX, mouseY)) {
      stroke(70);
    } else {
      stroke(50);
    }

    rect(this.pos.x, this.pos.y, this.size.x, this.size.y);
  }

  drawLabel() {
    this.error ? fill(200, 0, 0) : fill(200);

    noStroke();
    textAlign(CENTER, CENTER);
    text(this.label, this.pos.x + this.size.x / 2, this.pos.y + this.size.y - 10);
  }

  corner() {
    if (
      mouseX >= this.pos.x &&
      mouseX <= this.pos.x + this.cornerOffset &&
      mouseY >= this.pos.y &&
      mouseY <= this.pos.y + this.cornerOffset
    ) {
      return "top-left";
    }

    if (
      mouseX >= this.pos.x &&
      mouseX <= this.pos.x + this.cornerOffset &&
      mouseY >= this.pos.y + this.size.y - this.cornerOffset &&
      mouseY <= this.pos.y + this.size.y
    ) {
      return "bottom-left";
    }

    if (
      mouseX >= this.pos.x + this.size.x - this.cornerOffset &&
      mouseX <= this.pos.x + this.size.x &&
      mouseY >= this.pos.y + this.size.y - this.cornerOffset &&
      mouseY <= this.pos.y + this.size.y
    ) {
      return "bottom-right";
    }

    if (
      mouseX >= this.pos.x + this.size.x - this.cornerOffset &&
      mouseX <= this.pos.x + this.size.x &&
      mouseY >= this.pos.y &&
      mouseY <= this.pos.y + this.cornerOffset
    ) {
      return "top-right";
    }

    return null;
  }

  selectGroups() {
    this.groups.forEach((g) => (g.parent = null));
    this.groups = [];
    for (let g of groups) {
      if (this.containsGroup(g)) {
        if ((g.parent === this || g.parent === null) && !this.groups.includes(g)) {
          g.parent = this;
          this.groups.push(g);
        }
      }
    }
    this.resizeAdaptive();
  }

  highlightGroupsWhileDragging(state) {
    for (let g of groups) {
      if (this.containsGroup(g)) {
        // console.log("mouse over");
        g.inSelectionGroup = state;
      } else {
        g.inSelectionGroup = false;
      }
    }
  }

  containsGroup(group) {
    return (
      group.pos.x >= this.pos.x &&
      group.pos.x + group.size.x <= this.pos.x + this.size.x &&
      group.pos.y >= this.pos.y &&
      group.pos.y + group.size.y <= this.pos.y + this.size.y
    );
  }

  arrange() {
    // Classify groups by harmonic mean area thresholds, preserving order
    let XLGroups = [];
    let largeGroups = [];
    let mediumGroups = [];
    let smallGroups = [];
    for (let g of this.groups) {
      let area = g.getMeanArea().harmonic;
      if (area < thresholdXL) {
        XLGroups.push(g);
      } else if (area < thresholdL) {
        largeGroups.push(g);
      } else if (area < thresholdM) {
        mediumGroups.push(g);
      } else {
        smallGroups.push(g);
      }
    }

    // Define widths for each group type
    let smallWidth =
      smallGroups.length > 0
        ? smallGroups[0].size.x
        : mediumGroups.length > 0
        ? (mediumGroups[0].size.x * 4) / 5
        : largeGroups.length > 0
        ? (largeGroups[0].size.x * 3) / 5
        : XLGroups.length > 0
        ? (XLGroups[0].size.x * 2) / 5
        : 40;
    let rowWidth = smallWidth * 5;
    let mediumWidth = rowWidth / 4;
    let largeWidth = rowWidth / 3;
    let XLWidth = rowWidth / 2;
    let vSpacing = smallWidth * vSpacingRatio;
    // Helper to arrange a size class
    function arrangeClass(arr, perRow, targetWidth, startX, startY) {
      let x = startX,
        y = startY,
        yStep = 0;
      for (let i = 0; i < arr.length; i++) {
        this.setGroupSizeAndPos(arr[i], targetWidth, x, y);
        x += targetWidth;
        if (arr[i].size.y > yStep) yStep = arr[i].size.y + vSpacing;
        if ((i + 1) % perRow === 0) {
          x = startX;
          y += yStep;
          yStep = 0;
        }
      }
      if (arr.length > 0 && (arr.length % perRow !== 0 || arr.length === perRow)) {
        y += yStep;
      }
      return y;
    }
    // Arrange from largest to smallest
    let x0 = this.pos.x + this.margin;
    let y0 = this.pos.y + this.margin;
    let yCurrent = y0;
    yCurrent = arrangeClass.call(this, XLGroups, 2, XLWidth, x0, yCurrent);
    yCurrent += vSpacing;
    yCurrent = arrangeClass.call(this, largeGroups, 3, largeWidth, x0, yCurrent);
    yCurrent += vSpacing;
    yCurrent = arrangeClass.call(this, mediumGroups, 4, mediumWidth, x0, yCurrent);
    yCurrent += vSpacing;
    yCurrent = arrangeClass.call(this, smallGroups, 5, smallWidth, x0, yCurrent);
    // Update selection group bounds to fit all groups
    if (this.groups.length > 0) {
      let minX = Math.min(...this.groups.map((g) => g.pos.x));
      let minY = Math.min(...this.groups.map((g) => g.pos.y));
      let maxX = Math.max(...this.groups.map((g) => g.pos.x + g.size.x));
      let maxY = Math.max(...this.groups.map((g) => g.pos.y + g.size.y));
      this.pos.set(minX - this.margin, minY - this.margin);
      this.size.set(maxX - minX + 2 * this.margin, maxY - minY + 2 * this.margin);
    }
  }

  arrangeByGrid(resize = true) {
    if (this.groups.length === 0) return;
    if (resize) selected.makeSameSize();

    this.resizeAdaptive();

    // Find top-left anchor: groups in the top Y band (minY within tolerance), then leftmost X
    const yMin = Math.min(...this.groups.map((g) => g.pos.y));
    const repH = Math.min(...this.groups.map((g) => g.size.y)); // representative height
    const topTol = (2 / 3) * repH;
    const topRowCandidates = this.groups.filter((g) => Math.abs(g.pos.y - yMin) <= topTol);
    const anchor = topRowCandidates.reduce((a, b) => (b.pos.x < a.pos.x ? b : a));

    // Cell size: anchor size + configurable margins (do not resize groups)
    const baseMargin = anchor.size.x * 0.08;
    const cellWidth = anchor.size.x + baseMargin * (this.marginX ?? 0);
    const cellHeight = anchor.size.y + baseMargin * (this.marginY ?? 0);

    const firstX = anchor.pos.x;
    const firstY = anchor.pos.y;

    // Row tolerance: ± 2/3 of anchor height
    const tolY = (2 / 3) * anchor.size.y;

    // Build first row (excluding anchor), left-to-right by x
    let remaining = this.groups.filter((g) => g !== anchor);
    const firstRow = remaining
      .filter((g) => Math.abs(g.pos.y - firstY) <= tolY)
      .sort((a, b) => a.pos.x - b.pos.x);

    const firstRowSet = new Set(firstRow);
    remaining = remaining.filter((g) => !firstRowSet.has(g));

    // Place first row; keep anchor untouched at col 0
    let col = 1;
    for (let g of firstRow) {
      const yTarget = firstY + (anchor.size.y - g.size.y) / 2; // vertically center within row
      this.setGroupSizeAndPos(g, g.size.x, firstX + col * cellWidth, yTarget);
      col++;
    }

    // Place subsequent rows from top to bottom, left-to-right by x
    let rowIndex = 1;
    while (remaining.length > 0) {
      const refY = Math.min(...remaining.map((g) => g.pos.y));
      const rowMembers = remaining
        .filter((g) => Math.abs(g.pos.y - refY) <= tolY)
        .sort((a, b) => a.pos.x - b.pos.x);

      const rowSet = new Set(rowMembers);
      remaining = remaining.filter((g) => !rowSet.has(g));

      let c = 0;
      for (let g of rowMembers) {
        const rowTop = firstY + rowIndex * cellHeight;
        const yTarget = rowTop + (anchor.size.y - g.size.y) / 2; // vertically center within row
        this.setGroupSizeAndPos(g, g.size.x, firstX + c * cellWidth, yTarget);
        c++;
      }
      rowIndex++;
    }

    this.resizeAdaptive();
  }

  getHowManyGroupsInFirstRow() {
    if (this.groups.length === 0) return 0;
    // Determine first row by minimal Y band, within ±(2/3) of representative height
    const yMin = Math.min(...this.groups.map((g) => g.pos.y));
    const repH = Math.min(...this.groups.map((g) => g.size.y));
    const tolY = (2 / 3) * repH;
    return this.groups.filter((g) => Math.abs(g.pos.y - yMin) <= tolY).length;
  }

  makeSameSize() {
    if (this.groups.length === 0) return;
    let leftmost = this.groups.reduce((a, b) => (a.pos.x < b.pos.x ? a : b));
    let targetWidth = leftmost.size.x;

    for (let g of this.groups) {
      this.setGroupSizeAndPos(g, targetWidth, g.pos.x, g.pos.y);
    }
    this.resizeAdaptive();
  }

  alignCenterHorizontal(alignTo = "left") {
    let target;
    let sorted = [...this.groups].sort((a, b) => a.pos.x - b.pos.x);
    let leftmost = sorted[0];
    let rightmost = sorted[sorted.length - 1];
    if (alignTo === "average") {
      console.log("align to average y position");
      target = this.groups.reduce((sum, g) => sum + g.pos.y + g.size.y / 2, 0) / this.groups.length;
    } else if (alignTo === "left") {
      console.log("align to center of leftmost group");
      target = leftmost.pos.y + leftmost.size.y / 2;
    } else if (alignTo === "right") {
      console.log("align to center of rightmost group");
      target = rightmost.pos.y + rightmost.size.y / 2;
    } else {
      return;
    }

    for (let g of this.groups) {
      let offset = target - (g.pos.y + g.size.y / 2);
      g.move(g.pos.x, g.pos.y + offset);
    }

    this.resizeAdaptive();
  }

  alignCenterVertical(alignTo = "average") {
    let target;
    let sorted = [...this.groups].sort((a, b) => a.pos.y - b.pos.y);
    let top = sorted[0];
    let bottom = sorted[sorted.length - 1];
    if (alignTo === "average") {
      target = this.groups.reduce((sum, g) => sum + g.pos.x + g.size.x / 2, 0) / this.groups.length;
    } else if (alignTo === "top") {
      target = top.pos.x;
    } else if (alignTo === "bottom") {
      target = bottom.pos.x;
    } else {
      return;
    }

    for (let g of this.groups) {
      let offset = target - (g.pos.x + g.size.x / 2);
      g.move(g.pos.x + offset, g.pos.y);
    }

    this.resizeAdaptive();
  }

  distributeHorizontally() {
    // Distribute groups evenly between leftmost and rightmost, sorted by x
    if (this.groups.length < 3) return;
    let sorted = [...this.groups].sort((a, b) => a.pos.x - b.pos.x);
    let leftmost = sorted[0];
    let rightmost = sorted[sorted.length - 1];
    let totalWidth = rightmost.pos.x - leftmost.pos.x;
    let spacing = totalWidth / (this.groups.length - 1);
    for (let i = 1; i < sorted.length - 1; i++) {
      let g = sorted[i];
      g.move(leftmost.pos.x + i * spacing, g.pos.y);
    }
    this.resizeAdaptive();
  }

  distributeVertically() {
    // Distribute groups evenly between top and bottom, sorted by y
    if (this.groups.length < 3) return;
    let sorted = [...this.groups].sort((a, b) => a.pos.y - b.pos.y);
    let top = sorted[0];
    let bottom = sorted[sorted.length - 1];
    let totalHeight = bottom.pos.y - top.pos.y;
    let spacing = totalHeight / (this.groups.length - 1);
    for (let i = 1; i < sorted.length - 1; i++) {
      let g = sorted[i];
      g.move(g.pos.x, top.pos.y + i * spacing);
    }
    this.resizeAdaptive();
  }

  stretch(direction, sign) {
    if (this.groups.length < 2) return;
    
    if (direction === "horizontal") {
      if (sign === "+") {
        this.marginX += d/10;
        this.arrangeByGrid(false);
      } else if (sign === "-") {
        this.marginX -= d/10;
        this.arrangeByGrid(false);
      }
    } else if (direction === "vertical") {
      if (sign === "+") {
        this.marginY += d/10;
        this.arrangeByGrid(false);
      } else if (sign === "-") {
        this.marginY -= d/10;
        this.arrangeByGrid(false);
      }
    }
    this.resizeAdaptive();
  }

  // Advance each group to the next or previous cell position in reading order
  // direction: 'forward' -> shift toward next, leaving first cell empty
  //            'backward' -> shift toward previous, leaving last cell empty
  skipCell(direction = "forward") {
    if (!this.groups || this.groups.length < 2) return;

    // Determine reading order using positions
    const yMin = Math.min(...this.groups.map((g) => g.pos.y));
    const repH = Math.min(...this.groups.map((g) => g.size.y));
    const tolY = (2 / 3) * repH;
    const topRowCandidates = this.groups.filter((g) => Math.abs(g.pos.y - yMin) <= tolY);
    const anchor = topRowCandidates.reduce((a, b) => (b.pos.x < a.pos.x ? b : a));

    // Row-major order
    let order = [anchor];
    let remaining = this.groups.filter((g) => g !== anchor);
    const firstRow = remaining
      .filter((g) => Math.abs(g.pos.y - anchor.pos.y) <= tolY)
      .sort((a, b) => a.pos.x - b.pos.x);
    order.push(...firstRow);
    const firstRowSet = new Set(firstRow);
    remaining = remaining.filter((g) => !firstRowSet.has(g));
    while (remaining.length > 0) {
      const refY = Math.min(...remaining.map((g) => g.pos.y));
      const rowMembers = remaining
        .filter((g) => Math.abs(g.pos.y - refY) <= tolY)
        .sort((a, b) => a.pos.x - b.pos.x);
      order.push(...rowMembers);
      const rowSet = new Set(rowMembers);
      remaining = remaining.filter((g) => !rowSet.has(g));
    }

    // Originals
    const originals = order.map((g) => g.pos.copy());

    // Cell metrics
    const baseMargin = anchor.size.x * 0.08;
    const cellWidth = anchor.size.x + baseMargin * (this.marginX ?? 0);
    const cellHeight = anchor.size.y + baseMargin * (this.marginY ?? 0);
    const firstX = anchor.pos.x;
    const firstY = anchor.pos.y;

    // Build rows for capacity checks
    const tolRow = (2 / 3) * anchor.size.y;
    let rem2 = [...this.groups].sort((a, b) => (a.pos.y - b.pos.y) || (a.pos.x - b.pos.x));
    const rows = [];
    while (rem2.length > 0) {
      const refY2 = rem2[0].pos.y;
      const rowMembers2 = rem2.filter((g) => Math.abs(g.pos.y - refY2) <= tolRow).sort((a, b) => a.pos.x - b.pos.x);
      rows.push(rowMembers2);
      const set2 = new Set(rowMembers2);
      rem2 = rem2.filter((g) => !set2.has(g));
    }

    const topRowLen = rows[0]?.length || 0;
    const secondRowLen = rows[1]?.length ?? topRowLen;

    if (direction === "forward") {
      // shift others forward
      for (let i = order.length - 2; i >= 0; i--) {
        const target = originals[i + 1];
        order[i].move(target.x, target.y);
      }
      // place last into virtual cell in existing last row if it has room (vs top row capacity)
      const lastRowIdx = rows.length - 1;
      const lastLen = rows[lastRowIdx]?.length || 0;
      const capacity = topRowLen || lastLen; // fallback
      let vx, vy;
      if (lastLen < capacity) {
        // put in same last row at next column
        vx = firstX + lastLen * cellWidth;
        vy = firstY + lastRowIdx * cellHeight;
      } else {
        // create new row below
        vx = firstX;
        vy = firstY + (lastRowIdx + 1) * cellHeight;
      }
      order[order.length - 1].move(vx, vy);
    } else if (direction === "backward") {
      // shift others backward
      for (let i = 1; i < order.length; i++) {
        const target = originals[i - 1];
        order[i].move(target.x, target.y);
      }
      // place first into virtual cell in existing first row if it has room (compare to second row capacity)
      const capacity = secondRowLen; // target row width to fill to
      const firstLen = rows[0]?.length || 0;
      let vx, vy;
      if (firstLen < capacity) {
        // put to the left within the same first row
        vx = firstX - cellWidth;
        vy = firstY;
      } else {
        // create new row above at last col based on capacity
        vx = firstX + Math.max(0, capacity - 1) * cellWidth;
        vy = firstY - cellHeight;
      }
      order[0].move(vx, vy);
    }

    this.resizeAdaptive();
  }

  copyToClipboard() {
    return {
      pos: this.pos.copy(),
      size: this.size.copy()
    };
  }

  pasteFromClipboard(clipboard) {
    this.move(clipboard.pos.x, clipboard.pos.y + clipboard.size.y);
    // this.scaleToWidth(clipboard.size.x);
  }

  scaleToWidth(targetWidth){
    // scale all inner groups so selected group width matches targetWidth
    let scaleFactor = targetWidth / this.size.x;
    for (let g of this.groups) {
      g.startScale();
      g.scale(scaleFactor);
    }
  }


  setGroupSizeAndPos(g, targetWidth, x, y) {
    let scaleFactor = targetWidth / g.size.x;
    g.startScale();
    g.scale(scaleFactor);
    g.startMove();
    g.move(x, y);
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

  reassignIndexesByGrid() {
    if (this.groups.length === 0) return;
    // Find the smallest index in the selection
    let globalIndexes = this.groups.map((g) => groups.indexOf(g));
    let minIndex = Math.min(...globalIndexes);

    // Use the height of the leftmost group as the row threshold
    let leftmost = this.groups.reduce((a, b) => (a.pos.x < b.pos.x ? a : b));
    let rowThreshold = leftmost.size.y * 0.3; // or adjust the fraction as needed

    // Sort groups by y, then x
    let sorted = [...this.groups].sort((a, b) => {
      if (Math.abs(a.pos.y - b.pos.y) < rowThreshold) {
        return a.pos.x - b.pos.x;
      }
      return a.pos.y - b.pos.y;
    });

    // Assign row numbers
    let rows = [];
    for (let g of sorted) {
      let placed = false;
      for (let row of rows) {
        if (Math.abs(row[0].pos.y - g.pos.y) < rowThreshold) {
          row.push(g);
          placed = true;
          break;
        }
      }
      if (!placed) rows.push([g]);
    }

    // Sort each row left-to-right and flatten
    let ordered = [];
    for (let row of rows) {
      row.sort((a, b) => a.pos.x - b.pos.x);
      ordered.push(...row);
    }

    // Remove selected groups from global array
    let toMoveSet = new Set(this.groups);
    let others = groups.filter((g) => !toMoveSet.has(g));

    // Insert ordered groups at minIndex
    let newGroups = [...others.slice(0, minIndex), ...ordered, ...others.slice(minIndex)];
    // Replace global array in place
    groups.length = 0;
    groups.push(...newGroups);
  }

  arrangeByMeanArea() {
    // Sort groups by harmonic mean area
    let sorted = [...this.groups].sort((a, b) => a.getMeanArea().harmonic - b.getMeanArea().harmonic);

    // Arrange sorted groups in a grid, 5 per row
    let x = this.pos.x + this.margin;
    let y = this.pos.y + this.margin;
    let yStep = 0;
    let targetWidth = (this.size.x - 2 * this.margin) / 5;
    for (let i = 0; i < sorted.length; i++) {
      let g = sorted[i];
      this.setGroupSizeAndPos(g, targetWidth, x, y);
      x += targetWidth;
      if (g.size.y > yStep) {
        yStep = g.size.y + this.margin;
      }
      if ((i + 1) % 5 === 0) {
        x = this.pos.x + this.margin;
        y += yStep;
        yStep = 0;
      }
    }
  }
}
