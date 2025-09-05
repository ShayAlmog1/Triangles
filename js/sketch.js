let undoStack = [];
let redoStack = [];

const BGcolor = 10;
const gridSize = 10;
const triStartSize = 80;
const Inconsolata = "fonts/static/Inconsolata-Medium.ttf";
let Califonian = "fonts/californian-fb.ttf"
let Cambria = "fonts/cambria.ttf"
let zoomFactor = 1.15;

let width = window.innerWidth;
let height = window.innerHeight;

let triangles = [];
let circles = [];
let groups = [];
let animatedGs = [];
let selectionGroups = [];
let staticGroups = [];
let stickyGroups = [];
let screenGroup;
let selected = null;
let mode = "edit";
let draggingMode = null;
let lockDrag = true;
let dragOffset;

let enableStaticGroups = false;
let enableStickyGroups = true;

let contextMenuVisible = false;

let font;

let easeType = "inOutQuart";
let duration = 800;

let animIdx = 0;

const colors = [
  [200, 20, 20],
  [20, 200, 20],
  [20, 20, 200],
];

let lineWeight = 2;
let r = 255;
let g = 255;
let b = 255;
let lineColor = [r, g, b];
let baseLineColor = 255;

let pointSize = 8;
let pointSizeL = 13.5;

let vCount;
let hCount;

let signature;
let prevSignature;

let threshold0 = 0.001;
let threshold1 = 0.003;
let marginRatio = { x: 0.05, y: 0.05 };
let selectionMarginRatio = 0.04;
let vSpacingRatio = 0.04;
let alignTarget = "left";

let toggleFlash = false;

let randomise = false;
let enableBox = false;
let toggleSpin = false
let rotSpeed = 1


function setup() {
  // disable right-click context menu
  canvas.oncontextmenu = () => false;
  // Initialize undo stack with initial state
  pushUndoState("initial");
  // canvas = createCanvas(width, height);
  createCanvas(windowWidth, windowHeight);
  angleMode(RADIANS);
  screenGroup = new ScreenGroup();
  // fix for dynamic screen size
  vCount = width / gridSize;
  hCount = height / gridSize;
  // font = loadFont(Inconsolata);
  // font = loadFont(Califonian);
  font = loadFont(Cambria);

  textFont(font);
}

function draw() {
  background(BGcolor);

  // lineWeight = map(mouseY, height, height / 2, 2, 4);
  // g = map(mouseY, height, height / 2, 255, 0);

  if (toggleFlash) {
    lineWeight = map(mouseX, 0.5, width, 2, 7);
    g = map(mouseX, 10, width * 0.5, 255, 0);
    b = g;
    lineColor = color(r, g, b);
  }

  if (toggleSpin && groups.length > 0){
    for (let g of groups){
      for (t of g.triangles){
        t.spin()
      }
    }
  }

  if (toggleGrid) {
    // showGrid();
    minimalGrid();

    fill(0, 200, 80);
    stroke(0);
    textSize(20);
    text(`${Math.round(mouseX)}, ${Math.round(mouseY)}`, mouseX, mouseY);
  }
  if (mode === "edit") {
    displayGroups(selectionGroups);
    displayGroups(groups);
  }

  if (mode === "editAnimation") {
    displayGroups([groups[animIdx], groups[(animIdx + 1) % groups.length]]);
  }

  if (mode === "animate") {
    selected = null;
    animation.update();
    displayGroups(animatedGs);
    if (enableStaticGroups) {
      displayGroups(staticGroups);
    }
    if (enableStickyGroups) {
      displayGroups(stickyGroups);
    }
  }

  // if (selected instanceof Group){
  //   selected.minimizeRatioVisual()
  // }
}

