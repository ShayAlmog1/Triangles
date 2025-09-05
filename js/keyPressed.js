/*
* TODO
* prevent Control+C and Control+V from triggering events that should be triggered by C or V without control
*/

let toggleMarks = false;
let toggleGrid = false;
let toggleLabel = false;
let toggleError = false;
let toggleColors = false;
let toggleAnimMode = false;
let toggleRegions = false;
let regionsSwitch = 0;
let modeSwitch = 0;
let toggleNetwork = false;
let toggleTriangles = true;
let toggleGroupIndex = false;
let toggleRegionLabels = true;
let toggleBoxes = true;
let toggleAreaStats = false
let toggleZoom = false
let clipboard = null;

function keyPressed(e) {
  // Undo/Redo hotkeys
  if ((key === "z" || key === "Z") && keyIsDown(CONTROL) && !keyIsDown(SHIFT)) {
    undo();
    return;
  }
  if ((key === "z" || key === "Z") && keyIsDown(CONTROL) && keyIsDown(SHIFT)) {
    // let startTime = millis();
    redo();
    // console.log(`redo took ${millis() - startTime} milliseconds`);
    return;
  }

  if (key === "f") {
    toggleZoom = !toggleZoom;
    zoomFactor = toggleZoom ? 1.15 : 1;
  }

  if (key === "m") {
    toggleMarks = !toggleMarks;
  }

  if (key === "1"){
    pushUndoState("create group");
    // prompt user for triangle count
    let count = prompt("Enter triangle count:");
    count = int(count);
    if (!isNaN(count) && count > 0) {
      groups.push(new Group(count, triangles, (type = "triangles")));
    }
  }

  if (key === "2") {
    pushUndoState("create group 2");
    groups.push(new Group(2, triangles, (type = "triangles")));
  }

  if (key === "3") {
    pushUndoState("create group 3");
    groups.push(new Group(3, triangles, (type = "triangles")));
  }

  if (key === "@") {
    pushUndoState("create circle");
    groups.push(new Group(2, circles, (type = "circles")));
  }

  if (key === "#") {
    pushUndoState("create circle");
    groups.push(new Group(3, circles, (type = "circles")));
  }

  if (key === "s") {
    const filename = groups[0].label + ".json";
    saveData(groups, filename);
    console.log("groups saved");
  }

  if (key === "l") {
    loadData(false);
  }

  if (key === "L") {
    loadData(true);
  }

  if (key === "d" || key === "D") {
    deleteGroup(key === "D");
  }

  if (key === "c" || key === "C") {
    copyGroup(key === "C");
  }

  if (key === "g") {
    toggleGrid = !toggleGrid;
  }

  if (key === "E") {
    toggleError = !toggleError;
  }

  if (key === "w") {
    lineWeight = 1 + (lineWeight % 2);
  }

  if (key === "b") {
    toggleLabel = !toggleLabel;
  }

  if (key === "q") {
    toggleColors = !toggleColors;
  }

  if (key === "e") {
    modeSwitch++;
    modeSwitch %= 3;
    if (modeSwitch === 0) {
      mode = "edit";
      console.log("edit mode");
    }
    if (modeSwitch === 1) {
      mode = "animate";
      console.log("animate mode");
    }
    if (modeSwitch === 2) {
      console.log("edit animation mode");
      mode = "editAnimation";
    }
  }

  if (key === "a") {
    if (mode != "animate") {
      console.log("animate mode");
    }
    mode = "animate";

    let n = groups.length;
    staticGroups = [];
    animation.transform(groups[animIdx], groups[(animIdx + 1) % n], duration);
    animIdx++;
    animIdx %= groups.length;
    console.log(animIdx);
  }

  if (key === "u"){
    toggleAreaStats = !toggleAreaStats;
  }

  if (key === "A") {
  console.log("animate mode");
  mode = "animate";

  let n = groups.length;
  staticGroups = [];
  // Cycle backwards, always get valid index
  let prevIdx = (animIdx - 1 + n) % n;
  animation.transform(groups[animIdx], groups[prevIdx], duration);
  animIdx = prevIdx;
  console.log(animIdx);
  }

  if (key === "x") {
    if (circles.length === 0) {
      displayRepetitions();
    }
  }

  if (key === "r") {
    regionsSwitch++;
    regionsSwitch %= 3;
  }

  if (key === "n") {
    toggleNetwork = !toggleNetwork;
  }

  if (key === "t") {
    toggleTriangles = !toggleTriangles;
  }

  if (key === "i") {
    toggleGroupIndex = !toggleGroupIndex;
  }

  if (key === ",") {
    toggleRegionLabels = !toggleRegionLabels;
  }

  if (key === "o") {
    toggleBoxes = !toggleBoxes;
  }



  if (selected instanceof Group) {
    if (key === "v") {
      pushUndoState("flip group vertical");
      selected.flip("vertical");
    }

    if (key === "h") {
      pushUndoState("flip group horizontal");
      selected.flip("horizontal");
    }
  }

  if (selected instanceof SelectionGroup) {
    if (key === "`") {
      pushUndoState("arrange selectionGroup");
      selected.arrange();
    }

    if (key === "(") {
      pushUndoState("align center horizontal");
      console.log("align center horizontal");
      selected.alignCenterHorizontal(alignTarget);
    }

    if (key === ")") {
      pushUndoState("align center vertical");
      console.log("align center vertical");
      selected.alignCenterVertical();
    }

    if (key === "/") {
      pushUndoState("distribute horizontally");
      console.log("distribute horizontally");
      selected.distributeHorizontally();
    }

    if (key === "*") {
      pushUndoState("distribute vertically");
      console.log("distribute vertically");
      selected.distributeVertically();
    }

    if (e.key === "F14") {
      pushUndoState("skip cell forward");
      console.log("skip cell forward");
      selected.skipCell("forward");
    }

    if (e.key === "F15") {
      pushUndoState("skip cell backward");
      console.log("skip cell backward");
      selected.skipCell("backward");
    }

    if (keyCode === RIGHT_ARROW && keyIsDown(CONTROL)) {
      pushUndoState("stretch horizontally +");
      console.log("stretch horizontally +");
      selected.stretch("horizontal", "+");
    }

    if (keyCode === DOWN_ARROW && keyIsDown(CONTROL)) {
      pushUndoState("stretch vertically +");
      console.log("stretch vertically +");
      selected.stretch("vertical", "+");
    }

    if (keyCode === LEFT_ARROW && keyIsDown(CONTROL)) {
      pushUndoState("stretch horizontally -");
      console.log("stretch horizontally -");
      selected.stretch("horizontal", "-");
    }

    if (keyCode === UP_ARROW && keyIsDown(CONTROL)) {
      pushUndoState("stretch vertically -");
      console.log("stretch vertically -");
      selected.stretch("vertical", "-");
    }

    if (key === "%") {
      pushUndoState("reassign indexes");
      console.log("reassign indexes");
      selected.reassignIndexesByGrid();
    }

    if (key === "=") {
      pushUndoState("arrange by grid");
      console.log("arrange by grid");
      selected.arrangeByGrid(true);
    }

    if (key === ",") {
      pushUndoState("make same size");
      console.log("makeSameSize");
      selected.makeSameSize();
    }

    if (selected instanceof SelectionGroup) {
      if (key === "c" && keyIsDown(CONTROL)) {
        clipboard = selected.copyToClipboard();
        console.log("SelectionGroup copied to clipboard:", clipboard);
      }

      if (key === "v" && keyIsDown(CONTROL) && clipboard) {
        pushUndoState("paste SelectionGroup");
        selected.pasteFromClipboard(clipboard);
        console.log("SelectionGroup pasted from clipboard:", clipboard);
      }
    }
  }

  if (key === "c" && keyIsDown(CONTROL)) {
    if (selected instanceof Group) {
      const groupData = {
        pos: { x: selected.pos.x, y: selected.pos.y },
        size: { x: selected.size.x, y: selected.size.y },
        type: selected.type,
        triangles: selected.triangles?.map((t) => ({
          pos: { x: t.pos.x, y: t.pos.y },
          size: t.size,
          rotation: t.rotation,
        })),
        circles: selected.circles?.map((c) => ({
          pos: { x: c.pos.x, y: c.pos.y },
          size: c.size,
        })),
      };

      navigator.clipboard.writeText(JSON.stringify(groupData))
        .then(() => console.log("Group copied to clipboard"))
        .catch((err) => console.error("Failed to copy group to clipboard:", err));
    }
  }

  if (key === "v" && keyIsDown(CONTROL)) {
    navigator.clipboard.readText()
      .then((text) => {
        const groupData = JSON.parse(text);
        if (groupData && groupData.type) {
          pushUndoState("paste group");
          const newGroup = new Group(
            groupData.type === "triangles" ? groupData.triangles.length : groupData.circles.length,
            groupData.type === "triangles" ? triangles : circles,
            groupData.type
          );
          newGroup.pos = createVector(groupData.pos.x, groupData.pos.y);
          newGroup.size = createVector(groupData.size.x, groupData.size.y);

          if (groupData.type === "triangles") {
            newGroup.triangles = groupData.triangles.map((t) => {
              return new Triangle(
                createVector(t.pos.x, t.pos.y),
                t.size,
                t.rotation
              );
            });
            triangles.push(...newGroup.triangles);
          } else if (groupData.type === "circles") {
            newGroup.circles = groupData.circles.map((c) => {
              return new Circle(
                createVector(c.pos.x, c.pos.y),
                c.size
              );
            });
            circles.push(...newGroup.circles);
          }

          groups.push(newGroup);
          console.log("Group pasted from clipboard");
        }
      })
      .catch((err) => console.error("Failed to read group from clipboard:", err));
  }

  if (!keyIsDown(CONTROL) && selected) {
    if (keyCode === RIGHT_ARROW) {
      pushUndoState("nudge right");
      selected.nudge(selected, "right");
    }

    if (keyCode === LEFT_ARROW) {
      pushUndoState("nudge left");
      selected.nudge(selected, "left");
    }

    if (keyCode === UP_ARROW) {
      pushUndoState("nudge up");
      selected.nudge(selected, "up");
    }

    if (keyCode === DOWN_ARROW) {
      pushUndoState("nudge down");
      selected.nudge(selected, "down");
    }
  }

  if (selected instanceof Triangle) {
    if (e.key === "F14") {
      pushUndoState("rotate +120");
      console.log("rotate +120");
      selected.rotateByAngle((2 * PI) / 3);
    }

    if (e.key === "F15") {
      pushUndoState("rotate -120");
      console.log("rotate -120");
      selected.rotateByAngle((-2 * PI) / 3);
    }
  }

  if (e.key === "F14") {
    animIdx++;
    animIdx %= groups.length;
    console.log(animIdx);
  }

  if (e.key === "F15") {
    animIdx--;
    animIdx %= groups.length;
    if (animIdx === -1) animIdx = groups.length - 1;
    console.log(animIdx);
  }
}