function mousePressed(e) {
  // If middle mouse button is pressed, always drag the screen group
  if (e && e.button === 1) {
    if (screenGroup && !lockDrag) {
      draggingMode = "screenGroup-move";
      screenGroup.startMove();
    }
    return;
  }

  if (e && e.button === 3) {
    undo();
    return;
  }

  if (e && e.button === 4) {
    redo();
    return;
  }

  if (e.button !== 0) return;

  if (mode === "edit") {
    if (selectTriangles(triangles)) return;
    if (selectCircles(circles)) return;
    if (selectGroups(groups)) return;
  }

  if (mode === "editAnimation") {
    if (triangles.length > 0) {
      let animTriangles = [...groups[animIdx].triangles, ...groups[(animIdx + 1) % groups.length].triangles];
      if (selectTriangles(animTriangles)) return;
    }

    if (circles.length > 0) {
      let animCircles = [...groups[animIdx].circles, ...groups[(animIdx + 1) % groups.length].circles];
      if (selectCircles(animCircles)) return;
    }

    if (selectGroups([groups[animIdx], groups[(animIdx + 1) % groups.length]])) return;
  }

  // if no group is selected, create/check for selection groups
  if (keyIsDown(SHIFT)) {
    pushUndoState("selectionGroup create");
    draggingMode = "selectionGroup-create";
    selectionGroups.push(new SelectionGroup());
    return;
  }

  for (let sg of selectionGroups) {
    if (sg.contains(mouseX, mouseY)) {
      selected = sg;
      if (keyIsDown(CONTROL)) {
        pushUndoState("selectionGroup scale");
        draggingMode = "selectionGroup-scale";
        sg.startScale();
      } else if (sg.corner() !== null) {
        pushUndoState("selectionGroup resize");
        draggingMode = "selectionGroup-resize";
        sg.startResize();
      } else {
        pushUndoState("selectionGroup move");
        draggingMode = "selectionGroup-move";
        sg.startMove();
      }
      // if (mouseButton === RIGHT) {
      //   console.log("selection group right click");
      //   ContextMenu.handleRightClick(selected, mouseX, mouseY);
      //   return false;
      // }
      return;
    }
  }

  if (screenGroup) {
    draggingMode = "screenGroup-move";
    screenGroup.startMove();
    selected = null;
  }

  // if (mouseButton === RIGHT) {
  //   if (!selected) return
  //   console.log("right click select");

  //   ContextMenu.handleRightClick(selected, mouseX, mouseY);
  //   return false;
  // }
}

function selectTriangles(triangles) {
  for (let t of triangles) {
    if (t.contains(mouseX, mouseY)) {
      selected = t;
      if (keyIsDown(CONTROL)) {
        pushUndoState("triangle scale");
        draggingMode = "scale-triangle";
        selected.startScale(t.pos.x, t.pos.y);
      } else if (keyIsDown(ALT)) {
        pushUndoState("triangle rotate");
        draggingMode = "rotate-triangle";
        if (keyIsDown(SHIFT)) {
          draggingMode = "rotate-increment";
        }
      } else {
        pushUndoState("triangle move");
        draggingMode = "move-triangle";
        selected.startMove();
      }
      return true; // Selection made
    }
  }
  return false;
}

function selectCircles(circles) {
  for (let c of circles) {
    if (c.contains(mouseX, mouseY)) {
      selected = c;
      if (keyIsDown(CONTROL)) {
        pushUndoState("circle scale");
        draggingMode = "scale-circle";
        if (typeof c.startScale === "function") {
          c.startScale(c.pos.x, c.pos.y);
        }
      } else {
        pushUndoState("circle move");
        draggingMode = "move-circle";
        if (typeof c.startMove === "function") {
          c.startMove();
        }
      }
      return true; // Selection made
    }
  }
  return false;
}

function selectGroups(groups) {
  for (let i = 0; i < groups.length; i++) {
    let g = groups[i];
    if (g.contains(mouseX, mouseY)) { // add g !== selected to be able selecting overlapping  groups. NOTICE: this creates a bug, should be solved otherwise
      selected = g;
      if (mode !== "editAnimation") animIdx = i;
      if (keyIsDown(ALT)) {
        pushUndoState("group rotate");
        draggingMode = "group-rotate";
        g.startRotate();
      } else if (keyIsDown(CONTROL)) {
        pushUndoState("group scale");
        draggingMode = "group-scale";
        g.startScale(g.pos.x, g.pos.y);
      } else {
        pushUndoState("group move");
        draggingMode = "group-move";
        g.startMove();
      }
      return true; // Selection made
    }
  }
  return false;
}

let dragStartTime = null;

function mouseDragged() {
  if (dragStartTime === null) {
    dragStartTime = millis();
    return;
  }
  if (millis() - dragStartTime < 70) {
    return;
  }

  if (draggingMode === "screenGroup-move") {
    screenGroup.move(mouseX - dragOffset.x, mouseY - dragOffset.y);
  }

  if (draggingMode === "selectionGroup-create") {
    selectionGroups[selectionGroups.length - 1].setSize();
    selectionGroups[selectionGroups.length - 1].highlightGroupsWhileDragging(true);
    return;
  } else if (draggingMode === "selectionGroup-move") {
    selected.move(mouseX - dragOffset.x, mouseY - dragOffset.y);
  } else if (draggingMode === "selectionGroup-scale") {
    selected.scale(mouseX, mouseY);
  } else if (draggingMode === "selectionGroup-resize") {
    selected.resize();
    selected.highlightGroupsWhileDragging(true);
  }

  if (draggingMode === "group-move") {
    selected.move(mouseX - dragOffset.x, mouseY - dragOffset.y);
  } else if (draggingMode === "group-scale") {
    selected.scale();
  } else if (draggingMode === "group-rotate") {
    selected.rotate();
  }

  // Circle dragging modes
  if (draggingMode === "move-circle") {
    if (typeof selected.move === "function") {
      selected.move();
    }
  } else if (draggingMode === "scale-circle") {
    if (typeof selected.scale === "function") {
      selected.scale(selected.pos.x, selected.pos.y);
    }
  }

  if (true || toggleTriangles) {
    if (draggingMode === "move-triangle") {
      selected.move();
    } else if (draggingMode === "rotate-triangle") {
      selected.rotate(false);
    } else if (draggingMode === "rotate-increment") {
      selected.rotate(true);
    } else if (draggingMode === "scale-triangle") {
      selected.scale(selected.pos.x, selected.pos.y);
    }
  }
}

function mouseReleased() {
  if (draggingMode === "selectionGroup-create") {
    selectionGroups[selectionGroups.length - 1].normalizeCorners();
    selectionGroups[selectionGroups.length - 1].selectGroups();
    selected = selectionGroups[selectionGroups.length - 1];
  }

  if (draggingMode === "selectionGroup-resize") {
    selected.selectGroups();
    selected.normalizeCorners();
  }

  if (draggingMode === "group-move") {
    for (let sg of selectionGroups) {
      sg.selectGroups();
      sg.normalizeCorners();
    }
  }

  // if (draggingMode === "selectionGroup-move") {
  //   selected.selectGroups();
  // }

  draggingMode = null;
  dragStartTime = null;
  if (selected instanceof Group) {
    selected.getRegionsAndSignature();
    // console.log(selected.regSign);
    // console.log(selected.envSign);
  }

  groups.forEach((g) => (g.inSelectionGroup = false));

  // ContextMenu.closeMenu();
}

function displayGroups(groups) {
  if (selected) {
    selected.highlight();
    if (toggleLabel && selected instanceof Group) {
      selected.isolatePair();
    }
  }

  for (let g of groups) {
    g.display();

    if (g instanceof Group && g.label !== groups[0].label && toggleError) {
      g.error = true;
    } else {
      g.error = false;
    }
  }
}

function checkRepetitions(method) {
  // Ensure signatures are up to date
  let signatures = [];
  if (method === "signature") {
    groups.forEach((group) => signatures.push(group.getRegionsAndSignature()));
  }
  if (method === "matrix") {
    groups.forEach((group) => signatures.push(group.getAdjacencyMatrix()));
  }
  if (method === "network") {
    groups.forEach((group) => signatures.push(group.getAdjacencyNetwork()));
  }

  // Build a map: signature -> array of group indices/names
  const sigMap = {};
  signatures.forEach((signature, idx) => {
    if (signature.startsWith("error")) {
      return;
    }
    const sig = signature;
    if (!sigMap[sig]) sigMap[sig] = [];
    sigMap[sig].push(idx);
  });

  // Build the message string
  let msg = "";
  msg += `method: ${method}\n`;
  let len = msg.length;
  // console.log(msg);

  for (const sig in sigMap) {
    if (sigMap[sig].length > 1) {
      const names = sigMap[sig].map((i) => `${i}`).join(", ");
      msg += `Found repetitions: groups ${names} \n`;
      // console.log(msg);
    }
  }

  if (msg.length === len) msg += "No repetitions found! \n";
  msg += "\n";

  return msg;
}

function displayRepetitions() {
  let msg = "";
  msg += checkRepetitions("network");
  msg += checkRepetitions("signature");
  msg += checkRepetitions("matrix");

  alert(msg);
}

function copyGroup(copyInPlace = false) {
  if (selected) {
    if (selected instanceof Group) {
      pushUndoState("copy group");
      let arrays = { triangles, circles };
      let type = selected.type;

      groups.push(new Group(selected[type].length, arrays[type], type));
      groups[groups.length - 1].size = selected.size.copy();
      let offset;
      if (!copyInPlace) {
        offset = createVector(mouseX - selected.pos.x, mouseY - selected.pos.y);
      } else {
        offset = createVector(0, 0);
      }

      // iterate over the shapes in the new group and set their properties from the selected group
      for (let i = 0; i < selected[type].length; i++) {
        groups[groups.length - 1][type][i].pos = createVector(
          selected[type][i].pos.x + offset.x,
          selected[type][i].pos.y + offset.y
        );
        groups[groups.length - 1][type][i].size = selected[type][i].size;
        groups[groups.length - 1][type][i].rotation = selected[type][i].rotation;
      }
    }
  }
}

function deleteGroup(deleteInnerGroups) {
  if (selected) {
    pushUndoState("delete group/selectionGroup");
    if (selected instanceof Group) {
      // Remove the group's triangles or circles from the global array
      if (selected.type === "triangles" && selected.triangles) {
        triangles = triangles.filter((t) => !selected.triangles.includes(t));
      } else if (selected.type === "circles" && selected.circles) {
        circles = circles.filter((c) => !selected.circles.includes(c));
      }
      groups = groups.filter((g) => g !== selected);
      selected = null;
    }

    if (selected instanceof SelectionGroup) {
      if (deleteInnerGroups) {
        // Remove triangles and circles of all groups in the selection group from the global arrays
        for (let g of selected.groups) {
          if (g.type === "triangles" && g.triangles) {
            triangles = triangles.filter((t) => !g.triangles.includes(t));
          } else if (g.type === "circles" && g.circles) {
            circles = circles.filter((c) => !g.circles.includes(c));
          }
        }
        // Remove the groups themselves from the global groups array
        groups = groups.filter((g) => !selected.groups.includes(g));
      } else {
        selected.groups.forEach((g) => (g.parent = null));
      }
      // Remove the selection group itself
      selectionGroups = selectionGroups.filter((g) => g !== selected);
      selected = null;
    }
  }
}

function showGrid() {
  strokeWeight(1);

  for (let i = 0; i < hCount; i++) {
    stroke(30, 127);
    if (i % 10 == 9) {
      stroke(160, 127);
    }
    if (i % 10 == 4) {
      stroke(70, 127);
    }
    line(0, gridSize * (i + 1), width, gridSize * (i + 1));
  }
  for (let i = 0; i < vCount; i++) {
    stroke(30, 127);
    if (i % 10 == 9) {
      stroke(160, 127);
    }
    if (i % 10 == 4) {
      stroke(70, 127);
    }
    line(gridSize * (i + 1), 0, gridSize * (i + 1), height);
  }
}

function minimalGrid() {
  stroke(90);
  strokeWeight(0.5);
  line(0, height / 2, width, height / 2);
  line(width / 2, 0, width / 2, height);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  width = window.innerWidth;
  height = window.innerHeight;
}

// let scaleFactor = 1

function mouseWheel(event) {
  // fit selection groups
  selectionGroups.forEach((sg) => sg.resizeAdaptive());
  // Choose a zoom factor
  let scale = event.delta < 0 ? zoomFactor : 1 / zoomFactor;
  // scaleFactor *= scale
  // console.log(scaleFactor);

  // Use mouse position as scaling center
  if (screenGroup) {
    screenGroup.scaleAt(scale, mouseX, mouseY);
  }
  return false; // prevent default
}

function saveData(groups, filename) {
  console.log("Saving groups...");
  const groupData = groups.map((group) => {
    let base = {
      type: group.type || (group.triangles ? "triangles" : "circles"),
      size: { x: group.size.x, y: group.size.y },
      pos: { x: group.pos.x, y: group.pos.y },
    };
    if (base.type === "triangles") {
      base.count = group.triangles.length;
      base.triangles = group.triangles.map((triangle) => {
        return {
          pos: { x: triangle.pos.x, y: triangle.pos.y },
          size: triangle.size,
          rotation: triangle.rotation,
        };
      });
    } else if (base.type === "circles") {
      base.count = group.circles.length;
      base.circles = group.circles.map((circle) => {
        return {
          pos: { x: circle.pos.x, y: circle.pos.y },
          size: circle.size,
        };
      });
    }
    return base;
  });

  const selectionGroupData = selectionGroups.map((group) => {
    return {
      size: { x: group.size.x, y: group.size.y },
      pos: { x: group.pos.x, y: group.pos.y },
    };
  });
  // Convert the data to JSON and save it
  saveJSON([...groupData, ...selectionGroupData], filename);
  console.log("Groups saved to", filename);
}

async function loadData(addGroups) {
  console.log("Prompting for file...");
  mode = 'edit'
  try {
    // Open the file picker
    const [fileHandle] = await window.showOpenFilePicker({
      types: [
        {
          description: "JSON Files",
          accept: { "application/json": [".json"] },
        },
      ],
    });

    // Get the file contents
    const file = await fileHandle.getFile();
    const text = await file.text();
    const data = JSON.parse(text);

    // Clear existing groups and triangles/circles to avoid duplicates
    if (!addGroups) {
      groups = [];
      triangles = [];
      circles = [];
      selectionGroups = [];
    }

    // Recreate groups and shapes from the loaded data
    let loadedGroups = data
      .filter((groupData) => "count" in groupData || "type" in groupData || groupData.triangles || groupData.circles)
      .map((groupData) => {
        // Robustly detect type for both old and new formats
        let type = null;
        if (groupData.type) {
          type = groupData.type;
        } else if (Array.isArray(groupData.triangles)) {
          type = "triangles";
        } else if (Array.isArray(groupData.circles)) {
          type = "circles";
        } else {
          // Fallback: if triangles property exists or count > 0, assume triangles
          type = "triangles";
        }

        let group;
        if (type === "triangles") {
          group = new Group(groupData.count || (groupData.triangles ? groupData.triangles.length : 0), [], "triangles");
          group.size = createVector(groupData.size.x, groupData.size.y);
          group.pos = createVector(groupData.pos.x, groupData.pos.y);
          group.triangles = (groupData.triangles || []).map((triangleData) => {
            const triangle = new Triangle(
              createVector(triangleData.pos.x, triangleData.pos.y),
              triangleData.size,
              triangleData.rotation
            );
            return triangle;
          });
          triangles.push(...group.triangles);
        } else if (type === "circles") {
          group = new Group(groupData.count || (groupData.circles ? groupData.circles.length : 0), [], "circles");
          group.size = createVector(groupData.size.x, groupData.size.y);
          group.pos = createVector(groupData.pos.x, groupData.pos.y);
          group.circles = (groupData.circles || []).map((circleData) => {
            const circle = new Circle(createVector(circleData.pos.x, circleData.pos.y), circleData.size);
            return circle;
          });
          circles.push(...group.circles);
        }
        return group;
      });

    // Recreate selection groups
    let loadedSelectionGroups = data
      .filter((groupData) => !("count" in groupData || "type" in groupData))
      .map((groupData) => {
        const selGroup = new SelectionGroup();
        selGroup.size = createVector(groupData.size.x, groupData.size.y);
        selGroup.pos = createVector(groupData.pos.x, groupData.pos.y);
        return selGroup;
      });
    selected = null;
    groups = [...groups, ...loadedGroups];
    selectionGroups = [...selectionGroups, ...loadedSelectionGroups];
    selectionGroups.forEach((sg) => sg.selectGroups());

    console.log(`loaded file ${fileHandle.name}`);
  } catch (error) {
    console.error("File selection canceled or failed:", error);
  }
  pushUndoState("load");
}

function pushUndoState(description = "") {
  // Deep copy all relevant state
  const state = {
    triangles: triangles.map((t) => ({
      pos: t.pos.copy(),
      size: t.size,
      rotation: t.rotation,
    })),
    circles: circles.map((c) => ({
      pos: c.pos.copy(),
      size: c.size,
      // add other properties if needed
    })),
    groups: groups.map((g) => ({
      pos: g.pos.copy(),
      size: g.size.copy(),
      type: g.type,
      triangles: g.triangles ? g.triangles.map((t) => triangles.indexOf(t)) : undefined,
      circles: g.circles ? g.circles.map((c) => circles.indexOf(c)) : undefined,
    })),
    selectionGroups: selectionGroups.map((sg) => serializeSelectionGroup(sg)),
    selectedIndex: selected ? getSelectedIndex(selected) : null,
    selectedType: selected ? getSelectedType(selected) : null,
    description,
  };
  undoStack.push(JSON.stringify(state));
  // Clear redo stack on new action
  redoStack = [];
}

function getSelectedIndex(sel) {
  if (sel instanceof Group) return groups.indexOf(sel);
  if (sel instanceof Triangle) return triangles.indexOf(sel);
  if (sel instanceof SelectionGroup) return selectionGroups.indexOf(sel);
  return null;
}

function getSelectedType(sel) {
  if (sel instanceof Group) return "group";
  if (sel instanceof Triangle) return "triangle";
  if (sel instanceof SelectionGroup) return "selectionGroup";
  return null;
}

function serializeSelectionGroup(sg) {
  return {
    pos: sg.pos.copy(),
    size: sg.size.copy(),
    groups: sg.groups.map((g) => groups.indexOf(g)),
    selectionGroups: sg.selectionGroups ? sg.selectionGroups.map((sg2) => selectionGroups.indexOf(sg2)) : [],
  };
}

function restoreState(stateStr) {
  const state = JSON.parse(stateStr);
  // Restore triangles
  triangles = state.triangles.map((t) => {
    let tri = new Triangle(createVector(t.pos.x, t.pos.y), t.size, t.rotation);
    return tri;
  });
  // Restore circles
  circles = (state.circles || []).map((c) => {
    let circ = new Circle(createVector(c.pos.x, c.pos.y), c.size);
    return circ;
  });
  // Restore groups
  groups = state.groups.map((g) => {
    let arr = g.type === "triangles" ? triangles : circles;
    let group = new Group(
      g.type === "triangles" ? (g.triangles ? g.triangles.length : 0) : g.circles ? g.circles.length : 0,
      arr,
      g.type
    );
    group.pos = createVector(g.pos.x, g.pos.y);
    group.size = createVector(g.size.x, g.size.y);
    if (g.type === "triangles" && g.triangles) {
      group.triangles = g.triangles.map((idx) => triangles[idx]);
    } else if (g.type === "circles" && g.circles) {
      group.circles = g.circles.map((idx) => circles[idx]);
    }
    return group;
  });
  // Filter triangles/circles to only those referenced by groups
  triangles = groups.flatMap((g) => g.triangles || []);
  circles = groups.flatMap((g) => g.circles || []);
  // Restore selection groups
  selectionGroups = state.selectionGroups.map((sg) => {
    let selg = new SelectionGroup();
    selg.pos = createVector(sg.pos.x, sg.pos.y);
    selg.size = createVector(sg.size.x, sg.size.y);
    selg.selectGroups();
    return selg;
  });
  // Restore selected
  if (state.selectedIndex !== null && state.selectedType) {
    if (state.selectedType === "group") selected = groups[state.selectedIndex];
    else if (state.selectedType === "triangle") selected = triangles[state.selectedIndex];
    else if (state.selectedType === "selectionGroup") selected = selectionGroups[state.selectedIndex];
    else selected = null;
  } else {
    selected = null;
  }
}

function undo() {
  if (undoStack.length > 1) {
    const current = undoStack.pop();
    redoStack.push(current);
    restoreState(undoStack[undoStack.length - 1]);
    console.log(`undo ${current.split(`description":"`)[1]?.split(`"}`)[0] || ""}`);
  }
}

function redo() {
  if (redoStack.length > 0) {
    const state = redoStack.pop();
    undoStack.push(state);
    restoreState(state);
    console.log(`redo ${state.split(`description":"`)[1]?.split(`"}`)[0] || ""}`);
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function dov() {
  mode = "animate";
  staticGroups = [];
  animation.transform(groups[0], groups[1], duration);
  animation.morphPolygon(groups[2], groups[3], duration);
  animation.transform(groups[4], groups[5], duration);
}

function undov() {
  mode = "animate";
  staticGroups = [];
  animation.transform(groups[1], groups[0], duration);
  animation.morphPolygon(groups[3], groups[2], duration);
  animation.transform(groups[5], groups[4], duration);
}

function container() {
  mode = "animate";
  for (let i = 0; i < 8; i++) {
    animation.transform(groups[8], groups[i], duration);
  }
}

function unkof() {
  mode = "animate";
  for (let i = 0; i < 8; i++) {
    animation.transform(groups[i], groups[8], duration);
  }
}

function groupings(n) {
  const rows = [];
  for (let c = 0; c <= Math.floor(n / 5); c++) {
    for (let b = 0; b <= Math.floor((n - 5 * c) / 4); b++) {
      const remAfter45 = n - 5 * c - 4 * b;
      const aMax = Math.floor(remAfter45 / 3);
      for (let a = 0; a <= aMax; a++) {
        const r = remAfter45 - 3 * a;
        if (r >= 0 && r <= 4) rows.push({ a, b, c, r });
      }
    }
  }
  rows.sort((u, v) => u.r - v.r || v.a - u.a || u.b - v.b || u.c - v.c);

  const lines = rows.map(({ a, b, c, r }) => {
    const parts = [].concat(Array(a).fill(3), Array(b).fill(4), Array(c).fill(5));
    return `${parts.join(",")}${parts.length ? "," : ""}(${r})`;
  });

  // Print inside the function
  console.log("Groupings for " + n + ":");
  lines.forEach((line) => console.log(line));
}

function deleteAllSelectionGroups() {
  selectionGroups.forEach((g) => {
    selected = g;
    deleteGroup(false);
  });
}

function swapElements(array, index1, index2) {
  if (index1 >= 0 && index1 < array.length && index2 >= 0 && index2 < array.length) {
    const temp = array[index1];
    array[index1] = array[index2];
    array[index2] = temp;
  } else {
    console.error("Invalid indices for swapping:", index1, index2);
  }
}
